import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { merchant, wireEvent } from "./worker.js";
test("Wire hosted checkout and settlement verification", async () => {
  const intent = {
    object: "payment_intent",
    id: "pi_test",
    amount: 15000,
    currency: "MNT",
    livemode: true,
    metadata: { order_id: "abc" },
    status: "succeeded",
  };
  const order = { id: "abc", invoice: intent.id, amount: 15000 };
  const mock = async (url, opts) => {
    if (opts.method === "POST") assert.ok(opts.headers["Idempotency-Key"]);
    return Response.json(
      url.endsWith("sessions")
        ? { payment_intent: intent.id, url: "https://pay.wire.mn/c/cs_test" }
        : intent,
    );
  };
  const service = merchant(
    {
      WIRE_MODE: "live",
      WIRE_API_KEY: "sk_live_fixture",
      PUBLIC_ORIGIN: "https://example.invalid",
    },
    mock,
  );
  assert.equal(
    (await service.create(order.id, 1, 15000)).invoice_id,
    intent.id,
  );
  assert.equal(await service.check(order), true);
  for (const [k, v] of Object.entries({
    currency: "USD",
    amount: 2,
    status: "failed",
    livemode: false,
    metadata: {},
    id: "pi_other",
  })) {
    const before = intent[k];
    intent[k] = v;
    assert.equal(await service.check(order), false);
    intent[k] = before;
  }
});
test("signed Wire event, modified body and stale timestamp", async () => {
  const raw = '{"type":"payment_intent.succeeded"}';
  async function check(body, age) {
    const t = Math.floor(Date.now() / 1000) - age;
    const sig = createHmac("sha256", "fixture")
      .update(t + "." + raw)
      .digest("hex");
    return wireEvent(
      new Request("https://example.invalid", {
        method: "POST",
        body,
        headers: { "WirePayment-Signature": "t=" + t + ",v1=" + sig },
      }),
      "fixture",
    );
  }
  assert.deepEqual(await check(raw, 0), JSON.parse(raw));
  assert.equal(await check(raw + " ", 0), null);
  assert.equal(await check(raw, 3600), null);
});
