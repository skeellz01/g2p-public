import { z } from "zod";
import { market } from "../../../store";
import { signatureValid, verify, sandboxEnabled } from "../../../payment";
export async function POST(req: Request) {
  if (!sandboxEnabled()) return new Response(null, { status: 404 });
  if (
    !Number(req.headers.get("content-length")) ||
    Number(req.headers.get("content-length")) > 65536
  )
    return new Response(null, { status: 413 });
  const raw = await req.text();
  if (
    !signatureValid(
      raw,
      req.headers.get("paystack-signature") || "",
      process.env.PAYSTACK_WEBHOOK_SECRET!,
    )
  )
    return new Response(null, { status: 401 });
  try {
    const event = JSON.parse(raw);
    if (event.event !== "charge.success")
      return Response.json({ ignored: true });
    const reference = event.data.reference;
    const id = z.uuid().parse(reference.slice(4));
    if (reference !== "g2p-" + id) throw Error();
    const receipt = await verify(reference);
    await market(
      "members",
      "",
      "",
      { action: "Fund", id, request: id },
      { receipt },
    );
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 409 });
  }
}
