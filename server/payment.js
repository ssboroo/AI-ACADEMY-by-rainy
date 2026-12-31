import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { plans } from "./content.js";

const hour = 3600000;
const intentId = /^pi_[A-Za-z0-9_-]{1,128}$/;
const [, days, amount] = plans[0];
const matches = (intent, order) =>
  intent?.object === "payment_intent" &&
  intentId.test(intent.id) &&
  intent.livemode === true &&
  intent.currency === "MNT" &&
  intent.amount === order.amount &&
  intent.metadata?.order_id === order.id &&
  (!order.invoice || order.invoice === intent.id);

export function signedEvent(raw, header, secret, now = Date.now()) {
  if (!raw || !header || !secret) return null;
  const fields = header.split(",").map((part) => part.trim());
  const times = fields.filter((part) => /^t=\d{1,12}$/.test(part));
  if (times.length !== 1) return null;
  const t = times[0].slice(2);
  if (Math.abs(now / 1000 - Number(t)) >= 300) return null;
  const expected = createHmac("sha256", secret)
    .update(t + ".")
    .update(raw)
    .digest();
  if (
    !fields.some(
      (p) =>
        /^v1=[a-f\d]{64}$/i.test(p) &&
        timingSafeEqual(expected, Buffer.from(p.slice(3), "hex")),
    )
  )
    return null;
  try {
    const event = JSON.parse(Buffer.from(raw).toString("utf8"));
    if (
      event?.object === "event" &&
      /^evt_[\w-]+$/.test(event.id) &&
      typeof event.type === "string"
    )
      return event;
  } catch {}
  return null;
}

export function merchant(env, request = fetch) {
  const {
    WIRE_API_KEY: key,
    WIRE_WEBHOOK_SECRET: secret,
    PUBLIC_ORIGIN: origin,
  } = env;
  if (
    !key?.startsWith("sk_live_") ||
    (secret && !secret.startsWith("whsec_")) ||
    !origin?.startsWith("https://")
  )
    return null;
  const call = async (path, body, idempotency) => {
    const r = await request("https://api.wire.mn/v1/" + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        ...(body ? { "Idempotency-Key": idempotency } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw Error("Wire request failed");
    return r.json();
  };
  return {
    mode: "wire",
    event: (raw, header) => signedEvent(raw, header, secret),
    create: (order) =>
      call(
        "payment_intents",
        {
          amount: order.amount,
          currency: "MNT",
          description: "Rainy AI Academy · Pro · 1 сар",
          metadata: { order_id: order.id },
        },
        "rainy-" + order.id + "-create",
      ),
    checkout: (order) =>
      call(
        "checkout/sessions",
        {
          payment_intent: order.invoice,
          success_url: origin + "/#plans/return/" + order.id,
          cancel_url: origin + "/#plans/cancel/" + order.id,
        },
        "rainy-" + order.id + "-checkout",
      ),
    check: (id) => call("payment_intents/" + encodeURIComponent(id)),
  };
}

export function payments(app, db, provider, auth, limited) {
  const row = (id) => db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  const inflight = new Set();
  const persist = (order) => {
    // Both the webhook and the browser may confirm the same payment at once.
    const apply = () => {
      const now = Date.now();
      const r = db
        .prepare(
          "UPDATE orders SET payment=?, paid=?, detail=NULL WHERE id=? AND invoice=? AND payment IS NULL",
        )
        .run(order.invoice, now, order.id, order.invoice);
      if (r.changes)
        db.prepare("UPDATE users SET until=max(?,until)+? WHERE id=?").run(
          now,
          order.days * 24 * hour,
          order.uid,
        );
    };
    if (db.transactionSync) return db.transactionSync(apply);
    db.exec("BEGIN IMMEDIATE");
    try {
      apply();
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
  async function settle(order) {
    if (order.payment) return { paid: true };
    if (
      !provider ||
      order.mode !== provider.mode ||
      !intentId.test(order.invoice)
    )
      throw Error("Unknown order");
    const pi = await provider.check(order.invoice);
    if (!matches(pi, order)) throw Error("Wrong intent");
    if (pi.status === "succeeded") {
      persist(order);
      return { paid: true };
    }
    if (pi.status === "canceled") {
      db.prepare(
        "UPDATE orders SET detail=NULL WHERE id=? AND payment IS NULL",
      ).run(order.id);
      return { paid: false, canceled: true };
    }
    return { paid: false };
  }
  app.post("/api/orders", auth, limited, async (req, res) => {
    if (!provider) return res.sendStatus(503);
    // A stale browser must never pay a newly priced offer without seeing it.
    if (req.body.plan !== 0 || req.body.amount !== amount)
      return res.sendStatus(400);
    const uid = req.user.id,
      now = Date.now();
    if (inflight.has(uid)) return res.sendStatus(409);
    inflight.add(uid);
    try {
      let order = db
        .prepare(
          "SELECT * FROM orders WHERE uid=? AND mode=? AND amount=? AND days=? AND payment IS NULL AND created>? ORDER BY created DESC LIMIT 1",
        )
        .get(uid, provider.mode, amount, days, now - hour);
      if (order?.invoice) {
        const status = await settle(order);
        if (status.paid) return res.json(status);
        if (status.canceled) order = null;
        else if (order.detail) return res.json(JSON.parse(order.detail));
      }
      if (!order) {
        const id = randomBytes(12).toString("hex");
        db.prepare(
          "INSERT INTO orders(id,uid,amount,days,mode,created) VALUES(?,?,?,?,?,?)",
        ).run(id, uid, amount, days, provider.mode, now);
        order = row(id);
      }
      if (!order.invoice) {
        const pi = await provider.create(order);
        if (!matches(pi, order) || pi.status !== "requires_payment_method")
          throw Error("Missing intent");
        db.prepare("UPDATE orders SET invoice=? WHERE id=?").run(
          pi.id,
          order.id,
        );
        order.invoice = pi.id;
      }
      await provider.schedule?.();
      const info = await provider.checkout(order);
      if (
        info.object !== "checkout_session" ||
        info.payment_intent !== order.invoice ||
        info.status !== "open" ||
        !/^cs_[\w-]{1,128}$/.test(info.id) ||
        info.url !== "https://pay.wire.mn/c/" + info.id
      )
        throw Error("Invalid checkout");
      const detail = { id: order.id, amount, days, url: info.url };
      const change = db
        .prepare("UPDATE orders SET detail=? WHERE id=? AND payment IS NULL")
        .run(JSON.stringify(detail), order.id);
      return res.json(change.changes ? detail : { paid: true });
    } catch {
      return res.sendStatus(503);
    } finally {
      inflight.delete(uid);
    }
  });
  app.post("/api/orders/:id/check", auth, limited, async (req, res) => {
    const order = row(req.params.id);
    if (!order || order.uid !== req.user.id || order.mode !== "wire")
      return res.sendStatus(404);
    try {
      return res.json(await settle(order));
    } catch {
      return res.sendStatus(503);
    }
  });
  app.post("/api/wire/webhook", async (req, res) => {
    if (!provider) return res.sendStatus(503);
    const event = provider.event(req.rawBody, req.get("wirepayment-signature"));
    if (!event) return res.sendStatus(400);
    if (event.type !== "payment_intent.succeeded") return res.sendStatus(200);
    const data = event.data;
    if (
      data?.object !== "payment_intent" ||
      data.status !== "succeeded" ||
      !intentId.test(data.id)
    )
      return res.sendStatus(400);
    const order = db
      .prepare("SELECT * FROM orders WHERE invoice=? AND mode=?")
      .get(data.id, provider.mode);
    if (!order) return res.sendStatus(404);
    if (data.amount !== order.amount || data.currency !== "MNT")
      return res.sendStatus(400);
    try {
      return res.sendStatus((await settle(order)).paid ? 200 : 503);
    } catch {
      return res.sendStatus(503);
    }
  });

  // Reconcile pending Wire invoices when the buyer closes the bank app.
  db.exec(
    "CREATE TABLE IF NOT EXISTS wire_checks (id TEXT PRIMARY KEY, checked INTEGER)",
  );
  return async () => {
    if (!provider) return;
    const now = Date.now();
    const orders = db
      .prepare(
        "SELECT o.* FROM orders o LEFT JOIN wire_checks c ON o.id=c.id WHERE o.mode='wire' AND o.payment IS NULL AND o.invoice IS NOT NULL AND o.created>? AND coalesce(c.checked,0)<? ORDER BY coalesce(c.checked,0) LIMIT 8",
      )
      .all(now - 2 * hour, now - 15000);
    if (!orders.length) return;
    await provider.schedule?.();
    for (const order of orders) {
      let next = now;
      try {
        const status = await settle(order);
        if (status.canceled) next = now + 2 * hour;
      } catch {}
      db.prepare("INSERT OR REPLACE INTO wire_checks VALUES(?,?)").run(
        order.id,
        next,
      );
    }
    db.prepare("DELETE FROM wire_checks WHERE checked<?").run(now - 3 * hour);
  };
}
