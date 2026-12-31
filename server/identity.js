import { randomBytes } from "node:crypto";

export const gmail = (name) =>
  /^[a-z0-9](?:[a-z0-9]|\.(?=[a-z0-9])){0,63}@gmail\.com$/.test(name);
export const displayName = (value, fallback) =>
  typeof value === "string" && /^[\p{L}\p{M}0-9 ._-]{1,40}$/u.test(value.trim())
    ? value.trim()
    : fallback;
const fresh = () => randomBytes(32).toString("hex");

export function googleRoutes(
  app,
  db,
  client,
  limit,
  issue,
  secure,
  welcome,
  env,
) {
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
    const state =
        (req.body.returnTo === "plans" ? "plans_" : "") +
        (env.STUDIO_CALLBACK ? "studio_" : "") +
        fresh(),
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
    const created = db
      .prepare("INSERT OR IGNORE INTO users(name) VALUES(?)")
      .run(identity);
    const { id } = db
      .prepare("SELECT id FROM users WHERE name=?")
      .get(identity);
    db.prepare(
      "INSERT INTO profile(uid,display,email) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email",
    ).run(id, displayName(p.given_name, "Суралцагч " + id), p.email);
    if (
      env.ADMIN_GOOGLE_EMAIL &&
      p.email.toLowerCase() === env.ADMIN_GOOGLE_EMAIL.toLowerCase() &&
      (gmail(p.email.toLowerCase()) || p.hd)
    )
      db.prepare("UPDATE users SET admin=1 WHERE id=?").run(id);
    if (created.changes)
      await welcome(id, p.email, displayName(p.given_name, "Суралцагч"));
    issue(req, res, id);
    res.redirect(state.startsWith("plans_") ? "/#plans" : "/#account");
  });
}
