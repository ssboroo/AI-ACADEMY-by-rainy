import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { deliver } from "../dist/_worker.js";
test("Mongolian catalog, protected reading, quizzes and historical certificates", async (t) => {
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
  const call = (path, body, cookie = "") =>
    worker.fetch(
      new Request(origin + "/api/" + path, {
        headers: { origin, cookie, "content-type": "application/json" },
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
      }),
      env,
    );
  const initial = await (await call("state")).json();
  assert.equal(initial.courses.length, 15);
  assert.equal(initial.lessons.length, 30);
  assert.ok(
    initial.lessons.every(
      (l) => l.id.startsWith("mn1-") && l.source && !!l.body === l.free,
    ),
  );
  const key = Buffer.from(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode("demo")),
  ).toString("hex");
  db.exec(
    "INSERT INTO users(id,name) VALUES(1,'test');INSERT INTO certificates VALUES('prev',1,0,1234);INSERT INTO edits VALUES('old','{}',1);INSERT INTO progress VALUES(1,'0-0',1,1,1,1)",
  );
  db.prepare("INSERT INTO sessions VALUES(?,1,?)").run(
    key,
    Date.now() + 200000,
  );
  assert.equal(
    (await (await call("certificate/prev")).json()).title,
    "Компьютерийн суурь",
  );
  const cookie = "__Host-rainy=demo",
    attempt = (b) => call("attempt", b, cookie);
  assert.equal((await attempt({ id: "0-0", read: true })).status, 403);
  assert.equal(
    (await attempt({ id: initial.lessons.at(-1).id, read: true })).status,
    403,
  );
  const quiz = initial.lessons.find((l) => l.quiz);
  assert.equal((await attempt({ id: quiz.id, answer: -1 })).status, 422);
  db.exec("UPDATE users SET admin=1 WHERE id=1");
  const { lessons } = await (await call("state", null, cookie)).json();
  assert.equal(lessons.length, 30);
  for (const l of lessons) {
    assert.doesNotMatch(l.body, /<a |<iframe|https?:|<script/i);
    assert.equal(
      (await attempt({ id: l.id, read: true, answer: l.quiz?.answer })).status,
      200,
    );
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM progress").get().n, 31);
  assert.equal(db.prepare("SELECT count(*) AS n FROM certificates").get().n, 1);
});
