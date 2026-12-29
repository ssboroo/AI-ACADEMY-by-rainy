import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";

export const gmail = (name) =>
  /^[a-z0-9](?:[a-z0-9]|\.(?=[a-z0-9])){0,63}@gmail\.com$/.test(name);
export const displayName = (value, fallback) =>
  typeof value === "string" && /^[\p{L}\p{M}0-9 ._-]{1,40}$/u.test(value.trim())
    ? value.trim()
    : fallback;
const fresh = () => randomBytes(32).toString("hex");

export function googleClient(env) {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = env;
  if (!id && !secret) return null;
  if (!id || !secret) throw Error("Incomplete Google OAuth configuration");
  const client = new OAuth2Client(
    id,
    secret,
    (env.PUBLIC_ORIGIN || "http://localhost:3000") + "/api/google/callback",
  );
  return {
    async start(state, nonce) {
      const { codeVerifier, codeChallenge } =
        await client.generateCodeVerifierAsync();
      const url = client.generateAuthUrl({
        scope: ["openid", "email", "profile"],
        state,
        nonce,
        prompt: "select_account",
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
      });
      return { url, codeVerifier };
    },
    async verify(code, codeVerifier) {
      const { tokens } = await client.getToken({ code, codeVerifier });
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: id,
      });
      return ticket.getPayload();
    },
  };
}

export function googleRoutes(app, db, client, limit, issue, secure) {
  if (!client) return;
  const cookie = {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/api/google/callback",
  };
  db.exec(
    "CREATE TABLE IF NOT EXISTS login_states(state TEXT PRIMARY KEY,browser TEXT,nonce TEXT,verifier TEXT,expires INTEGER)",
  );
  app.post("/api/google/start", limit, async (req, res) => {
    const state = fresh(),
      nonce = fresh(),
      browser = fresh();
    const { url, codeVerifier } = await client.start(state, nonce);
    db.prepare("DELETE FROM login_states WHERE expires<=?").run(Date.now());
    db.prepare("INSERT INTO login_states VALUES(?,?,?,?,?)").run(
      state,
      browser,
      nonce,
      codeVerifier,
      Date.now() + 600000,
    );
    res
      .cookie("rainy_login", browser, { ...cookie, maxAge: 600000 })
      .json({ url });
  });
  app.get("/api/google/callback", limit, async (req, res) => {
    const { state, code } = req.query;
    const browser = req.headers.cookie?.match(
      /(?:^|; *)rainy_login=([a-f0-9]{64})\b/,
    )?.[1];
    res.clearCookie("rainy_login", cookie);
    const fail = () => res.redirect("/#google-error");
    if (
      !browser ||
      typeof state !== "string" ||
      typeof code !== "string" ||
      !code
    )
      return fail();
    const request = db
      .prepare(
        "DELETE FROM login_states WHERE state=? AND browser=? AND expires>? RETURNING *",
      )
      .get(state, browser, Date.now());
    if (!request) return fail();
    let p;
    try {
      p = await client.verify(code, request.verifier);
    } catch {
      return fail();
    }
    if (
      !p?.sub ||
      !p.email ||
      p.email_verified !== true ||
      p.nonce !== request.nonce
    )
      return fail();
    // Never attach an external identity to a password account by matching an email.
    const identity = "google:" + p.sub;
    db.prepare("INSERT OR IGNORE INTO users(name) VALUES(?)").run(identity);
    const { id } = db
      .prepare("SELECT id FROM users WHERE name=?")
      .get(identity);
    db.prepare(
      "INSERT INTO profile(uid,display,email) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email",
    ).run(id, displayName(p.given_name, "Суралцагч " + id), p.email);
    issue(req, res, id);
    res.redirect("/#account");
  });
}
