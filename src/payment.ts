import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
export type Intent = { reference: string; amount: number; currency: "NGN" };
export function intent(g: { id: string; cap: number; travel: number }): Intent {
  return {
    reference: "g2p-" + g.id,
    amount: g.cap + g.travel,
    currency: "NGN",
  };
}
export function matches(order: Intent, receipt: unknown) {
  return z
    .object({
      status: z.literal("success"),
      domain: z.literal("test"),
      reference: z.literal(order.reference),
      amount: z.literal(order.amount),
      currency: z.literal("NGN"),
    })
    .safeParse(receipt).success;
}
export function signatureValid(
  raw: string,
  header: string,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  if (!secret.startsWith("whsec_")) return false;
  const fields = header.split(",").map((s) => s.trim());
  const t = fields.find((s) => /^t=\d+$/.test(s))?.slice(2);
  if (!t || Math.abs(now - Number(t)) > 300) return false;
  const expected = createHmac("sha512", secret)
    .update(t + "." + raw)
    .digest();
  return fields.some(
    (s) =>
      /^v1=whk_[a-zA-Z0-9_-]+:[a-f0-9]{128}$/.test(s) &&
      timingSafeEqual(expected, Buffer.from(s.split(":")[1], "hex")),
  );
}
export const sandboxEnabled = () =>
  process.env.PAYSTACK_TEST_KEY?.startsWith("sk_test_") &&
  process.env.PAYSTACK_WEBHOOK_SECRET?.startsWith("whsec_");
async function gateway(path: string, body?: object) {
  if (!sandboxEnabled()) throw Error("Sandbox disabled");
  const r = await fetch("https://api.paystack.co/transaction/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + process.env.PAYSTACK_TEST_KEY,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw Error("Processor unavailable");
  const result = await r.json();
  if (result.status !== true) throw Error("Processor declined");
  return result.data;
}
export async function initialize(order: Intent, email: string) {
  const result = await gateway("initialize", { ...order, email });
  const url = new URL(result.authorization_url);
  if (
    url.origin !== "https://checkout.paystack.com" ||
    result.reference !== order.reference
  )
    throw Error("Invalid checkout");
  return url.href;
}
export const verify = (reference: string) =>
  gateway("verify/" + encodeURIComponent(reference));
