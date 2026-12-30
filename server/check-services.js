import { merchant } from "./payment.js";
import { googleClient } from "./google.js";
import { createPrivateKey, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export async function inspect(env, request = fetch) {
  const result = {};
  async function check(name, fn) {
    try {
      result[name] = (await fn()) ? "ok" : "missing or mismatched";
    } catch {
      result[name] = "failed";
    }
  }
  const origin = env.PUBLIC_ORIGIN;
  const https = () =>
    origin?.startsWith("https://") && new URL(origin).origin === origin;
  await check("public HTTPS origin", https);
  await check("Google OAuth URL only", async () => {
    if (!https()) return false;
    const provider = googleClient(env);
    if (!provider) return false;
    const { url } = await provider.start(randomUUID(), randomUUID());
    const a = new URL(url);
    return (
      a.origin === "https://accounts.google.com" &&
      a.searchParams.get("redirect_uri") === origin + "/api/google/callback" &&
      a.searchParams.get("code_challenge_method") === "S256"
    );
  });
  await check("Certifier template lookup", async () => {
    const { CERTIFIER_GROUP_ID: id, CERTIFIER_TOKEN: token } = env;
    if (!token || !id || !/^[a-zA-Z0-9_-]+$/.test(id)) return false;
    const r = await request("https://api.certifier.io/v1/groups/" + id, {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + token,
        "Certifier-Version": "2022-10-26",
      },
    });
    if (!r.ok) return false;
    const group = await r.json();
    return group.id === id && group.name === "Applied AI & Automation";
  });
  await check("Certifier live mode", () => env.CERTIFIER_MODE === "live");
  await check(
    "Badge key",
    () =>
      env.BADGE_KEY_FILE &&
      createPrivateKey(readFileSync(env.BADGE_KEY_FILE)).asymmetricKeyType ===
        "ed25519",
  );
  await check("QPay live authentication only", async () => {
    if (!https() || env.QPAY_MODE !== "live") return false;
    await merchant(env).authenticate();
    return true;
  });
  return result;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const report = await inspect(process.env);
  console.table(report);
  if (Object.values(report).some((x) => x !== "ok")) process.exitCode = 1;
}
