import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { welcomeEmail, welcomeService } from "../server/welcome.js";
import { oauth } from "../edge/google.js";
import { httpRoutes, limiter, json } from "../edge/router.js";
import { installApi } from "../server/api.js";

const origin = "https://example.org";
test("Welcome is delivered once per address, no account secret or untrusted markup", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sent = [];
  const env = {
    MAIL_FROM: "letters@example.org",
    EMAIL: {
      async send(msg) {
        sent.push(msg);
      },
    },
  };
  const mail = welcomeService(db, env, origin);
  await mail(1, "learner@example.org", "<img src=x>");
  await mail(2, "Learner@example.org", "Test");
  assert.equal(sent.length, 1);
  assert.ok(sent[0].html.includes("&lt;img src=x&gt;"));
  assert.ok(!sent[0].html.includes("<img src=x>"));
  assert.match(sent[0].text, /#missions\/0-22/);
  assert.equal(sent[0].to, "learner@example.org");
  assert.equal(
    db.prepare("SELECT status FROM welcome_mail").get().status,
    "accepted",
  );
  env.EMAIL.send = async () => {
    throw Error("provider unavailable");
  };
  await mail(3, "other@example.org", null);
  assert.equal(
    db.prepare("SELECT status FROM welcome_mail WHERE uid=3").get().status,
    "check",
  );
  assert.equal(welcomeService(db, {}, origin).enabled, false);
  assert.ok(welcomeEmail(origin, null).html.includes("Тавтай морил!"));
});
test("Worker-style routing protects paid answers, handles session, progress, OAuth and logout", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const app = httpRoutes();
  const env = {
    PUBLIC_ORIGIN: origin,
    NODE_ENV: "production",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "fake-only",
  };
  installApi({
    app,
    db,
    env,
    provider: null,
    google: oauth(env),
    limit: limiter,
    json,
  });
  let cookie = "";
  async function call(path, data, status = 200, source = origin) {
    const r = await app.handle(
      new Request(origin + "/api/" + path, {
        method: data ? "POST" : "GET",
        headers: { origin: source, "content-type": "application/json", cookie },
        body: data ? JSON.stringify(data) : undefined,
      }),
    );
    assert.equal(r.status, status, path);
    if (r.headers.has("set-cookie")) {
      assert.match(
        r.headers.get("set-cookie"),
        /Secure; HttpOnly; SameSite=Lax/,
      );
      cookie = r.headers.get("set-cookie").split(";")[0];
    }
    return r.headers.get("content-type")?.includes("json") ? r.json() : r;
  }
  const guest = await call("state");
  assert.equal(guest.lessons.length, 1000);
  assert.equal(guest.lessons.filter((l) => l.body).length, 40);
  const start = await call("google/start", {});
  const q = new URL(start.url).searchParams;
  assert.equal(q.get("redirect_uri"), origin + "/api/google/callback");
  assert.equal(q.get("code_challenge_method"), "S256");
  assert.ok(!start.url.includes(env.GOOGLE_CLIENT_SECRET));
  assert.equal(
    (
      await call("google/callback?state=invalid&code=no", null, 302)
    ).headers.get("location"),
    "/#google-error",
  );
  const account = { name: "workerstudent", password: "test-example-123" };
  await call("register", account, 403, "https://foreign.example");
  await call("register", account);
  const l = guest.lessons[0];
  await call("attempt", {
    id: l.id,
    answer: l.correct,
    steps: l.steps,
    errors: 0,
  });
  assert.equal((await call("graduation")).remaining, 747);
  await call("admin/lesson", {}, 403);
  await call("level", { level: 2 });
  const before = cookie;
  await call("logout", {});
  cookie = before;
  assert.equal((await call("state")).user, null);
  await call("login", account);
  const next = await call("state");
  assert.equal(next.progress.length, 1);
  assert.equal(next.user.level, 2);
});

test("Resend uses the configured sender once and refuses to forward credentials on redirect", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls.push({ url, opts });
    return Response.json({ id: "example" });
  });
  const from = "Rainy AI Academy <business@rainy.studio>";
  const send = welcomeService(
    db,
    { MAIL_FROM: from, RESEND_API_KEY: "dummy" },
    origin,
  );
  await send(15, "learner@example.org", "Бат");
  await send(15, "learner@example.org", "Бат");
  assert.equal(calls.length, 1);
  const [{ url, opts }] = calls;
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal(opts.redirect, "error");
  assert.equal(opts.headers.Authorization, "Bearer dummy");
  assert.match(
    opts.headers["Idempotency-Key"],
    /^academy-welcome-[a-f0-9]{64}$/,
  );
  const message = JSON.parse(opts.body);
  assert.equal(message.from, from);
  assert.equal(message.to, "learner@example.org");
  assert.ok(message.html.includes("Тавтай морил Бат!"));
  assert.ok(!opts.body.includes("dummy"));
  assert.equal(
    db.prepare("SELECT status FROM welcome_mail").get().status,
    "accepted",
  );
});
