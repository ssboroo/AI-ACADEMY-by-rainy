import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { payments } from "../dist/_worker.js";
import { plans } from "../server/content.js";
test("One New Year purchase per paying account, 30 days, no stale quotes", async () => {
  assert.deepEqual(plans, [["1 сар", 30, 39000, 69000]]);
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE orders(id TEXT PRIMARY KEY,uid INTEGER,amount INTEGER,days INTEGER,mode TEXT,created INTEGER,paid INTEGER,invoice TEXT,detail TEXT,payment TEXT)",
  );
  let post;
  payments({
    app: {
      post: (url, ...args) => {
        if (url === "/api/orders") post = args.at(-1);
      },
    },
    get: (s, ...a) => db.prepare(s).get(...a),
    run: (s, ...a) => db.prepare(s).run(...a),
    provider: { mode: "wire", create: async (id) => ({ invoice_id: id }) },
  });
  async function order(amount, plan = 0, uid = 1) {
    let out;
    await post(
      { body: { amount, plan, days: 30 }, user: { id: uid } },
      { sendStatus: (n) => (out = n), json: (r) => (out = r) },
    );
    return out;
  }
  assert.equal(await order(69000), 409);
  assert.equal(await order(19900, 1), 400);
  const [a, b] = await Promise.all([order(39000), order(39000)]);
  assert.equal(a.amount, 39000);
  assert.equal(b, 409);
  assert.equal((await order(39000)).id, a.id);
  db.exec("UPDATE orders SET paid=1,payment='paid',detail=NULL");
  assert.equal(await order(39000), 409);
  assert.equal((await order(69000)).amount, 69000);
  assert.equal((await order(39000, 0, 2)).amount, 39000);
  db.close();
});
