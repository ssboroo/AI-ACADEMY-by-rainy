import {
  randomUUID,
  verify,
  createPrivateKey,
  createPublicKey,
  sign,
  generateKeyPairSync,
} from "node:crypto";
import { readFileSync } from "node:fs";
const title = "Applied AI & Automation · Хэрэглээний AI ба автоматжуулалт";
const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
export async function deliver(token, groupId, recipient, request = fetch) {
  const r = await request(
    "https://api.certifier.io/v1/credentials/create-issue-send",
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        "Content-Type": "application/json",
        "Certifier-Version": "2022-10-26",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ groupId, recipient }),
    },
  );
  if (r.status !== 201) throw Error("Check provider");
  const data = await r.json();
  if (!data.id || data.status !== "issued" || data.groupId !== groupId)
    throw Error("Check issuance");
  return data.id;
}
export function graduation(app, db, env, origin, auth, admin, seed) {
  const signing = env.BADGE_KEY_FILE || env.BADGE_KEY;
  const live = env.CERTIFIER_MODE === "live",
    token = env.CERTIFIER_TOKEN,
    group = env.CERTIFIER_GROUP_ID;
  if (live && (!token || !group || !origin.startsWith("https://") || !signing))
    throw Error("Incomplete live credentials configuration");
  db.exec(`CREATE TABLE IF NOT EXISTS projects(uid INTEGER PRIMARY KEY REFERENCES users,id TEXT UNIQUE,work TEXT,reviewer INTEGER,feedback TEXT,marks TEXT,issued TEXT,badge TEXT,delivery TEXT,provider TEXT);
 CREATE TABLE IF NOT EXISTS demoKeys(id INTEGER PRIMARY KEY,pem TEXT);`);
  let key;
  if (env.BADGE_KEY) key = env.BADGE_KEY;
  else if (env.BADGE_KEY_FILE)
    key = createPrivateKey(readFileSync(env.BADGE_KEY_FILE));
  else {
    const row = db.prepare("SELECT pem FROM demoKeys WHERE id=1").get();
    key = row
      ? createPrivateKey(row.pem)
      : generateKeyPairSync("ed25519").privateKey;
    if (!row)
      db.prepare("INSERT INTO demoKeys VALUES(1,?)").run(
        key.export({ type: "pkcs8", format: "pem" }).toString(),
      );
  }
  if (key.asymmetricKeyType !== "ed25519") throw Error("Expected Ed25519 key");
  const base = origin + "/api/graduation",
    kid = base + "/key",
    issuer = {
      id: base + "/issuer",
      type: ["Profile"],
      name: "Rainy AI Academy" + (signing ? "" : " (DEMO)"),
      url: origin,
    };
  const achievement = {
    id: base + "/achievement",
    type: ["Achievement"],
    name: title,
    description: "Design, test and document an AI workflow.",
    criteria: {
      narrative:
        "Complete " +
        seed.length +
        " lessons and pass at least four of five instructor checks: scope, evidence, implementation, testing and reflection.",
    },
  };
  app.get("/api/graduation/key", (_, res) =>
    res.json({
      ...createPublicKey(key).export({ format: "jwk" }),
      kid,
      alg: "EdDSA",
      use: "sig",
    }),
  );
  app.get("/api/graduation/issuer", (_, res) => res.json(issuer));
  app.get("/api/graduation/achievement", (_, res) => res.json(achievement));
  const project = (uid) =>
    db.prepare("SELECT * FROM projects WHERE uid=?").get(uid);
  const missing = (uid) => {
    const done = new Set(
      db
        .prepare("SELECT lesson FROM progress WHERE uid=?")
        .all(uid)
        .map((x) => x.lesson),
    );
    return seed.filter((l) => !done.has(l.id)).length;
  };
  app.get("/api/graduation", auth, (req, res) => {
    const uid = req.user.id,
      p = project(uid);
    res.json({
      live,
      demoKey: !signing,
      remaining: missing(uid),
      work: p?.work,
      marks: p?.marks,
      feedback: p?.feedback,
      issued: p?.issued,
      delivery: p?.delivery,
      link: p?.issued ? base + "/verify/" + p.id : null,
      queue: req.user.admin
        ? db
            .prepare(
              "SELECT id,work FROM projects WHERE marks IS NULL AND uid<>?",
            )
            .all(uid)
        : [],
    });
  });
  const valid = (s, n, max) =>
    typeof s === "string" && s.trim().length >= n && s.length <= max;
  app.post("/api/graduation/submit", auth, (req, res) => {
    const uid = req.user.id,
      { parts } = req.body;
    if (missing(uid)) return res.sendStatus(403);
    if (
      !Array.isArray(parts) ||
      parts.length !== 5 ||
      !parts.every((x) => valid(x, 30, 1200))
    )
      return res.sendStatus(422);
    const r = db
      .prepare(
        "INSERT INTO projects(uid,id,work) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET id=excluded.id,work=excluded.work,marks=NULL,feedback=NULL,reviewer=NULL WHERE projects.issued IS NULL AND projects.marks IS NOT NULL",
      )
      .run(uid, randomUUID(), JSON.stringify(parts));
    return r.changes ? res.json({ ok: true }) : res.sendStatus(409);
  });
  app.post("/api/graduation/review", admin, (req, res) => {
    const { id, marks, feedback } = req.body;
    if (
      !valid(id, 36, 36) ||
      !valid(feedback, 10, 1000) ||
      !Array.isArray(marks) ||
      marks.length !== 5 ||
      !marks.every((x) => typeof x === "boolean")
    )
      return res.sendStatus(422);
    const p = db
      .prepare("SELECT uid FROM projects WHERE id=? AND marks IS NULL")
      .get(id);
    if (!p || p.uid === req.user.id || missing(p.uid))
      return res.sendStatus(403);
    const passed = marks.filter(Boolean).length >= 4,
      issued = passed ? new Date().toISOString() : null;
    let badge = null;
    if (passed) {
      const vc = {
        "@context": [
          "https://www.w3.org/ns/credentials/v2",
          "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
        ],
        id: base + "/verify/" + id,
        type: ["VerifiableCredential", "OpenBadgeCredential"],
        name: title,
        issuer,
        validFrom: issued,
        credentialSubject: {
          id: "urn:uuid:" + randomUUID(),
          type: ["AchievementSubject"],
          achievement,
        },
      };
      const input =
        encode({ typ: "vc+jwt", alg: "EdDSA", kid }) + "." + encode(vc);
      badge =
        input + "." + sign(null, Buffer.from(input), key).toString("base64url");
    }
    db.prepare(
      "UPDATE projects SET marks=?,feedback=?,reviewer=?,issued=?,badge=? WHERE id=?",
    ).run(
      JSON.stringify(marks),
      feedback.trim(),
      req.user.id,
      issued,
      badge,
      id,
    );
    res.json({ passed });
  });
  app.get("/api/graduation/verify/:id", (req, res) => {
    const p = db
      .prepare(
        "SELECT badge,issued FROM projects WHERE id=? AND issued IS NOT NULL",
      )
      .get(req.params.id);
    if (!p) return res.sendStatus(404);
    const [h, b, s] = p.badge.split(".");
    const valid = verify(
      null,
      Buffer.from(h + "." + b),
      createPublicKey(key),
      Buffer.from(s, "base64url"),
    );
    res.json({ ...p, valid, issuer, title, key: kid });
  });
  app.get("/api/graduation/download", auth, (req, res) => {
    const p = project(req.user.id);
    if (!p?.badge) return res.sendStatus(404);
    res
      .attachment("Rainy-Academy.jwt")
      .type("application/vc+jwt")
      .send(p.badge);
  });
  app.post("/api/graduation/send", auth, async (req, res) => {
    const { id: uid, name, email, verified } = req.user;
    if (
      req.body.consent !== true ||
      req.body.live !== live ||
      (live && (!verified || !email))
    )
      return res.sendStatus(403);
    const r = db
      .prepare(
        "UPDATE projects SET delivery='pending' WHERE uid=? AND issued IS NOT NULL AND (delivery IS NULL OR (delivery='demo' AND ?=1))",
      )
      .run(uid, +live);
    if (!r.changes) return res.sendStatus(409);
    let status = "demo",
      provider = null;
    if (!live)
      provider = await deliver(
        "demo",
        "demo",
        { name: "Demo", email: "student@example.invalid" },
        async () =>
          Response.json(
            { id: "demo", groupId: "demo", status: "issued" },
            { status: 201 },
          ),
      );
    if (live) {
      try {
        provider = await deliver(token, group, { name, email });
        status = "issued";
      } catch {
        status = "check";
      }
    }
    db.prepare("UPDATE projects SET delivery=?,provider=? WHERE uid=?").run(
      status,
      provider,
      uid,
    );
    res.json({ status });
  });
}
