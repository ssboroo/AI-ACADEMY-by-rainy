import { createHmac } from "node:crypto";
import { merchant, signedEvent } from "../server/payment.js";
import { once } from "node:events";
import { test } from "node:test";
import assert from "node:assert/strict";

import { academy } from "../server/index.js";
import { lessons } from "../server/content.js";
import { validLesson } from "../server/catalog.js";
const user = { name: "Бороо1", password: "sample-user-secret" };
const premium = lessons.filter((l) => !l.free);
function setup(t, provider = null) {
  const { app, db } = academy({ DB_PATH: ":memory:" }, provider);
  const srv = app.listen(0, "127.0.0.1");
  const ready = once(srv, "listening");
  t.after(() => {
    srv.close();
    db.close();
  });
  let cookie = "";
  async function call(
    path,
    body,
    status = 200,
    origin = "http://localhost:3000",
    sig = "",
  ) {
    await ready;
    const r = await fetch(
      "http://127.0.0.1:" + srv.address().port + "/api/" + path,
      {
        headers: {
          origin,
          cookie,
          "wirepayment-signature": sig,
          "content-type": "application/json",
        },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      },
    );
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    assert.equal(r.status, status, path);
    return r.headers.get("content-type")?.includes("json")
      ? r.json()
      : r.text();
  }
  return { call, db };
}
const solution = (l) => ({
  id: l.id,
  answer: l.correct,
  ...(l.challenge ? { checkpoint: l.challenge.answer } : {}),
  steps: l.steps,
  errors: 0,
});
test("1000 unique validated lessons, 40 free, 960 Pro", (t) => {
  const { db } = setup(t);
  assert.equal(new Set(lessons.map((l) => l.id)).size, 1000);
  assert.ok(lessons.every(validLesson));
  assert.equal(premium.length, 960);
});
test("identity, origin checks, session termination and single-use recovery", async (t) => {
  const { call } = setup(t);
  await call("register", user, 403, "https://example.com");
  const { recovery } = await call("register", user);
  await call("register", user, 409);
  const { user: u } = await call("state");
  assert.equal(u.name, "бороо1");
  assert.equal(u.secret, undefined);
  await call("logout", {});
  assert.equal((await call("state")).user, null);
  await call("login", { ...user, password: "incorrect-password" }, 401);
  await call("login", user);
  await call("recover", { ...user, password: "new-password", recovery });
  await call("recover", { ...user, recovery }, 401);
  await call("login", user, 401);
  await call("login", { ...user, password: "new-password" });
});
test("verified completion, repeated reviews, certificate and premium isolation", async (t) => {
  const { call, db } = setup(t);

  const guest = await call("state");
  assert.equal(guest.lessons.filter((l) => l.body).length, 40);
  assert.ok(!guest.lessons[20].correct);
  await call("attempt", solution(lessons[0]), 401);
  await call("register", user);
  await call("attempt", solution(premium[0]), 403);
  await call("attempt", { ...solution(lessons[0]), answer: "bad" }, 422);
  await call("attempt", { ...solution(lessons[0]), steps: [] }, 422);
  db.exec("UPDATE users SET until=9999999999999");
  for (const l of lessons.filter((x) => x.course === 0))
    await call("attempt", solution(l));
  await call("attempt", { ...solution(lessons[0]), errors: 2 });
  const { certs, progress } = await call("state");
  assert.equal(certs.length, 1);
  assert.equal(progress.length, 27);
  assert.equal(progress.find((p) => p.lesson === lessons[0].id).level, 0);
  await call("logout", {});
  assert.equal((await call("certificate/" + certs[0].code)).name, "бороо1");
  await call("register", { ...user, name: "other" });
  assert.equal((await call("state")).progress.length, 0);
});
test("admin only editing and version conflict prevention", async (t) => {
  const { call, db } = setup(t);
  await call("register", user);
  await call("admin/lesson", lessons[0], 403);
  db.exec("UPDATE users SET admin=1");
  const updated = await call("admin/lesson", {
    ...lessons[0],
    title: "Шинэ гарчиг",
  });
  assert.equal(updated.revision, 1);
  await call("admin/lesson", lessons[0], 409);
  await call("admin/lesson", { ...updated, steps: ["a", "a", "b"] }, 400);
  assert.equal((await call("state")).lessons[0].title, "Шинэ гарчиг");
});
test("no payment provider, no checkout", async (t) => {
  const { call, db } = setup(t);

  await call("register", user);
  await call("orders", offer, 503);
});
const wireEnv = {
  WIRE_API_KEY: "sk_live_fixture",
  WIRE_WEBHOOK_SECRET: "whsec_fixture",
  PUBLIC_ORIGIN: "https://academy.example.org",
};
const offer = { plan: 0, amount: 39900 };
const signature = (raw, t = Math.floor(Date.now() / 1000)) =>
  "t=" +
  t +
  ",v1=" +
  createHmac("sha256", wireEnv.WIRE_WEBHOOK_SECRET)
    .update(t + ".")
    .update(raw)
    .digest("hex");
function exampleWire() {
  const ledger = { calls: [], pi: null };
  ledger.provider = merchant(wireEnv, async (url, opts) => {
    ledger.calls.push({ url, opts });
    assert.equal(opts.headers.Authorization, "Bearer sk_live_fixture");
    assert.equal(opts.redirect, "error");
    const payload = opts.body && JSON.parse(opts.body);
    if (url === "https://api.wire.mn/v1/payment_intents") {
      assert.equal(payload.amount, 39900);
      assert.equal(payload.currency, "MNT");
      assert.equal(payload.allowed_operators, undefined);
      ledger.pi = {
        ...payload,
        id: "pi_test",
        object: "payment_intent",
        status: "requires_payment_method",
        livemode: true,
        client_secret: "hidden",
      };
      return Response.json(ledger.pi);
    }
    if (url === "https://api.wire.mn/v1/checkout/sessions") {
      assert.equal(payload.payment_intent, "pi_test");
      assert.equal(
        payload.success_url,
        wireEnv.PUBLIC_ORIGIN + "/#plans/return/" + ledger.pi.metadata.order_id,
      );
      assert.equal(
        payload.cancel_url,
        wireEnv.PUBLIC_ORIGIN + "/#plans/cancel/" + ledger.pi.metadata.order_id,
      );
      if (ledger.fail) return new Response("", { status: 503 });
      return Response.json({
        id: "cs_test",
        object: "checkout_session",
        status: "open",
        url: ledger.url || "https://pay.wire.mn/c/cs_test",
        payment_intent: "pi_test",
      });
    }
    assert.equal(url, "https://api.wire.mn/v1/payment_intents/pi_test");
    assert.equal(opts.method, "GET");
    return Response.json(ledger.pi);
  });
  return ledger;
}
const wireEvent = () => ({
  id: "evt_test",
  object: "event",
  type: "payment_intent.succeeded",
  data: {
    object: "payment_intent",
    id: "pi_test",
    status: "succeeded",
    currency: "MNT",
    amount: 39900,
  },
});
test("Wire checkout enforces the only price, validates all server fields and grants 30 days once", async (t) => {
  const ledger = exampleWire(),
    { call, db } = setup(t, ledger.provider);
  await call("register", user);
  assert.deepEqual((await call("state")).plans, [["1 сар", 30, 39900]]);
  await call("orders", { plan: 1 }, 400);
  await call("orders", { plan: 0, amount: 5900 }, 400);
  const order = await call("orders", offer);
  assert.deepEqual(order, {
    id: ledger.pi.metadata.order_id,
    url: "https://pay.wire.mn/c/cs_test",
    amount: 39900,
    days: 30,
  });
  assert.equal((await call("orders", offer)).id, order.id);
  const path = "orders/" + order.id + "/check";
  const event = wireEvent(),
    webhook = (status = 200) =>
      call("wire/webhook", event, status, "", signature(JSON.stringify(event)));
  await call("wire/webhook", event, 400, "");
  await webhook(503);
  assert.equal((await call(path, {})).paid, false);
  const pi = { ...ledger.pi, status: "succeeded" };
  for (const attrs of [
    { amount: 1 },
    { currency: "USD" },
    { id: "pi_other" },
    { metadata: {} },
    { livemode: false },
  ]) {
    ledger.pi = { ...pi, ...attrs };
    await call(path, {}, 503);
  }
  assert.equal((await call("state")).pro, false);
  ledger.pi = pi;
  await Promise.all([webhook(), call(path, {}), webhook()]);
  const state = await call("state");
  assert.equal(state.pro, true);
  assert.ok(Math.abs(state.user.until - Date.now() - 30 * 86400000) < 3500);
  assert.equal(
    db.prepare("SELECT count(*) n FROM orders WHERE paid IS NOT NULL").get().n,
    1,
  );
  await call("attempt", solution(premium[0]));
  await call("register", { ...user, name: "other" });
  await call(path, {}, 404);
  assert.equal((await call("state")).pro, false);
});
test("Wire rejects stale and altered notifications and verifies the original bytes", () => {
  const raw = Buffer.from(JSON.stringify(wireEvent(), null, 2));
  assert.equal(
    signedEvent(raw, signature(raw), wireEnv.WIRE_WEBHOOK_SECRET).id,
    "evt_test",
  );
  assert.equal(
    signedEvent(raw, signature(raw, 123), wireEnv.WIRE_WEBHOOK_SECRET),
    null,
  );
  assert.equal(
    signedEvent(
      raw,
      signature(JSON.stringify(wireEvent())),
      wireEnv.WIRE_WEBHOOK_SECRET,
    ),
    null,
  );
  assert.equal(merchant({ ...wireEnv, WIRE_WEBHOOK_SECRET: "" }), null);
});
test("Checkout retry resumes the existing intent and rejects an untrusted redirect", async (t) => {
  const ledger = exampleWire(),
    { call } = setup(t, ledger.provider);
  await call("register", user);
  ledger.fail = true;
  await call("orders", offer, 503);
  ledger.fail = false;
  ledger.url = "https://example.org/c/cs_test";
  await call("orders", offer, 503);
  ledger.url = null;
  const order = await call("orders", offer);
  const posts = ledger.calls.filter((c) => c.opts.method === "POST");
  assert.equal(posts.length, 4);
  assert.equal(
    new Set(posts.map((c) => c.opts.headers["Idempotency-Key"])).size,
    2,
  );

  assert.equal(order.amount, 39900);
});
test("Gmail as a local identifier, independent display name and saved level", async (t) => {
  const { call, db } = setup(t);
  const account = { ...user, name: "Student.MN@gmail.com", display: "Болор" };
  await call("level", { level: 0 }, 401);
  await call("register", { ...account, name: "bad..address@gmail.com" }, 400);
  await call("register", account);
  await call("level", { level: 5 }, 400);
  await call("level", { level: 4 });
  assert.equal((await call("state")).user.level, 4);
  await call("level", { level: 2 });
  await call("logout", {});
  await call("login", { ...account, name: "student.mn@gmail.com" });
  const { user: u } = await call("state");
  assert.equal(u.level, 2);
  assert.equal(u.name, "Болор");
  assert.equal(u.verified, 0);
  db.exec("UPDATE users SET until=9999999999999");
  for (const l of lessons.filter((x) => x.course === 0))
    await call("attempt", solution(l));
  const { certs } = await call("state");
  const cert = await call("certificate/" + certs[0].code);
  assert.equal(cert.name, "Болор");
  assert.equal(cert.email, undefined);
});
test("course counts, legacy identifiers and distinct 1000-lesson content", () => {
  const counts = [
    27, 39, 61, 55, 81, 101, 67, 53, 57, 52, 57, 19, 28, 23, 39, 44, 37, 41, 27,
    32, 22, 38,
  ];
  counts.forEach((count, i) =>
    assert.deepEqual(
      lessons.filter((l) => l.course === i).map((l) => l.id),
      Array.from({ length: count }, (_, n) => i + "-" + n),
    ),
  );
  for (const key of [
    "title",
    "example",
    "task",
    "solution",
    "question",
    "body",
  ])
    assert.equal(new Set(lessons.map((l) => l[key])).size, 1000, key);
  for (const l of lessons) {
    assert.ok(l.question.endsWith("?"), l.id);
    assert.ok(l.example.length > 50 && l.solution.length > 45, l.id);
  }
  const units = Map.groupBy(
    lessons.filter((l) => l.unitPart),
    (l) => l.course + "/" + l.section,
  );
  assert.equal(units.size, 124);
  for (const section of units.values()) {
    assert.equal(section.length, 5);
    assert.equal(section.filter((l) => l.transfer).length, 1);
    assert.equal(section.at(-1).transfer, true);
    assert.deepEqual(
      section.map((l) => l.unitPart),
      [1, 2, 3, 4, 5],
    );
    for (const l of section) {
      assert.ok(!l.task.includes(l.question), l.id);
      assert.ok(!l.example.includes(l.question), l.id);
    }
  }
});
for (const courses of [
  [0, 1, 2, 3],
  [4, 5],
  [6, 7],
  [8, 9, 10],
  [11, 12, 13],
  [14, 15, 16, 17],
  [18, 19, 20, 21],
])
  test(
    "verified progression and certificates for courses " + courses,
    async (t) => {
      const { db, call } = setup(t);
      await call("register", user);
      db.exec("UPDATE users SET until=9999999999999");
      const batch = lessons.filter((l) => courses.includes(l.course));
      for (const l of batch) await call("attempt", solution(l));
      const state = await call("state");
      assert.equal(state.progress.length, batch.length);
      assert.equal(state.certs.length, courses.length);
      db.exec("UPDATE users SET until=0");
      const expired = await call("state");
      assert.equal(expired.lessons.filter((l) => l.example).length, 40);
      assert.equal(expired.lessons.filter((l) => l.solution).length, 40);
    },
  );

test("graduation: independent grading, resubmission, signed badge and demo delivery", async (t) => {
  const { call, db } = setup(t);
  const submit = {
    parts: Array.from(
      { length: 5 },
      (_, i) => i + " Example project answer with enough detail",
    ),
  };
  await call("register", user);
  assert.equal((await call("graduation")).remaining, 748);
  await call("graduation/submit", submit, 403);
  const insert = db.prepare("INSERT INTO progress VALUES(1,?,0,0,0,1)");
  for (const l of lessons.slice(0, 348)) insert.run(l.id);
  assert.equal((await call("graduation")).remaining, 400);
  await call("graduation/submit", submit, 403);
  for (const l of lessons.slice(348, 748)) insert.run(l.id);
  await call("graduation/submit", { parts: ["too short"] }, 422);
  await call("graduation/submit", submit);
  const review = {
    id: db.prepare("SELECT id FROM projects").get().id,
    marks: [true, true, true, false, false],
    feedback: "Нотолгоогоо дахин шалга.",
  };
  await call("graduation/review", review, 403);
  db.exec("UPDATE users SET admin=1");
  await call("graduation/review", review, 403);
  const teacher = { ...user, name: "teacher1" };
  await call("register", teacher);
  db.exec("UPDATE users SET admin=1 WHERE id=2");
  assert.equal((await call("graduation/review", review)).passed, false);
  await call("login", user);
  await call("graduation/download", undefined, 404);
  await call("graduation/submit", submit);
  await call("login", teacher);
  review.id = (await call("graduation")).queue[0].id;
  review.marks[3] = true;
  assert.equal((await call("graduation/review", review)).passed, true);
  await call("login", user);
  const token = await call("graduation/download");
  const badge = JSON.parse(Buffer.from(token.split(".")[1], "base64url"));
  assert.equal(badge.type[1], "OpenBadgeCredential");
  const check = await call("graduation/verify/" + review.id);
  assert.equal(check.valid, true);
  assert.equal(check.badge, token);
  assert.ok(!JSON.stringify(check).includes(user.name));
  await call("graduation/send", { live: false }, 403);
  const consent = { live: false, consent: true };
  assert.equal((await call("graduation/send", consent)).status, "demo");
  await call("graduation/send", consent, 409);
});
test("Certifier request shape and duplicate handling", async () => {
  const { deliver } = await import("../server/graduation.js");
  const recipient = { name: "Example", email: "test@example.invalid" };
  assert.equal(
    await deliver("fake", "g", recipient, async (url, init) => {
      assert.equal(
        url,
        "https://api.certifier.io/v1/credentials/create-issue-send",
      );
      assert.deepEqual(JSON.parse(init.body), { groupId: "g", recipient });
      assert.equal(init.headers.Authorization, "Bearer fake");
      return Response.json(
        { id: "ok", groupId: "g", status: "issued" },
        { status: 201 },
      );
    }),
    "ok",
  );
  await assert.rejects(
    deliver(
      "fake",
      "g",
      recipient,
      async () => new Response(null, { status: 409 }),
    ),
  );
});

test("22 optional challenges validate both checkpoints and explanations", async (t) => {
  const { call, db } = setup(t);
  const extra = lessons.filter((l) => l.challenge);
  assert.equal(extra.length, 22);
  assert.deepEqual(
    extra.map((l) => l.course),
    Array.from({ length: 22 }, (_, i) => i),
  );
  const answers = [
    3, 96, 6, 3, 1080, 16, 3, 49000, 5500, 3, 2, 12, 2, 3, 120, 24, 11, 2, 5,
    6000, 15, 70,
  ];
  const free = await call("state");
  assert.deepEqual(
    free.lessons.filter((l) => l.challenge).map((l) => l.id),
    ["0-21", "1-26"],
  );
  await call("register", user);
  await call("attempt", solution(extra[3]), 403);
  db.exec("UPDATE users SET until=9999999999999");
  for (const [i, l] of extra.entries()) {
    const check = l.challenge;
    assert.equal(check.answer, answers[i]);
    assert.equal(new Set([l.correct, l.wrong, check.alternative]).size, 3);
    assert.equal(new Set(check.feedback).size, 2);
    assert.equal(new Set(check.criteria).size, 3);
    assert.ok(!l.example.includes(l.question));
    const ok = solution(l);
    await call("attempt", { ...ok, checkpoint: undefined }, 422);
    await call("attempt", { ...ok, checkpoint: check.answer + 1 }, 422);
    await call("attempt", { ...ok, answer: check.alternative }, 422);
    await call("attempt", ok);
  }
  assert.equal((await call("state")).progress.length, 22);
  assert.equal((await call("graduation")).remaining, 748);
  db.exec("UPDATE users SET admin=1");
  const edited = await call("admin/lesson", {
    ...extra[0],
    title: "Шинэ хувилбар",
    challenge: null,
  });
  assert.deepEqual(edited.challenge, extra[0].challenge);
});
test("all core lessons are sufficient without optional practice", async (t) => {
  const { db, call } = setup(t);
  await call("register", user);
  db.exec("UPDATE users SET until=9999999999999");
  for (const l of lessons.filter(
    (l) => l.course === 0 && !l.challenge && !l.mission,
  ))
    await call("attempt", solution(l));
  const s = await call("state");
  assert.equal(s.certs.length, 1);
  assert.equal(s.certs[0].course, 0);
});

test("five guided levels map every lesson to an actionable Mongolian practice", async (t) => {
  const { curriculum, fieldwork, toolbook, purpose } =
    await import("../server/tools.js");
  assert.deepEqual(
    curriculum.flat().sort((a, b) => a - b),
    Array.from({ length: 22 }, (_, i) => i),
  );
  const route = curriculum.map((ids) =>
    ids.flatMap((id) => lessons.filter((l) => l.course === id && l.focus)),
  );
  assert.deepEqual(
    route.map((x) => x.length),
    [7, 8, 16, 8, 7],
  );
  assert.equal(route[0][0].id, "0-0");
  assert.equal(route[4].at(-1).id, "21-20");
  assert.equal(new Set(route.flat().map((l) => l.course)).size, 22);
  const prompts = new Set();
  for (const l of lessons) {
    const g = fieldwork(l);
    const t = toolbook[g.tool];
    assert.ok(t, l.id);
    assert.ok(purpose[g.tool].length > 45);
    assert.equal(t.clicks.length, 3);
    for (const u of [t.url, t.docs])
      assert.equal(new URL(u).protocol, "https:");
    for (const item of [
      t.access,
      ...t.clicks,
      g.prompt,
      g.expect,
      g.fix,
      g.project,
    ]) {
      assert.ok(
        item.length > 12 &&
          /[А-Яа-яӨҮөү]/.test(item) &&
          !item.includes("[object Object]"),
        l.id + " " + item,
      );
    }
    prompts.add(g.prompt);
  }
  assert.equal(prompts.size, 1000);
  assert.equal(lessons.filter((l) => l.guide?.english).length, 56);
  const { call, db } = setup(t);
  const guest = await call("state");
  const locked = guest.lessons.find((l) => l.id === "5-4");
  assert.equal(locked.tool, "seed");
  assert.ok(locked.focus);
  assert.equal(locked.guide, undefined);
  assert.ok(!guest.lessons.some((l) => !l.free && l.guide));
  await call("register", user);
  db.exec("UPDATE users SET admin=1");
  const pro = await call("state");
  assert.ok(
    pro.lessons.find((l) => l.id === "5-4").guide.english.includes("pan"),
  );
});

test("five elective series retain their sources, steps and Pro boundaries after an edit", async (t) => {
  const { call, db } = setup(t);
  const series = lessons.filter((l) => l.series);
  assert.deepEqual(series, lessons.slice(770, 800));
  assert.equal(series.filter((l) => l.free).length, 6);
  assert.deepEqual(
    [...Map.groupBy(series, (l) => l.series).values()].map((x) => x.length),
    [6, 6, 6, 6, 6],
  );
  for (const l of series) {
    assert.match(
      l.source,
      /^https:\/\/github\.com\/(microsoft|huggingface)\/[\w-]+\/blob\/[a-f0-9]{40}\/.+\.md$/,
    );
    assert.equal(l.guide.scenario.task, l.task);
    assert.ok(l.guide.scenario.question.endsWith("?"), l.id);
    assert.notEqual(l.question, l.guide.scenario.question);
    assert.notEqual(l.guide.project, l.task);
  }
  const guest = (await call("state")).lessons.filter(
    (l) => l.series && !l.free,
  );
  assert.equal(guest.length, 24);
  for (const l of guest)
    for (const key of [
      "body",
      "solution",
      "source",
      "guide",
      "steps",
      "correct",
    ])
      assert.equal(l[key], undefined);
  await call("register", user);
  const paid = series.find((l) => !l.free);
  await call("attempt", solution(paid), 403);
  db.exec("UPDATE users SET admin=1");
  const task = "Шинэчилсэн дасгалын нөхцөлийг шалга.";
  const saved = await call("admin/lesson", {
    ...paid,
    task,
    series: "",
    source: "",
    guide: null,
  });
  assert.equal(saved.source, paid.source);
  assert.equal(saved.guide.scenario.task, task);
  assert.equal(saved.series, paid.series);
  assert.deepEqual(
    (await call("state")).lessons.find((l) => l.id === paid.id),
    saved,
  );
  for (const l of series) await call("attempt", solution(l));
  assert.equal((await call("state")).certs.length, 0);
  assert.equal((await call("graduation")).remaining, 748);
  const course = paid.course;
  for (const l of lessons.filter(
    (l) => l.course === course && !l.challenge && !l.series && !l.mission,
  ))
    await call("attempt", solution(l));
  assert.equal((await call("state")).certs[0].course, course);
});

test("course certificates require only the original core even where new electives exist", async (t) => {
  const { call, db } = setup(t);
  await call("register", user);
  db.exec("UPDATE users SET until=9999999999999");
  for (const l of lessons.slice(0, 748).filter((l) => l.course === 1))
    await call("attempt", solution(l));
  assert.equal((await call("state")).certs[0].course, 1);
});

test("40 projects pair 200 coached examples with independent quizzes and retain the first 800 slots", async (t) => {
  const { call, db } = setup(t);
  const added = lessons.filter((l) => l.mission);
  assert.deepEqual(added, lessons.slice(800));
  assert.equal(added.length, 200);
  const projects = Map.groupBy(added, (l) => l.mission);
  assert.equal(projects.size, 40);
  const results = new Set();
  for (const [mission, rows] of projects) {
    assert.equal(rows.length, 5);
    assert.equal(mission, rows[0].id);
    const g = rows[0].guide;
    assert.ok(g.model.length > 80, mission);
    results.add(g.model);
    for (const l of rows) {
      assert.ok(l.body.length >= 50, l.id);
      assert.equal(l.guide.demo, g.demo);
      assert.notEqual(l.guide.demo, l.context);
      assert.ok(l.guide.prompt.includes(l.guide.demo));
      assert.ok(l.task.includes(l.context));
      assert.equal(l.steps[1], l.title);
      assert.ok(l.solution.includes(l.correct));
      assert.ok(l.guide.expect.includes(l.guide.scenario.right));
      assert.notEqual(l.guide.scenario.right, l.guide.scenario.wrong);
    }
  }
  assert.equal(results.size, 40);
  const guest = (await call("state")).lessons.slice(800);
  assert.equal(guest.filter((x) => x.body).length, 10);
  for (const x of guest.filter((x) => !x.free)) {
    assert.ok(x.mission);
    for (const k of [
      "guide",
      "context",
      "correct",
      "example",
      "task",
      "solution",
      "hint",
      "steps",
    ])
      assert.equal(x[k], undefined);
  }
  await call("register", user);
  const first = added[0],
    paid = added.find((l) => !l.free);
  await call("attempt", solution(paid), 403);
  await call(
    "attempt",
    { ...solution(first), answer: first.guide.scenario.right },
    422,
  );
  for (const l of added.filter((l) => l.free))
    await call("attempt", solution(l));
  assert.equal((await call("graduation")).remaining, 748);
  assert.equal((await call("state")).certs.length, 0);
  db.exec("UPDATE users SET admin=1");
  const updated = await call("admin/lesson", {
    ...paid,
    mission: "",
    guide: null,
    task: "Даалгаврыг өөрийн үгээр тайлбарла.",
  });
  assert.equal(updated.mission, paid.mission);
  assert.equal(updated.guide.project, updated.task);
  assert.equal(updated.guide.model, paid.guide.model);
});
