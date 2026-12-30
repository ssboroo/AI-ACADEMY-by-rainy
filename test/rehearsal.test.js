import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { lessons } from "../server/content.js";
import { academy } from "../server/index.js";
import { fieldwork } from "../server/tools.js";
import { practiceCase, inspectDraft, pairFor } from "../server/rehearsal.js";

test("all 1000 local practices work without a network or inference provider", (t) => {
  t.mock.method(globalThis, "fetch", () =>
    assert.fail("unexpected network request"),
  );
  let curated = 0;
  for (const l of lessons) {
    const g = fieldwork(l),
      s = practiceCase(l, g);
    if (l.focus || l.series || l.mission) {
      assert.ok(l.guide.scenario, l.id);
      curated++;
    } else {
      assert.ok(s.gap.includes("______"), l.id);
      assert.equal(
        s.gap.replace(" ______ ", s.right),
        (l.guide ? g.prompt : l.task).normalize("NFKC"),
        l.id,
      );
    }
    assert.ok(
      s.task && s.why && s.right && s.wrong && s.right !== s.wrong,
      l.id,
    );
    assert.deepEqual(new Set(pairFor(l.id, s)), new Set([s.right, s.wrong]));
    assert.equal(new Set(s.keys).size, 3, l.id);
    assert.equal(inspectDraft(g.prompt.toUpperCase(), s).count, 3, l.id);
    assert.equal(inspectDraft("", s).count, 0, l.id);
    assert.equal(inspectDraft("…", s).count, 0, l.id);
  }
  assert.equal(curated, 276);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});
test("local checks recognize terms, punctuation and exact numbers, without a semantic grade", () => {
  const s = { keys: ["өргөө", "11", "index.html"] };
  assert.equal(inspectDraft("ӨРГӨӨ, 11 · index.html", s).count, 3);
  assert.equal(inspectDraft("Өргөөний 111 index.css", s).count, 0);
  assert.equal(inspectDraft("Өргөө 11 11 11", s).count, 2);
});
test("learning server starts with no credentials, restricts connections and protects paid exercises", async (t) => {
  const request = globalThis.fetch;
  t.mock.method(globalThis, "fetch", () =>
    assert.fail("unexpected provider call"),
  );
  const { app, db } = academy({ DB_PATH: ":memory:" });
  const srv = app.listen(0, "127.0.0.1");
  t.after(() => {
    srv.close();
    db.close();
  });
  await once(srv, "listening");
  const origin = "http://127.0.0.1:" + srv.address().port;
  const state = await request(origin + "/api/state");
  assert.match(
    state.headers.get("content-security-policy"),
    /connect-src 'self'(?:;|$)/,
  );
  const guest = await state.json();
  assert.equal(guest.google, false);
  assert.equal(guest.mode, "off");
  assert.equal(guest.pro, false);
  assert.equal(guest.lessons.filter((l) => l.guide?.scenario).length, 28);
  assert.equal(guest.lessons.filter((l) => l.free).length, 40);
  assert.equal(
    guest.lessons.some((l) => !l.free && l.guide),
    false,
  );
  const login = await request(origin + "/api/register", {
    method: "POST",
    headers: {
      origin: "http://localhost:3000",
      "content-type": "application/json",
    },
    body: JSON.stringify({ name: "Дадлага", password: "test-pass-example" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  db.exec("UPDATE users SET until=9999999999999");
  const all = await (
    await request(origin + "/api/state", { headers: { cookie } })
  ).json();
  assert.ok(all.pro);
  assert.equal(all.lessons.filter((l) => l.guide?.scenario).length, 276);
  assert.equal(all.lessons.filter((l) => l.body).length, 1000);
  assert.equal(globalThis.fetch.mock.calls.length, 0);
});
