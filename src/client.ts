import type { View } from "./model";
export async function call(body: object) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-g2p": "1" },
    body: JSON.stringify({ ...body, request: crypto.randomUUID() }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result as View & { notice?: string; checkout?: string };
}
export type Send = (
  action: string,
  id?: string,
  data?: unknown,
) => Promise<void>;
