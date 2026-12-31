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
  assert.equal(progress.length, 50);
  assert.equal(progress.find((p) => p.lesson === lessons[0].id).level, 0);
  await call("logout", {});
  assert.equal((await call("certificate/" + certs[0].code)).name, "бороо1");
  await call("register", { ...user, name: "other" });
  assert.equal((await call("state")).progress.length, 0);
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
  assert.equal(merchant({ ...wireEnv, WIRE_API_KEY: "" }), null);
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
  await call("level", { level: 11 }, 400);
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
test("graduation: independent grading, resubmission, signed badge and demo delivery", async (t) => {
  const { call, db } = setup(t);
  const submit = {
    parts: Array.from(
      { length: 5 },
      (_, i) => i + " Example project answer with enough detail",
    ),
  };
  await call("register", user);
  assert.equal((await call("graduation")).remaining, 1000);
  await call("graduation/submit", submit, 403);
  const insert = db.prepare("INSERT INTO progress VALUES(1,?,0,0,0,1)");
  for (const l of lessons.slice(0, 348)) insert.run(l.id);
  assert.equal((await call("graduation")).remaining, 652);
  await call("graduation/submit", submit, 403);
  for (const l of lessons.slice(348, 1000)) insert.run(l.id);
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

