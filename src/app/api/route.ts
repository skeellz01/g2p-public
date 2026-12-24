import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { input, Invalid, ensure } from "../../engine";
import { chat, market } from "../../store";
const counts = new Map<string, number>();
let minute = 0;
export async function POST(req: Request) {
  const respond = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    req.headers.get("x-g2p") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return respond("Invalid origin", 403);
  if (Number(req.headers.get("content-length")) > 180000)
    return respond("Too large", 413);
  const window = Math.floor(Date.now() / 60000);
  if (window !== minute) {
    counts.clear();
    minute = window;
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",").at(-1) || "local";
  counts.set(ip, (counts.get(ip) || 0) + 1);
  if (counts.get(ip)! > 100) return respond("Please wait a minute.", 429);
  try {
    const rawBody = await req.text();
    if (rawBody.length > 180000) return respond("Too large", 413);
    const body = JSON.parse(rawBody);
    const jar = await cookies();
    const backend = process.env.AMPLIFY_BACKEND_URL!;
    const opts = {
      httpOnly: true,
      secure: backend.startsWith("https:"),
      sameSite: "lax" as const,
      maxAge: 86400,
      path: "/",
    };
    const token = jar.get("g2p-auth")?.value;
    async function auth(path: string, payload?: unknown) {
      return fetch(backend + "/auth/" + path, {
        method: payload ? "POST" : "GET",
        headers: {
          apikey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
          Origin: new URL(backend).origin,
          "Content-Type": "application/json",
          ...(token ? { cookie: token } : {}),
        },
        body: payload ? JSON.stringify(payload) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    }
    if (body.action === "Logout") {
      if (token) await auth("sign-out", {});
      jar.delete("g2p-auth");
      jar.delete("g2p-demo");
      return Response.json({ ok: true });
    }
    if (["Register", "Login", "Forgot", "Reset"].includes(body.action)) {
      const { email, password, name, reset } = body;
      const register = body.action === "Register",
        forgot = body.action === "Forgot",
        change = body.action === "Reset";
      if (!change) z.email().max(180).parse(email);
      if (!forgot) z.string().min(10).max(128).parse(password);
      if (register) z.string().trim().min(2).max(55).parse(name);
      const origin = req.headers.get("origin");
      const r = await (forgot
        ? auth("request-password-reset", { email, redirectTo: origin })
        : change
          ? auth("reset-password", {
              token: z.string().max(500).parse(reset),
              newPassword: password,
            })
          : auth(
              register ? "sign-up/email" : "sign-in/email",
              register ? { email, password, name } : { email, password },
            ));
      if (!r.ok)
        return respond(
          "Check your details and verify your email, or try again later.",
        );
      if (register || forgot || change)
        return Response.json({
          notice: change
            ? "Password updated. Sign in."
            : "Check your inbox for a link.",
        });
      const pair = r.headers
        .getSetCookie()
        .map((x) => x.split(";")[0])
        .find((x) => /amplifygen3\.session_token=.+/.test(x));
      ensure(pair, "Sign in failed.");
      jar.set("g2p-auth", pair, opts);
      return Response.json({ ok: true });
    }
    const { as, demoOnly, ...raw } = body;
    const c = input.parse(raw);
    const conversation = ["Post", "Thread"].includes(c.action);
    if (token && demoOnly !== true) {
      const r = await auth("get-session");
      if (!r.ok) return respond("Sign in again.", 401);
      const u = (await r.json())?.user;
      if (!u?.emailVerified) {
        jar.delete("g2p-auth");
        return respond("Session ended. Sign in again.", 401);
      }
      if (conversation) return Response.json(await chat("members", u.id, c));
      return Response.json(
        await market("members", u.id, u.name, c, { email: u.email }),
      );
    }
    let secret = jar.get("g2p-demo")?.value;
    if (!secret) {
      secret = randomUUID();
      jar.set("g2p-demo", secret, opts);
    }
    const space = createHash("sha256").update(secret).digest("hex");
    const actor = as && /^pro[0-9]$/.test(as) ? String(as) : "buyer";
    if (conversation) return Response.json(await chat(space, actor, c));
    return Response.json({
      ...(await market(space, actor, "", c)),
      returnToMember: !!token,
    });
  } catch (e) {
    if (e instanceof Invalid) return respond(e.message, 409);
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return respond("Check the form fields and try again.");
    console.error(
      "Marketplace request failed",
      e instanceof Error ? e.name : "unknown",
    );
    return respond("Could not connect. Please refresh and try again.", 503);
  }
}
