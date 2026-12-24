import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { intent, matches, signatureValid } from "../src/payment";
test("reject stale, missing or altered webhook signatures", () => {
  const body = '{"event":"charge.success"}',
    secret = "whsec_" + crypto.randomUUID();
  const h =
    "t=500,v1=whk_example:" +
    createHmac("sha512", secret)
      .update("500." + body)
      .digest("hex");
  assert.ok(signatureValid(body, h, secret, 500));
  assert.ok(!signatureValid(body + " ", h, secret, 500));
  assert.ok(!signatureValid(body, h, secret, 801));
  assert.ok(!signatureValid(body, "", secret, 500));
});
test("verify amount, currency, test mode and order before credit", () => {
  const o = intent({ id: crypto.randomUUID(), cap: 20000, travel: 1000 }),
    r = { ...o, domain: "test", status: "success" };
  assert.ok(matches(o, r));
  for (const bad of [
    { amount: 5 },
    { domain: "live" },
    { currency: "USD" },
    { reference: "other" },
    { status: "pending" },
  ])
    assert.ok(!matches(o, { ...r, ...bad }));
});
