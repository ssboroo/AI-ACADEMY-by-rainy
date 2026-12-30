const schema = [
  "CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,salt TEXT,secret TEXT,recovery TEXT,until INTEGER DEFAULT 0,admin INTEGER DEFAULT 0)",
  "\n CREATE TABLE IF NOT EXISTS profile(uid INTEGER PRIMARY KEY REFERENCES users(id),display TEXT,email TEXT,level INTEGER)",
  "\n CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),expires INTEGER)",
  "\n CREATE TABLE IF NOT EXISTS progress(uid INTEGER REFERENCES users(id),lesson TEXT,completed INTEGER,due INTEGER,level INTEGER,attempts INTEGER,PRIMARY KEY(uid,lesson))",
  "\n CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),invoice TEXT UNIQUE,payment TEXT UNIQUE,amount INTEGER,days INTEGER,mode TEXT,created INTEGER,paid INTEGER,detail TEXT)",
  "\n CREATE INDEX IF NOT EXISTS owner ON orders(uid,created)",
  "\n CREATE TABLE IF NOT EXISTS edits(id TEXT PRIMARY KEY,json TEXT,revision INTEGER)",
  "\n CREATE TABLE IF NOT EXISTS certificates(code TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),course INTEGER,created INTEGER,UNIQUE(uid,course))",
  "CREATE TABLE IF NOT EXISTS projects(uid INTEGER PRIMARY KEY REFERENCES users(id),id TEXT UNIQUE,work TEXT,reviewer INTEGER,feedback TEXT,marks TEXT,issued TEXT,badge TEXT,delivery TEXT,provider TEXT)",
  "\n CREATE TABLE IF NOT EXISTS demoKeys(id INTEGER PRIMARY KEY,pem TEXT)",
];
const valid = (s, min = 1, max = 200) =>
  typeof s === "string" && s.trim().length >= min && s.length <= max;
export function validLesson(l) {
  if (!l || typeof l !== "object") return false;
  const {
    course,
    title,
    term,
    body,
    question,
    correct,
    wrong,
    hint,
    steps,
    free,
  } = l;
  return (
    Number.isInteger(course) &&
    !!courses[course] &&
    typeof free === "boolean" &&
    [title, term, question, correct, wrong, hint].every((x) => valid(x)) &&
    correct !== wrong &&
    (!l.challenge ||
      (valid(l.challenge.prompt) &&
        Number.isSafeInteger(l.challenge.answer) &&
        [
          l.challenge.clue,
          l.challenge.explanation,
          l.challenge.alternative,
        ].every((s) => valid(s)) &&
        ![correct, wrong].includes(l.challenge.alternative) &&
        [l.challenge.feedback, l.challenge.criteria].every(
          (a, i) =>
            Array.isArray(a) && a.length === i + 2 && a.every((s) => valid(s)),
        ))) &&
    valid(body, 5, 2000) &&
    [l.example, l.task, l.solution].every((x) => valid(x, 5, 2000)) &&
    Array.isArray(steps) &&
    steps.length === 3 &&
    steps.every((x) => valid(x)) &&
    new Set(steps).size === 3
  );
}

export const gmail = (name) =>
  /^[a-z0-9](?:[a-z0-9]|\.(?=[a-z0-9])){0,63}@gmail\.com$/.test(name);
export const displayName = (value, fallback) =>
  typeof value === "string" && /^[\p{L}\p{M}0-9 ._-]{1,40}$/u.test(value.trim())
    ? value.trim()
    : fallback;

export function merchant(env, request = fetch) {
  const { WIRE_API_KEY: token, PUBLIC_ORIGIN: origin } = env;
  if (
    env.WIRE_MODE !== "live" ||
    !token?.startsWith("sk_live_") ||
    !origin?.startsWith("https://")
  )
    return null;
  async function call(path, body, id) {
    const headers = { Authorization: "Bearer " + token };
    if (body)
      Object.assign(headers, {
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      });
    const r = await request("https://api.wire.mn/v1/" + path, {
      method: body ? "POST" : "GET",
      headers,
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw Error("Wire unavailable");
    return r.json();
  }
  return {
    mode: "wire",
    async create(id, uid, amount) {
      const intent = await call(
        "payment_intents",
        {
          amount,
          currency: "MNT",
          expires_at: Math.floor(Date.now() / 1000) + 900,
          description: "Rainy AI Academy " + id,
          metadata: { order_id: id },
        },
        id + "-create",
      );
      if (
        !/^pi_[a-zA-Z0-9_-]+$/.test(intent.id) ||
        intent.amount !== amount ||
        intent.currency !== "MNT" ||
        intent.livemode !== true
      )
        throw Error("Invalid payment");
      const session = await call(
        "checkout/sessions",
        {
          payment_intent: intent.id,
          success_url: origin + "/?order=" + id + "#plans",
          cancel_url: origin + "/#plans",
        },
        id + "-checkout",
      );
      if (
        session.payment_intent !== intent.id ||
        !/^https:\/\/pay\.wire\.mn\/c\/[a-zA-Z0-9_-]+$/.test(session.url)
      )
        throw Error("Invalid checkout");
      return {
        invoice_id: intent.id,
        urls: [{ name: "Wire.mn дээр төлөх", link: session.url }],
      };
    },
    async check(order) {
      const p = await call(
        "payment_intents/" + encodeURIComponent(order.invoice),
      );
      return (
        p.id === order.invoice &&
        p.object === "payment_intent" &&
        p.status === "succeeded" &&
        p.livemode === true &&
        p.amount === order.amount &&
        p.currency === "MNT" &&
        p.metadata?.order_id === order.id
      );
    },
  };
}
export async function wireEvent(request, secret) {
  if (!secret) return null;
  const parts = (request.headers.get("WirePayment-Signature") || "")
    .split(",")
    .map((x) => x.trim());
  const t = parts.find((x) => /^t=\d+$/.test(x))?.slice(2);
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return null;
  const raw = await request.text();
  const signing = await crypto.subtle.importKey(
    "raw",
    bytes(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  for (const v of parts.filter((x) => /^v1=[0-9a-f]{64}$/.test(x))) {
    const sig = Uint8Array.from(v.slice(3).match(/../g), (x) =>
      parseInt(x, 16),
    );
    if (await crypto.subtle.verify("HMAC", signing, sig, bytes(t + "." + raw)))
      return JSON.parse(raw);
  }
  return null;
}
const title = "Applied AI & Automation · Хэрэглээний AI ба автоматжуулалт";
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

async function core({
  app,
  auth,
  admin,
  req,
  res,
  get,
  all,
  run,
  pro,
  google,
  provider,
}) {
  const required = (l) => !l.challenge && !l.series;
  const edits = await all("SELECT json FROM edits");
  const map = new Map(seed.map((l) => [l.id, l]));
  for (const row of edits) {
    const l = JSON.parse(row.json);
    map.set(l.id, { ...map.get(l.id), ...l });
  }
  const catalog = () => [...map.values()];
  app.post("/api/level", auth, async (req, res) => {
    const { level } = req.body;
    if (!Number.isInteger(level) || level < 0 || level >= levels)
      return res.sendStatus(400);
    await run(
      "INSERT INTO profile(uid,level) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET level=excluded.level",
      req.user.id,
      level,
    );
    res.json({ level });
  });
  const progress = async (uid) =>
    await all("SELECT * FROM progress WHERE uid=?", uid);
  app.get("/api/state", async (req, res) => {
    const u = req.user;
    res.json({
      user: u || null,
      google: !!google,
      pro: pro(u),
      mode: provider?.mode || "off",
      plans:
        u &&
        (await get(
          "SELECT 1 FROM orders WHERE uid=? AND paid IS NOT NULL AND mode IN ('wire','live') LIMIT 1",
          u.id,
        ))
          ? plans.map(([name, days, , regular]) => [
              name,
              days,
              regular,
              regular,
            ])
          : plans,
      courses,
      lessons: catalog().map((l) =>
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
      progress: u ? await progress(u.id) : [],
      certs: u ? await all("SELECT * FROM certificates WHERE uid=?", u.id) : [],
      orders: u
        ? await all(
            "SELECT id,amount,days,created,paid,mode FROM orders WHERE uid=? AND invoice IS NOT NULL ORDER BY created DESC LIMIT 15",
            u.id,
          )
        : [],
    });
  });
  app.post("/api/attempt", auth, async (req, res) => {
    const { id, answer, steps, errors } = req.body,
      l = catalog().find((x) => x.id === id);
    if (!l?.body || (!l.free && !pro(req.user))) return res.sendStatus(403);
    if (
      l.correct !== answer ||
      (l.challenge && req.body.checkpoint !== l.challenge.answer) ||
      JSON.stringify(steps) !== JSON.stringify(l.steps)
    )
      return res.sendStatus(422);
    const uid = req.user.id,
      now = Date.now(),
      prev = await get(
        "SELECT * FROM progress WHERE uid=? AND lesson=?",
        uid,
        id,
      );
    const level = errors
      ? 0
      : Math.min(4, (prev?.level ?? 0) + (prev && prev.due > now ? 0 : 1));
    const due =
      prev && prev.due > now && !errors
        ? prev.due
        : now + [1 / 96, 1, 3, 7, 30][level] * day;
    await run(
      "INSERT OR REPLACE INTO progress VALUES(?,?,?,?,?,?)",
      uid,
      id,
      now,
      due,
      level,
      (prev?.attempts || 0) + 1,
    );
    const rows = await progress(uid);
    const completed = new Set(rows.map((p) => p.lesson));
    if (
      required(l) &&
      catalog()
        .filter((x) => x.course === l.course && required(x))
        .every((x) => completed.has(x.id))
    ) {
      await run(
        "INSERT OR IGNORE INTO certificates VALUES(?,?,?,?)",
        key().slice(0, 20),
        uid,
        l.course,
        now,
      );
    }
    res.json({
      due,
      progress: rows,
      certs: await all("SELECT * FROM certificates WHERE uid=?", uid),
      pro: pro(req.user),
    });
  });
  app.get("/api/certificate/:code", async (req, res) => {
    const r = await get(
      "SELECT coalesce(p.display,users.name) AS name,course,created,code FROM certificates c JOIN users ON users.id=c.uid LEFT JOIN profile p ON p.uid=users.id WHERE code=?",
      req.params.code,
    );
    if (!r) return res.sendStatus(404);
    res.json({ ...r, title: courses[r.course].title });
  });
  app.post("/api/admin/lesson", admin, async (req, res) => {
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
    const existing = catalog().find((x) => x.id === id);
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
    await run(
      "INSERT OR REPLACE INTO edits VALUES(?,?,?)",
      lesson.id,
      JSON.stringify(lesson),
      lesson.revision,
    );
    res.json({ ...existing, ...lesson });
  });
}
export function payments({
  app,
  get,
  run,
  provider,
  auth,
  limited,
  request,
  env,
}) {
  const row = async (id) => await get("SELECT * FROM orders WHERE id=?", id);
  async function settle(order) {
    if (order.payment) return true;
    if (!provider || order.mode !== provider.mode || !order.invoice)
      return false;
    if (!(await provider.check(order))) return false;
    await run(
      "UPDATE orders SET payment=?,paid=?,detail=NULL WHERE id=? AND payment IS NULL",
      order.invoice,
      Date.now(),
      order.id,
    );
    return true;
  }
  app.post("/api/orders", auth, limited, async (req, res) => {
    const { plan } = req.body;
    if (!provider) return res.sendStatus(503);
    if (!Number.isInteger(plan) || !plans[plan]) return res.sendStatus(400);
    const uid = req.user.id,
      now = Date.now();
    const [, days, first, regular] = plans[plan];
    const amount = (await get(
      "SELECT 1 FROM orders WHERE uid=? AND paid IS NOT NULL AND mode IN ('wire','live') LIMIT 1",
      uid,
    ))
      ? regular
      : first;
    if (req.body.amount !== amount || req.body.days !== days)
      return res.sendStatus(409);
    const previous = await get(
      "SELECT * FROM orders WHERE uid=? AND amount=? AND mode=? AND payment IS NULL AND created>? ORDER BY created DESC LIMIT 1",
      uid,
      amount,
      provider.mode,
      now - 900000,
    );
    if (previous?.detail) return res.json(JSON.parse(previous.detail));
    if (previous && now - previous.created < 20000) return res.sendStatus(409);
    const id = key().slice(0, 24);
    // Reserve one checkout atomically, including across tabs. Allow a
    // short margin for invoice creation before starting a new checkout.
    const reserved = await run(
      `INSERT INTO orders(id,uid,amount,days,mode,created)
       SELECT ?,?,?,?,?,? WHERE NOT EXISTS (
         SELECT 1 FROM orders WHERE uid=? AND mode='wire' AND paid IS NULL
         AND created>? AND (invoice IS NOT NULL OR created>?)
       ) AND (?=0 OR NOT EXISTS (
         SELECT 1 FROM orders WHERE uid=? AND paid IS NOT NULL AND mode IN ('wire','live')
       ))`,
      id,
      uid,
      amount,
      days,
      provider.mode,
      now,
      uid,
      now - 930000,
      now - 30000,
      Number(amount === first),
      uid,
    );
    if (!reserved.changes) return res.sendStatus(409);
    const info = await provider.create(id, uid, amount);
    if (!info.invoice_id) throw Error("Missing invoice");
    const detail = {
      id,
      amount,
      days,
      qr: info.qr_image,
      links: (info.urls || [])
        .filter((x) => /^(https|[a-z0-9-]{2,32}bank|qpay):\/\//i.test(x.link))
        .map(({ name, link }) => ({ name, link })),
    };
    await run(
      "UPDATE orders SET invoice=?,detail=? WHERE id=?",
      info.invoice_id,
      JSON.stringify(detail),
      id,
    );
    res.json(detail);
  });
  app.post("/api/orders/:id/check", auth, limited, async (req, res) => {
    const order = await row(req.params.id);
    if (!order || order.uid !== req.user.id) return res.sendStatus(404);
    res.json({ paid: await settle(order) });
  });
  app.post("/api/wire/webhook", async (_, res) => {
    if (!provider) return res.sendStatus(503);
    const event = await wireEvent(request, env.WIRE_WEBHOOK_SECRET);
    if (!event) return res.sendStatus(400);
    if (event.type !== "payment_intent.succeeded" || !event.data?.id)
      return res.sendStatus(200);
    const order = await get(
      "SELECT * FROM orders WHERE invoice=? AND mode='wire'",
      event.data.id,
    );
    return res.sendStatus(!order || (await settle(order)) ? 200 : 503);
  });
}
const day = 86400000,
  bytes = (s) => new TextEncoder().encode(s);
const hex = (a) =>
  Array.from(new Uint8Array(a), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const key = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (s) => hex(await crypto.subtle.digest("SHA-256", bytes(s)));
const b64 = (a) =>
  btoa(String.fromCharCode(...new Uint8Array(a)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decode = (s) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
const encode = (x) => b64(bytes(JSON.stringify(x)));
async function graduation(
  { app, get, all, run, auth, admin, env, origin },
  seed,
) {
  const token = env.CERTIFIER_TOKEN,
    group = env.CERTIFIER_GROUP_ID,
    live = !!(
      token &&
      group &&
      env.BADGE_JWK &&
      env.CERTIFIER_MODE === "live" &&
      env.PUBLIC_ORIGIN === origin
    );
  let jwk = env.BADGE_JWK;
  if (!jwk) {
    const query = "SELECT pem FROM demoKeys WHERE id=1";
    if (!(jwk = (await get(query))?.pem)) {
      const pair = await crypto.subtle.generateKey("Ed25519", true, [
        "sign",
        "verify",
      ]);
      await run(
        "INSERT OR IGNORE INTO demoKeys VALUES(1,?)",
        JSON.stringify(await crypto.subtle.exportKey("jwk", pair.privateKey)),
      );
      jwk = (await get(query)).pem;
    }
  }
  const { x, kty, crv } = JSON.parse(jwk),
    publicKey = { x, kty, crv };
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(jwk),
    "Ed25519",
    false,
    ["sign"],
  );
  const verifyKey = await crypto.subtle.importKey(
    "jwk",
    publicKey,
    "Ed25519",
    false,
    ["verify"],
  );
  const base = origin + "/api/graduation",
    kid = base + "/key",
    issuer = {
      id: base + "/issuer",
      type: ["Profile"],
      name: "Rainy AI Academy" + (env.BADGE_JWK ? "" : " (DEMO)"),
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
      ...publicKey,
      kid,
      alg: "EdDSA",
      use: "sig",
    }),
  );
  app.get("/api/graduation/issuer", (_, res) => res.json(issuer));
  app.get("/api/graduation/achievement", (_, res) => res.json(achievement));
  const project = async (uid) =>
    await get("SELECT * FROM projects WHERE uid=?", uid);
  const missing = async (uid) => {
    const done = new Set(
      (await all("SELECT lesson FROM progress WHERE uid=?", uid)).map(
        (x) => x.lesson,
      ),
    );
    return seed.filter((l) => !done.has(l.id)).length;
  };
  app.get("/api/graduation", auth, async (req, res) => {
    const uid = req.user.id,
      p = await project(uid);
    res.json({
      live,
      demoKey: !env.BADGE_JWK,
      remaining: await missing(uid),
      work: p?.work,
      marks: p?.marks,
      feedback: p?.feedback,
      issued: p?.issued,
      delivery: p?.delivery,
      link: p?.issued ? base + "/verify/" + p.id : null,
      queue: req.user.admin
        ? await all(
            "SELECT id,work FROM projects WHERE marks IS NULL AND uid<>?",
            uid,
          )
        : [],
    });
  });
  const valid = (s, n, max) =>
    typeof s === "string" && s.trim().length >= n && s.length <= max;
  app.post("/api/graduation/submit", auth, async (req, res) => {
    const uid = req.user.id,
      { parts } = req.body;
    if (await missing(uid)) return res.sendStatus(403);
    if (
      !Array.isArray(parts) ||
      parts.length !== 5 ||
      !parts.every((x) => valid(x, 30, 1200))
    )
      return res.sendStatus(422);
    const r = await run(
      "INSERT INTO projects(uid,id,work) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET id=excluded.id,work=excluded.work,marks=NULL,feedback=NULL,reviewer=NULL WHERE projects.issued IS NULL AND projects.marks IS NOT NULL",
      uid,
      crypto.randomUUID(),
      JSON.stringify(parts),
    );
    return r.changes ? res.json({ ok: true }) : res.sendStatus(409);
  });
  app.post("/api/graduation/review", admin, async (req, res) => {
    const { id, marks, feedback } = req.body;
    if (
      !valid(id, 36, 36) ||
      !valid(feedback, 10, 1000) ||
      !Array.isArray(marks) ||
      marks.length !== 5 ||
      !marks.every((x) => typeof x === "boolean")
    )
      return res.sendStatus(422);
    const p = await get(
      "SELECT uid FROM projects WHERE id=? AND marks IS NULL",
      id,
    );
    if (!p || p.uid === req.user.id || (await missing(p.uid)))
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
          id: "urn:uuid:" + crypto.randomUUID(),
          type: ["AchievementSubject"],
          achievement,
        },
      };
      const input =
        encode({ typ: "vc+jwt", alg: "EdDSA", kid }) + "." + encode(vc);
      badge =
        input +
        "." +
        b64(await crypto.subtle.sign("Ed25519", privateKey, bytes(input)));
    }
    await run(
      "UPDATE projects SET marks=?,feedback=?,reviewer=?,issued=?,badge=? WHERE id=? AND marks IS NULL",
      JSON.stringify(marks),
      feedback.trim(),
      req.user.id,
      issued,
      badge,
      id,
    );
    res.json({ passed });
  });
  app.get("/api/graduation/verify/:id", async (req, res) => {
    const p = await get(
      "SELECT badge,issued FROM projects WHERE id=? AND issued IS NOT NULL",
      req.params.id,
    );
    if (!p) return res.sendStatus(404);
    const [h, b, s] = p.badge.split(".");
    const valid = await crypto.subtle.verify(
      "Ed25519",
      verifyKey,
      decode(s),
      bytes(h + "." + b),
    );
    res.json({ ...p, valid, issuer, title, key: kid });
  });
  app.get("/api/graduation/download", auth, async (req, res) => {
    const p = await project(req.user.id);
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
    const r = await run(
      "UPDATE projects SET delivery='pending' WHERE uid=? AND issued IS NOT NULL AND (delivery IS NULL OR (delivery='demo' AND ?=1))",
      uid,
      +live,
    );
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
    await run(
      "UPDATE projects SET delivery=?,provider=? WHERE uid=?",
      status,
      provider,
      uid,
    );
    res.json({ status });
  });
}

schema.push(
  "CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY,expires INTEGER,n INTEGER)",
  "CREATE TABLE IF NOT EXISTS oauth(state TEXT PRIMARY KEY,browser TEXT,verifier TEXT,expires INTEGER)",
  "CREATE TRIGGER IF NOT EXISTS grant_wire_pro AFTER UPDATE OF payment ON orders WHEN OLD.payment IS NULL AND NEW.payment IS NOT NULL AND NEW.mode='wire' BEGIN UPDATE users SET until=max(NEW.paid,until)+NEW.days*86400000 WHERE id=NEW.uid; END",
);
let ready = false;
async function handle(request, env) {
  const url = new URL(request.url),
    { origin, pathname: path } = url,
    method = request.method,
    now = Date.now();
  if (path != "/healthz" && !path.startsWith("/api/"))
    return env.ASSETS.fetch(request);
  let response;
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const res = {
    sendStatus(status) {
      return (response = new Response(null, { status, headers }));
    },
    json(data) {
      return (response = Response.json(data, { headers }));
    },
    attachment(name) {
      headers.set("Content-Disposition", 'attachment; filename="' + name + '"');
      return res;
    },
    type(t) {
      headers.set("Content-Type", t);
      return res;
    },
    send(data) {
      return (response = new Response(data, { headers }));
    },
    redirect(location) {
      headers.set("Location", location);
      return res.sendStatus(302);
    },
  };
  if (!env.DB) return res.sendStatus(503);
  const db = env.DB,
    stmt = (q, ...args) =>
      args.length ? db.prepare(q).bind(...args) : db.prepare(q),
    get = (...a) => stmt(...a).first(),
    all = async (...a) => (await stmt(...a).all()).results,
    run = async (...a) => (await stmt(...a).run()).meta;
  if (!ready) {
    await db.batch(schema.map((q) => stmt(q)));
    ready = true;
  }
  if (path === "/healthz")
    return res.json({
      database: (await get("SELECT count(*) AS n FROM edits")).n >= 0,
      lessons: seed.length,
    });
  let body = {};
  if (method === "POST" && path !== "/api/wire/webhook") {
    if (
      request.headers.get("origin") !== origin ||
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      return res.sendStatus(403);
    if (Number(request.headers.get("content-length") || 0) > 65536)
      return res.sendStatus(413);
    body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return res.sendStatus(400);
  }
  const cookie = (name) =>
    (request.headers.get("Cookie") || "")
      .split(/; */)
      .find((s) => s.startsWith(name + "="))
      ?.split("=")[1] || "";
  const set = (name, v, ttl) =>
    headers.append(
      "Set-Cookie",
      name +
        "=" +
        v +
        "; Max-Age=" +
        ttl +
        "; Path=/; HttpOnly; Secure; SameSite=Lax",
    );
  const token = await hash(cookie("__Host-rainy"));
  const user = cookie("__Host-rainy")
    ? await get(
        "SELECT u.id,coalesce(p.display,u.name) AS name,p.email,p.level,until,admin,u.name LIKE 'google:%' AS verified FROM users u JOIN sessions s ON u.id=s.uid LEFT JOIN profile p ON u.id=p.uid WHERE token=? AND expires>?",
        token,
        now,
      )
    : null;
  const req = { body, user, path, params: {} };
  async function issue(uid, salt) {
    const value = key();
    const result = await db.batch([
      stmt("DELETE FROM sessions WHERE token=? OR expires<=?", token, now),
      stmt(
        "INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND salt IS ?",
        await hash(value),
        now + 30 * day,
        uid,
        salt,
      ),
    ]);
    if (!result[1].meta.changes) throw Error("Session conflict");
    set("__Host-rainy", value, 2592000);
  }
  const google = !!(
    env.GOOGLE_CLIENT_ID &&
    env.GOOGLE_CLIENT_SECRET &&
    env.PUBLIC_ORIGIN === origin
  );
  if (method === "POST" && path === "/api/logout") {
    await run("DELETE FROM sessions WHERE token=?", token);
    set("__Host-rainy", "", 0);
    return res.json({});
  }
  if (
    method === "POST" &&
    /^\/api\/(login|register|recover|google\/start|orders.*)$/.test(path)
  ) {
    const window = Math.floor(now / 900000);
    const id = await hash(
      (request.headers.get("CF-Connecting-IP") || "local") +
        ":" +
        window +
        ":" +
        path.split("/")[2],
    );
    const count = await get(
      "INSERT INTO limits VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET n=n+1 RETURNING n",
      id,
      (window + 1) * 900000,
    );
    if (count.n > 20) return res.sendStatus(429);
    if (count.n === 1) await run("DELETE FROM limits WHERE expires<=?", now);
  }
  if (
    method === "POST" &&
    ["/api/login", "/api/register", "/api/recover"].includes(path)
  ) {
    const name = String(body.name || "")
        .trim()
        .normalize()
        .toLowerCase(),
      { password, recovery } = body;
    if (
      (!gmail(name) && !/^[a-zа-яёөү0-9_.-]{3,32}$/u.test(name)) ||
      !valid(password, 10, 128)
    )
      return res.sendStatus(400);
    const old = await get("SELECT * FROM users WHERE name=?", name),
      login = path === "/api/login",
      salt = (login && old?.salt) || key(),
      code = key();
    const material = await crypto.subtle.importKey(
      "raw",
      bytes(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const secret = hex(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          salt: bytes(salt),
          iterations: 100000,
        },
        material,
        256,
      ),
    );
    let uid = old?.id;
    if (login) {
      if (
        !old ||
        !crypto.subtle.timingSafeEqual(bytes(secret), bytes(old.secret))
      )
        return res.sendStatus(401);
    } else if (path === "/api/register") {
      const created = await run(
        "INSERT OR IGNORE INTO users(name,salt,secret,recovery) VALUES(?,?,?,?)",
        name,
        salt,
        secret,
        await hash(code),
      );
      if (!created.changes) return res.sendStatus(409);
      uid = created.last_row_id;
      if (gmail(name))
        await run(
          "INSERT INTO profile(uid,display,email) VALUES(?,?,?)",
          uid,
          displayName(body.display, "Суралцагч " + uid),
          name,
        );
    } else {
      if (
        !uid ||
        !valid(recovery) ||
        !(
          await run(
            "UPDATE users SET salt=?,secret=?,recovery=? WHERE id=? AND recovery=?",
            salt,
            secret,
            await hash(code),
            uid,
            await hash(recovery.trim()),
          )
        ).changes
      )
        return res.sendStatus(401);
      await run("DELETE FROM sessions WHERE uid=?", uid);
    }
    await issue(uid, salt);
    return res.json(login ? {} : { recovery: code });
  }
  if (path.startsWith("/api/google/")) {
    if (!google) return res.sendStatus(503);
    const client_id = env.GOOGLE_CLIENT_ID,
      redirect_uri = origin + "/api/google/callback";
    if (path === "/api/google/start" && method === "POST") {
      const state = key(),
        browser = key(),
        verifier = key();
      await run("DELETE FROM oauth WHERE expires<=?", now);
      await run(
        "INSERT INTO oauth VALUES(?,?,?,?)",
        state,
        await hash(browser),
        verifier,
        now + 600000,
      );
      set("__Host-login", browser, 600);
      return res.json({
        url:
          "https://accounts.google.com/o/oauth2/v2/auth?" +
          new URLSearchParams({
            client_id,
            redirect_uri,
            state,
            scope: "openid email profile",
            response_type: "code",
            code_challenge_method: "S256",
            code_challenge: b64(
              await crypto.subtle.digest("SHA-256", bytes(verifier)),
            ),
          }),
      });
    }
    if (path === "/api/google/callback" && method === "GET") {
      const row = await get(
        "DELETE FROM oauth WHERE state=? AND browser=? AND expires>? RETURNING verifier",
        url.searchParams.get("state"),
        await hash(cookie("__Host-login")),
        now,
      );
      set("__Host-login", "", 0);
      const fail = () => res.redirect("/#google-error");
      if (!row) return fail();
      const r = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        redirect: "error",
        body: new URLSearchParams({
          client_id,
          redirect_uri,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          grant_type: "authorization_code",
          code: url.searchParams.get("code"),
          code_verifier: row.verifier,
        }),
      });
      if (!r.ok) return fail();
      const { access_token } = await r.json();
      const info = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          redirect: "error",
          headers: { Authorization: "Bearer " + access_token },
        },
      );
      if (!info.ok) return fail();
      const p = await info.json();
      if (!p.sub || p.email_verified !== true || !gmail(p.email)) return fail();
      const identity = "google:" + p.sub;
      await run("INSERT OR IGNORE INTO users(name) VALUES(?)", identity);
      const { id } = await get("SELECT id FROM users WHERE name=?", identity);
      await run(
        "INSERT INTO profile(uid,display,email) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email",
        id,
        displayName(p.given_name, "Суралцагч " + id),
        p.email,
      );
      await issue(id, null);
      return res.redirect("/#account");
    }
  }
  let handler, guards;
  function route(verb) {
    return (pattern, ...args) => {
      if (method !== verb) return;
      const match = path.match(
        new RegExp("^" + pattern.replace(/:\w+/, "([^/]+)") + "$"),
      );
      if (match) {
        handler = args.pop();
        guards = args;
        req.params.id = req.params.code = match[1];
      }
    };
  }
  let provider = null;
  if (env.PUBLIC_ORIGIN === origin) provider = merchant(env);
  const auth = "auth",
    admin = "admin",
    context = {
      request,
      app: { get: route("GET"), post: route("POST") },
      auth,
      admin,
      req,
      res,
      get,
      all,
      run,
      google,
      provider,
      origin,
      env,
      pro: (u) => !!u && (u.admin === 1 || u.until > now),
    };
  if (path.startsWith("/api/graduation"))
    await graduation(
      context,
      seed.filter((l) => !l.challenge && !l.series),
    );
  else if (/^\/api\/(orders|wire)/.test(path)) payments(context);
  else await core(context);
  if (!handler) return res.sendStatus(404);
  if (guards.includes(auth) && !user) return res.sendStatus(401);
  if (guards.includes(admin) && !user?.admin) return res.sendStatus(403);
  await handler(req, res);
  return response;
}
export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error(e.name, e.stack?.split("\n")[1]);
      return new Response(null, { status: 500 });
    }
  },
};
