import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { academy } from "../server/index.js";
import { googleClient } from "../server/google.js";

test("Google authorization URL requests PKCE, state, nonce and the configured callback", async () => {
  const provider = googleClient({
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "sample",
    PUBLIC_ORIGIN: "https://example.com",
  });
  const { url, codeVerifier } = await provider.start(
    "test-state",
    "test-nonce",
  );
  const q = new URL(url).searchParams;
  assert.equal(q.get("state"), "test-state");
  assert.equal(q.get("nonce"), "test-nonce");
  assert.equal(
    q.get("redirect_uri"),
    "https://example.com/api/google/callback",
  );
  assert.equal(q.get("code_challenge_method"), "S256");
  assert.ok(q.get("code_challenge") && !url.includes(codeVerifier));
});
test("Google callback requires the initiating browser, unused state and verified identity", async (t) => {
  let state, nonce;
  const provider = {
    async start(s, n) {
      state = s;
      nonce = n;
      return { url: "https://example.com", codeVerifier: "sample-verifier" };
    },
    async verify(code, v) {
      assert.equal(v, "sample-verifier");
      return {
        email: "learner@gmail.com",
        sub: "1234",
        given_name: "Бороо",
        email_verified: code !== "unverified",
        nonce: code === "bad" ? "other" : nonce,
      };
    },
  };
  const { app, db } = academy({ DB_PATH: ":memory:" }, null, provider);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  const root = "http://127.0.0.1:" + server.address().port + "/api/";
  const headers = {
    origin: "http://localhost:3000",
    "content-type": "application/json",
  };
  const begin = async (returnTo) => {
    const res = await fetch(root + "google/start", {
      method: "POST",
      body: JSON.stringify({ returnTo }),
      headers,
    });
    return res.headers.get("set-cookie").split(";")[0];
  };
  const end = (cookie, code = "valid") =>
    fetch(root + "google/callback?state=" + state + "&code=" + code, {
      headers: { cookie },
      redirect: "manual",
    });
  db.prepare("INSERT INTO users(name,admin) VALUES(?,1)").run(
    "learner@gmail.com",
  );
  for (const code of ["bad", "unverified"]) {
    const res = await end(await begin(), code);
    assert.equal(res.headers.get("location"), "/#google-error");
  }
  const cookie = await begin();
  assert.equal((await end("")).headers.get("location"), "/#google-error");
  const res = await end(cookie);
  assert.equal(res.headers.get("location"), "/#account");
  const token = res.headers
    .getSetCookie()
    .find((c) => c.startsWith("rainy="))
    .split(";")[0];
  const { user } = await (
    await fetch(root + "state", { headers: { cookie: token } })
  ).json();
  assert.equal(user.name, "Бороо");
  assert.equal(user.admin, 0);
  assert.equal(user.verified, 1);
  assert.equal((await end(cookie)).headers.get("location"), "/#google-error");
  assert.equal(
    (await end(await begin("plans"))).headers.get("location"),
    "/#plans",
  );
  assert.equal(
    (await end(await begin("https://example.org"))).headers.get("location"),
    "/#account",
  );
  assert.equal(db.prepare("SELECT count(*) n FROM users").get().n, 2);
});
