import { withStudio } from "./studio.js";
import { curriculum } from "./tools.js";
import { graduation } from "./graduation.js";
import { googleClient, googleRoutes, gmail, displayName } from "./google.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { validLesson } from "./catalog.js";
import { courses, lessons as seed, plans } from "./content.js";
import { payments, merchant } from "./payment.js";

const key = () => randomBytes(32).toString("hex");
const hash = (x) => createHash("sha256").update(x).digest("hex");
const derive = (pass, salt) =>
  promisify(scrypt)(pass, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
const required = (l) => !l.challenge && !l.series;
const day = 86400000;
const text = (s, min = 1, max = 200) =>
  typeof s === "string" && s.trim().length >= min && s.length <= max;
export function academy(
  env = process.env,
  provider = merchant(env),
  google = googleClient(env),
) {
  const production = env.NODE_ENV === "production",
    origin = env.PUBLIC_ORIGIN || "http://localhost:3000";
  if (
    new URL(origin).origin !== origin ||
    (production && !origin.startsWith("https://"))
  )
    throw Error("Set PUBLIC_ORIGIN to the public HTTPS origin");
  const file = env.DB_PATH || "data/academy.db";
  if (file !== ":memory:")
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,salt TEXT,secret TEXT,recovery TEXT,until INTEGER DEFAULT 0,admin INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS profile(uid INTEGER PRIMARY KEY REFERENCES users,display TEXT,email TEXT,level INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER REFERENCES users,expires INTEGER);
 CREATE TABLE IF NOT EXISTS progress(uid INTEGER REFERENCES users,lesson TEXT,completed INTEGER,due INTEGER,level INTEGER,attempts INTEGER,PRIMARY KEY(uid,lesson));
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER REFERENCES users,invoice TEXT UNIQUE,payment TEXT UNIQUE,amount INTEGER,days INTEGER,mode TEXT,created INTEGER,paid INTEGER,detail TEXT);
 CREATE INDEX IF NOT EXISTS owner ON orders(uid,created);
 CREATE TABLE IF NOT EXISTS edits(id TEXT PRIMARY KEY,json TEXT,revision INTEGER);
 CREATE TABLE IF NOT EXISTS certificates(code TEXT PRIMARY KEY,uid INTEGER REFERENCES users,course INTEGER,created INTEGER,UNIQUE(uid,course));`);
  const all = () => [
    ...new Map(
      [
        ...seed,
        ...db
          .prepare("SELECT json FROM edits ORDER BY rowid")
          .all()
          .map((r) => withStudio(JSON.parse(r.json))),
      ].map((l) => [l.id, l]),
    ).values(),
  ];
  if (
    seed.length !== 800 ||
    new Set(seed.map((l) => l.id)).size !== seed.length ||
    !seed.every(validLesson)
  )
    throw Error("Incomplete catalog");
  const app = express();
  const auth = (req, res, next) => (req.user ? next() : res.sendStatus(401));
  const admin = (req, res, next) =>
    req.user?.admin ? next() : res.sendStatus(403);
  const pro = (user) => !!user && (user.admin === 1 || user.until > Date.now());
  const limit = (n, windowMs = 60000) =>
    rateLimit({
      windowMs,
      limit: n,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    });
  if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "connect-src": ["'self'"],
          "img-src": ["'self'", "data:"],
          "frame-ancestors": ["'none'"],
          "upgrade-insecure-requests": production ? [] : null,
        },
      },
      strictTransportSecurity: production ? undefined : false,
    }),
  );
  app.get("/healthz", (_, res) =>
    res.json({ ok: db.prepare("SELECT 1 AS n").get().n === 1 }),
  );
  app.use(
    "/api",
    limit(240),
    express.json({ limit: "32kb" }),
    (req, res, next) => {
      res.set("Cache-Control", "private, no-store");
      if (
        req.method !== "GET" &&
        !req.path.startsWith("/qpay/") &&
        (req.get("origin") !== origin || !req.is("application/json"))
      )
        return res.sendStatus(403);
      req.body ??= {};
      req.token = hash(
        req.headers.cookie?.match(/(?:^|; *)rainy=([a-f0-9]{64})\b/)?.[1] || "",
      );
      req.user = db
        .prepare(
          "SELECT u.id,coalesce(p.display,u.name) AS name,p.email,p.level,until,admin,u.name LIKE 'google:%' AS verified FROM users u JOIN sessions s ON u.id=s.uid LEFT JOIN profile p ON u.id=p.uid WHERE token=? AND expires>?",
        )
        .get(req.token, Date.now());
      next();
    },
  );
  function issue(req, res, uid) {
    const token = key();
    db.prepare("DELETE FROM sessions WHERE expires<=? OR token=?").run(
      Date.now(),
      req.token,
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(token),
      uid,
      Date.now() + 30 * day,
    );
    res.cookie("rainy", token, {
      maxAge: 30 * day,
      httpOnly: true,
      sameSite: "lax",
      secure: production,
    });
  }
  const signinLimit = limit(20, 15 * 60000);
  googleRoutes(app, db, google, signinLimit, issue, production);
  app.post("/api/level", auth, (req, res) => {
    const { level } = req.body;
    if (!Number.isInteger(level) || level < 0 || level >= curriculum.length)
      return res.sendStatus(400);
    db.prepare(
      "INSERT INTO profile(uid,level) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET level=excluded.level",
    ).run(req.user.id, level);
    res.json({ level });
  });
  app.post(
    ["/api/login", "/api/register", "/api/recover"],
    signinLimit,
    async (req, res) => {
      const { password, recovery } = req.body,
        name = String(req.body.name || "")
          .trim()
          .normalize()
          .toLowerCase();
      if (
        (!gmail(name) && !/^[a-zа-яёөү0-9_.-]{3,32}$/u.test(name)) ||
        !text(password, 10, 128)
      )
        return res.sendStatus(400);
      const user = db.prepare("SELECT * FROM users WHERE name=?").get(name);
      const salt = key(),
        newKey = key();
      let uid = user?.id;
      if (req.path === "/api/login") {
        const check = await derive(password, user?.salt || salt);
        if (
          !user ||
          !timingSafeEqual(check, Buffer.from(user.secret, "hex")) ||
          !db
            .prepare("SELECT id FROM users WHERE id=? AND salt=?")
            .get(uid, user.salt)
        )
          return res.sendStatus(401);
      } else {
        const secret = (await derive(password, salt)).toString("hex");
        if (req.path === "/api/register") {
          const r = db
            .prepare(
              "INSERT OR IGNORE INTO users(name,salt,secret,recovery) VALUES(?,?,?,?)",
            )
            .run(name, salt, secret, hash(newKey));
          if (!r.changes) return res.sendStatus(409);
          uid = r.lastInsertRowid;
          if (gmail(name))
            db.prepare(
              "INSERT INTO profile(uid,display,email) VALUES(?,?,?)",
            ).run(uid, displayName(req.body.display, "Суралцагч " + uid), name);
        } else {
          if (
            !uid ||
            !text(recovery) ||
            !db
              .prepare(
                "UPDATE users SET salt=?,secret=?,recovery=? WHERE id=? AND recovery=?",
              )
              .run(salt, secret, hash(newKey), uid, hash(recovery.trim()))
              .changes
          )
            return res.sendStatus(401);
          db.prepare("DELETE FROM sessions WHERE uid=?").run(uid);
        }
      }
      issue(req, res, uid);
      res.json({ recovery: req.path === "/api/login" ? undefined : newKey });
    },
  );
  app.post("/api/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(req.token);
    res.clearCookie("rainy").json({});
  });
  const progress = (uid) =>
    db.prepare("SELECT * FROM progress WHERE uid=?").all(uid);
  app.get("/api/state", (req, res) => {
    const u = req.user;
    res.json({
      user: u || null,
      google: !!google,
      pro: pro(u),
      mode: provider?.mode || "off",
      plans:
        u &&
        db
          .prepare(
            "SELECT 1 FROM orders WHERE uid=? AND paid IS NOT NULL AND mode IN ('wire','live') LIMIT 1",
          )
          .get(u.id)
          ? plans.map(([name, days, , regular]) => [
              name,
              days,
              regular,
              regular,
            ])
          : plans,
      courses,
      lessons: all().map((l) =>
        l.free || pro(u)
          ? l
          : {
              id: l.id,
              title: l.title,
              section: l.section,
              term: l.term,
              tool: l.tool,
              focus: l.focus,
              series: l.series,
              course: l.course,
              free: false,
            },
      ),
      progress: u ? progress(u.id) : [],
      certs: u
        ? db.prepare("SELECT * FROM certificates WHERE uid=?").all(u.id)
        : [],
      orders: u
        ? db
            .prepare(
              "SELECT id,amount,days,created,paid,mode FROM orders WHERE uid=? AND invoice IS NOT NULL ORDER BY created DESC LIMIT 15",
            )
            .all(u.id)
        : [],
    });
  });
  app.post("/api/attempt", auth, (req, res) => {
    const { id, answer, steps, errors } = req.body,
      l = all().find((x) => x.id === id);
    if (!l?.body || (!l.free && !pro(req.user))) return res.sendStatus(403);
    if (
      l.correct !== answer ||
      (l.challenge && req.body.checkpoint !== l.challenge.answer) ||
      JSON.stringify(steps) !== JSON.stringify(l.steps)
    )
      return res.sendStatus(422);
    const uid = req.user.id,
      now = Date.now(),
      prev = db
        .prepare("SELECT * FROM progress WHERE uid=? AND lesson=?")
        .get(uid, id);
    const level = errors
      ? 0
      : Math.min(4, (prev?.level ?? 0) + (prev && prev.due > now ? 0 : 1));
    const due =
      prev && prev.due > now && !errors
        ? prev.due
        : now + [1 / 96, 1, 3, 7, 30][level] * day;
    db.prepare("INSERT OR REPLACE INTO progress VALUES(?,?,?,?,?,?)").run(
      uid,
      id,
      now,
      due,
      level,
      (prev?.attempts || 0) + 1,
    );
    const rows = progress(uid);
    const completed = new Set(rows.map((p) => p.lesson));
    if (
      required(l) &&
      all()
        .filter((x) => x.course === l.course && required(x))
        .every((x) => completed.has(x.id))
    ) {
      db.prepare("INSERT OR IGNORE INTO certificates VALUES(?,?,?,?)").run(
        key().slice(0, 20),
        uid,
        l.course,
        now,
      );
    }
    res.json({
      due,
      progress: rows,
      certs: db.prepare("SELECT * FROM certificates WHERE uid=?").all(uid),
      pro: pro(req.user),
    });
  });
  app.get("/api/certificate/:code", (req, res) => {
    const r = db
      .prepare(
        "SELECT coalesce(p.display,users.name) AS name,course,created,code FROM certificates c JOIN users ON users.id=c.uid LEFT JOIN profile p ON p.uid=users.id WHERE code=?",
      )
      .get(req.params.code);
    if (!r) return res.sendStatus(404);
    res.json({ ...r, title: courses[r.course].title });
  });
  app.post("/api/admin/lesson", admin, (req, res) => {
    const {
      id,
      course,
      title,
      term,
      body,
      question,
      correct,
      wrong,
      hint,
      example,
      task,
      solution,
      steps,
      free,
      revision = 0,
    } = req.body;
    const existing = all().find((x) => x.id === id);
    if (
      (id && !existing) ||
      (existing && existing.course !== course) ||
      !validLesson(req.body)
    )
      return res.sendStatus(400);
    if (revision !== (existing?.revision || 0)) return res.sendStatus(409);
    if (
      existing?.challenge &&
      [correct, wrong].includes(existing.challenge.alternative)
    )
      return res.sendStatus(400);
    const lesson = {
      id: id || key().slice(0, 20),
      course,
      title,
      term,
      body,
      question,
      correct,
      wrong,
      hint,
      example,
      task,
      solution,
      steps,
      free,
      revision: revision + 1,
      section: existing?.section,
      context: existing?.context,
      transfer: existing?.transfer,
      unitPart: existing?.unitPart,
      challenge: existing?.challenge,
    };
    db.prepare("INSERT OR REPLACE INTO edits VALUES(?,?,?)").run(
      lesson.id,
      JSON.stringify(lesson),
      lesson.revision,
    );
    res.json(withStudio(lesson));
  });

  graduation(app, db, env, origin, auth, admin, seed.filter(required));
  payments(app, db, provider, auth, limit(12));
  app.use("/api", (_, res) => res.sendStatus(404));
  app.use(
    "/assets",
    express.static(resolve("dist/assets"), { immutable: true, maxAge: "1y" }),
  );
  app.use(express.static(resolve("dist"), { maxAge: 0 }));
  app.use((err, req, res, next) => {
    console.error(err.name, err.code || err.status || "request failed");
    res.sendStatus([400, 413].includes(err.status) ? err.status : 500);
  });
  return { app, db };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { app, db } = academy();
  const server = app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () => console.log("Rainy Academy ready"),
  );
  for (const sig of ["SIGINT", "SIGTERM"])
    process.on(sig, () => server.close(() => db.close()));
}
