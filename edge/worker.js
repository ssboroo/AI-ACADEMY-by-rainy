import { DurableObject } from "cloudflare:workers";
import { generateKeyPairSync, createPrivateKey } from "node:crypto";
import { installApi } from "../.edge-build/api.js";
import { merchant } from "../.edge-build/payment.js";
import { httpRoutes, json, limiter, sqlite } from "./router.js";
import { oauth } from "./google.js";

function signingKey(storage) {
  let pem = storage.kv.get("academy-signing-v1");
  if (!pem) {
    pem = generateKeyPairSync("ed25519")
      .privateKey.export({ type: "pkcs8", format: "pem" })
      .toString();
    storage.kv.put("academy-signing-v1", pem);
  }
  return createPrivateKey(pem);
}
export class Academy extends DurableObject {
  constructor(ctx, bindings) {
    super(ctx, bindings);
    const env = {
      ...bindings,
      NODE_ENV: "production",
      BADGE_KEY: signingKey(ctx.storage),
      CERTIFIER_MODE:
        bindings.CERTIFIER_TOKEN && bindings.CERTIFIER_GROUP_ID
          ? "live"
          : "demo",
    };
    this.app = httpRoutes();
    const provider = merchant(env);
    if (provider)
      provider.schedule = async () => {
        if ((await ctx.storage.getAlarm()) === null)
          await ctx.storage.setAlarm(Date.now() + 45000);
      };
    this.reconcile = installApi({
      app: this.app,
      db: sqlite(ctx.storage),
      env,
      provider,
      google: oauth(env),
      limit: limiter,
      json,
    });
    let checked = 0,
      status = "off";
    this.app.get("/api/services", async (req, res) => {
      if (env.CERTIFIER_MODE === "live" && Date.now() - checked > 300000) {
        checked = Date.now();
        status = "checking";
        try {
          const r = await fetch(
            "https://api.certifier.io/v1/groups/" +
              encodeURIComponent(env.CERTIFIER_GROUP_ID),
            {
              headers: {
                "Certifier-Version": "2022-10-26",
                Authorization: "Bearer " + env.CERTIFIER_TOKEN,
              },
              signal: AbortSignal.timeout(7000),
              redirect: "error",
            },
          );
          const g = r.ok ? await r.json() : null;
          status =
            g?.id === env.CERTIFIER_GROUP_ID &&
            (g.designIds?.length || g.certificateDesignId || g.badgeDesignId)
              ? "ready"
              : r.ok
                ? "template-missing"
                : "http-" + r.status;
        } catch {
          status = "unreachable";
        }
      }
      res.json({
        certifier: status,
        google: !!oauth(env),
        welcome: !!(env.MAIL_FROM && (env.RESEND_API_KEY || env.EMAIL?.send)),
      });
    });
  }
  async alarm() {
    await this.reconcile();
  }
  async fetch(request) {
    try {
      return await this.app.handle(request);
    } catch (err) {
      console.error("API failure", err.name, err.code || "");
      return new Response(null, { status: 500 });
    }
  }
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/healthz" || pathname.startsWith("/api/"))
      return env.ACADEMY.getByName("main").fetch(request);
    return env.ASSETS.fetch(request);
  },
};
