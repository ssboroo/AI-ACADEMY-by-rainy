import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { deliver } from "../dist/_worker.js";
test("Google login binds browser, denies replay and persists the verified user", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const origin = "https://ai.rainy.studio";
  const env = {
    PUBLIC_ORIGIN: origin,
    GOOGLE_CLIENT_ID: "fixture",
    GOOGLE_CLIENT_SECRET: "fixture",
    DB: {
      prepare(sql) {
        const stmt = () => db.prepare(sql);
        let args = [];
        return {
          bind(...a) {
            args = a;
            return this;
          },
          run: () => ({ meta: stmt().run(...args) }),
          first: () => stmt().get(...args),
          all: () => ({ results: stmt().all(...args) }),
        };
      },
      batch: (stmts) => stmts.map((x) => x.run()),
    },
  };
  function send(path, cookie = "", method = "GET") {
    return worker.fetch(
      new Request(origin + path, {
        method,
        headers: { origin, cookie, "content-type": "application/json" },
        body: method === "POST" ? "{}" : undefined,
      }),
      env,
    );
  }
  const start = await send("/api/google/start", "", "POST");
  assert.equal(start.status, 200);
  const cookie = start.headers.get("set-cookie").split(";")[0];
  const url = new URL((await start.json()).url);
  assert.equal(
    url.searchParams.get("redirect_uri"),
    origin + "/api/google/callback",
  );
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  const callback =
    "/api/google/callback?code=fake&state=" + url.searchParams.get("state");
  assert.equal(
    (await send(callback)).headers.get("location"),
    "/#google-error",
  );
  t.mock.method(globalThis, "fetch", async (endpoint) =>
    Response.json(
      endpoint.endsWith("/token")
        ? { access_token: "fixture" }
        : { sub: "1234", email_verified: true, email: "fixture@gmail.com" },
    ),
  );
  const result = await send(callback, cookie);
  assert.equal(result.headers.get("location"), "/#account");
  const session = result.headers
    .getSetCookie()
    .find((c) => c.startsWith("__Host-rainy="))
    .split(";")[0];
  assert.equal(
    (await (await send("/api/state", session)).json()).user.verified,
    1,
  );
  assert.equal(
    (await send(callback, cookie)).headers.get("location"),
    "/#google-error",
  );
});
test("Certifier accepts only matching issued credentials", async () => {
  for (const groupId of ["ok", "other"]) {
    const send = deliver(
      "fixture",
      "ok",
      { name: "Fixture", email: "test@example.invalid" },
      async () =>
        Response.json({ id: "1", groupId, status: "issued" }, { status: 201 }),
    );
    if (groupId === "ok") assert.equal(await send, "1");
    else await assert.rejects(send);
  }
});
