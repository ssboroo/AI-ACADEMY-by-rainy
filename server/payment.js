import { randomBytes } from "node:crypto";
import { plans } from "./content.js";

export function merchant(env) {
  const {
    QPAY_USER: user,
    QPAY_PASSWORD: password,
    QPAY_CODE: code,
    QPAY_MODE: mode,
    PUBLIC_ORIGIN: origin,
  } = env;
  if (!mode || mode === "off") return null;
  if (
    !user ||
    !password ||
    !code ||
    !["sandbox", "live"].includes(mode) ||
    !origin?.startsWith("https://")
  )
    throw Error("Incomplete QPay configuration");
  const base =
    mode === "live"
      ? "https://merchant.qpay.mn/v2/"
      : "https://merchant-sandbox.qpay.mn/v2/";
  let token,
    expires = 0,
    waiting;
  async function post(path, authorization, body) {
    const r = await fetch(base + path, {
      method: "POST",
      headers: { authorization, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
      redirect: "error",
    });
    if (r.status === 401) expires = 0;
    if (!r.ok) throw Error("Merchant " + r.status);
    return r.json();
  }
  async function authorize() {
    const result = await post(
      "auth/token",
      "Basic " + Buffer.from(user + ":" + password).toString("base64"),
    );
    if (!result.access_token) throw Error("Missing merchant token");
    const n = Number(result.expires_in);
    expires = (n > 1e9 ? n * 1000 : Date.now() + n * 1000) - 60000;
    token = result.access_token;
  }
  async function call(path, body) {
    if (!(expires > Date.now()))
      await (waiting ??= authorize().finally(() => (waiting = null)));
    return post(path, "Bearer " + token, body);
  }
  return {
    mode,
    authenticate: authorize,
    create: (id, uid, amount) =>
      call("invoice", {
        invoice_code: code,
        sender_invoice_no: id,
        invoice_receiver_code: String(uid),
        invoice_description: "Rainy Academy " + id,
        amount,
        callback_url: origin + "/api/qpay/" + id,
      }),
    check: (object_id) =>
      call("payment/check", {
        object_type: "INVOICE",
        object_id,
        offset: { page_number: 1, page_limit: 100 },
      }),
  };
}
export function payments(app, db, provider, auth, limited) {
  const row = (id) => db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  async function settle(order) {
    if (order.payment) return true;
    if (!provider || order.mode !== provider.mode || !order.invoice)
      return false;
    const result = await provider.check(order.invoice);
    const payment = result.rows?.find(
      (p) =>
        p.payment_id &&
        p.payment_status === "PAID" &&
        Number(p.payment_amount) === order.amount &&
        p.payment_currency === "MNT" &&
        (!p.object_id || p.object_id === order.invoice),
    );
    if (!payment) return false;
    db.exec("BEGIN IMMEDIATE");
    try {
      const now = Date.now();
      const paid = db
        .prepare(
          "UPDATE orders SET payment=?, paid=?, detail=NULL WHERE id=? AND payment IS NULL",
        )
        .run(String(payment.payment_id), now, order.id);
      if (paid.changes)
        db.prepare("UPDATE users SET until=max(?,until)+? WHERE id=?").run(
          now,
          order.days * 86400000,
          order.uid,
        );
      db.exec("COMMIT");
      return true;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  app.post("/api/orders", auth, limited, async (req, res) => {
    const { plan } = req.body;
    if (!provider) return res.sendStatus(503);
    if (!Number.isInteger(plan) || !plans[plan]) return res.sendStatus(400);
    const uid = req.user.id,
      now = Date.now();
    const [, days, first, regular] = plans[plan];
    const amount = db
      .prepare(
        "SELECT 1 FROM orders WHERE uid=? AND paid IS NOT NULL AND mode IN ('wire','live') LIMIT 1",
      )
      .get(uid)
      ? regular
      : first;
    if (req.body.amount !== amount || req.body.days !== days)
      return res.sendStatus(409);
    const previous = db
      .prepare(
        "SELECT * FROM orders WHERE uid=? AND amount=? AND mode=? AND payment IS NULL AND created>? ORDER BY created DESC LIMIT 1",
      )
      .get(uid, amount, provider.mode, now - 600000);
    if (previous?.detail) return res.json(JSON.parse(previous.detail));
    if (previous && now - previous.created < 20000) return res.sendStatus(409);
    const id = randomBytes(12).toString("hex");
    db.prepare(
      "INSERT INTO orders(id,uid,amount,days,mode,created) VALUES(?,?,?,?,?,?)",
    ).run(id, uid, amount, days, provider.mode, now);
    const info = await provider.create(id, uid, amount);
    if (!info.invoice_id) throw Error("Missing invoice");
    const detail = {
      id,
      amount,
      days,
      qr: info.qr_image,
      links: (info.urls || [])
        .filter((x) => /^(https|[a-z0-9-]{2,32}bank|qpay):\/\//i.test(x.link))
        .map(({ name, link }) => ({ name, link })),
    };
    db.prepare("UPDATE orders SET invoice=?,detail=? WHERE id=?").run(
      info.invoice_id,
      JSON.stringify(detail),
      id,
    );
    res.json(detail);
  });
  app.post("/api/orders/:id/check", auth, limited, async (req, res) => {
    const order = row(req.params.id);
    if (!order || order.uid !== req.user.id) return res.sendStatus(404);
    res.json({ paid: await settle(order) });
  });
  const callback = async (req, res) => {
    const order = row(req.params.id);
    if (!order) return res.sendStatus(404);
    res.sendStatus((await settle(order)) ? 200 : 503);
  };
  app.post("/api/qpay/:id", callback);
  app.get("/api/qpay/:id", callback);
}
