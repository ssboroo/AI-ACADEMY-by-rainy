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
  ) {
    await ready;
    const r = await fetch(
      "http://127.0.0.1:" + srv.address().port + "/api/" + path,
      {
        headers: { origin, cookie, "content-type": "application/json" },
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
  steps: l.steps,
  errors: 0,
});
test("348 unique validated lessons, 22 free, 326 Pro", (t) => {
  const { db } = setup(t);
  assert.equal(new Set(lessons.map((l) => l.id)).size, 348);
  assert.ok(lessons.every(validLesson));
  assert.equal(premium.length, 326);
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
  assert.equal(guest.lessons.filter((l) => l.body).length, 22);
  assert.ok(!guest.lessons[20].correct);
  await call("attempt", solution(lessons[0]), 401);
  await call("register", user);
  await call("attempt", solution(premium[0]), 403);
  await call("attempt", { ...solution(lessons[0]), answer: "bad" }, 422);
  await call("attempt", { ...solution(lessons[0]), steps: [] }, 422);
  for (const l of lessons.filter((l) => l.course === 0))
    await call("attempt", solution(l));
  await call("attempt", { ...solution(lessons[0]), errors: 2 });
  const { certs, progress } = await call("state");
  assert.equal(certs.length, 1);
  assert.equal(progress.length, 11);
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
  await call("orders", { plan: 1 }, 503);
});
test("invoice scope, forged callback, amount, currency, replay, concurrent settlement", async (t) => {
  let payment = {
    payment_status: "NEW",
    payment_amount: "19900.00",
    payment_currency: "MNT",
    payment_id: "tx",
  };
  const { call, db } = setup(t, {
    mode: "sandbox",
    create: async (id) => ({ invoice_id: id }),
    check: async () => ({ rows: [payment] }),
  });
  await call("register", user);
  await call("orders", { plan: 99 }, 400);
  const order = await call("orders", { plan: 1, amount: 1 });
  assert.equal(order.amount, 19900);
  assert.equal((await call("orders", { plan: 1 })).id, order.id);
  const path = "orders/" + order.id + "/check";
  await call("qpay/" + order.id, { paid: true }, 503, "");
  for (const attrs of [
    { payment_amount: "1" },
    { payment_currency: "USD" },
    { object_id: "other" },
    { payment_status: "REFUNDED" },
  ]) {
    const old = payment;
    payment = { ...payment, payment_status: "PAID", ...attrs };
    assert.equal((await call(path, {})).paid, false);
    payment = old;
  }
  assert.equal((await call("state")).pro, false);
  payment.payment_status = "PAID";
  await Promise.all([call("qpay/" + order.id, {}, 200, ""), call(path, {})]);
  const state = await call("state");
  assert.equal(state.pro, true);
  assert.ok(Math.abs(state.user.until - Date.now() - 30 * 86400000) < 3000);
  await call("attempt", solution(premium[0]));
  await call("register", { ...user, name: "other" });
  await call(path, {}, 404);
  assert.equal((await call("state")).pro, false);
});
test("Gmail as a local identifier, independent display name and saved level", async (t) => {
  const { call } = setup(t);
  const account = { ...user, name: "Student.MN@gmail.com", display: "Болор" };
  await call("level", { level: 0 }, 401);
  await call("register", { ...account, name: "bad..address@gmail.com" }, 400);
  await call("register", account);
  await call("level", { level: 4 }, 400);
  await call("level", { level: 2 });
  await call("logout", {});
  await call("login", { ...account, name: "student.mn@gmail.com" });
  const { user: u } = await call("state");
  assert.equal(u.level, 2);
  assert.equal(u.name, "Болор");
  assert.equal(u.verified, 0);
  for (const l of lessons.filter((l) => l.course === 0))
    await call("attempt", solution(l));
  const { certs } = await call("state");
  const cert = await call("certificate/" + certs[0].code);
  assert.equal(cert.name, "Болор");
  assert.equal(cert.email, undefined);
});
test("complete all lessons, issue exactly one certificate per course and avoid private cache", async (t) => {
  const { db, call } = setup(t);
  await call("register", user);
  db.exec("UPDATE users SET until=9999999999999");
  for (const key of ["title", "example", "task", "solution", "question"])
    assert.equal(new Set(lessons.map((l) => l[key])).size, 348, key);
  for (const l of lessons) {
    // Allow the 240 requests/minute window to reset during the full sweep.
    if (l === lessons[200])
      await new Promise((resolve) => setTimeout(resolve, 61000));
    assert.ok(l.question.endsWith("?"));
    assert.ok(l.example.length > 50 && l.solution.length > 45, l.id);
    await call("attempt", solution(l));
  }
  const state = await call("state");
  assert.equal(state.progress.length, 348);
  assert.equal(state.certs.length, 22);
  db.exec("UPDATE users SET until=0");
  const expired = await call("state");
  assert.equal(expired.lessons.filter((l) => l.example).length, 22);
  assert.equal(expired.lessons.filter((l) => l.solution).length, 22);
});

test("graduation: independent grading, resubmission, signed badge and demo delivery", async (t) => {
  const { call, db } = setup(t);
  const submit = {
    parts: Array.from(
      { length: 5 },
      (_, i) => i + " Example project answer with enough detail",
    ),
  };
  await call("register", user);
  await call("graduation/submit", submit, 403);
  const insert = db.prepare("INSERT INTO progress VALUES(1,?,0,0,0,1)");
  for (const l of lessons) insert.run(l.id);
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
