import { MODES, Msg } from "@/lib/modes";
const fail = (error: string, status: number) => Response.json({ error }, { status });

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const { NVIDIA_API_KEY: key, NVIDIA_BASE_URL: base, NVIDIA_MODEL: model } = process.env;
  if (!key || !base || !model) return fail("NVIDIA is not configured. Add the three values to .env.local and restart.", 503);
  // Basic per-instance limit: 20 requests a minute. Use a shared store in production.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 60000);
  if (recent.length >= 20) return fail("Too many requests. Wait a minute.", 429);
  hits.set(ip, [...recent, Date.now()]);
  const body = await req.json().catch(() => null);
  const messages: Msg[] = body?.messages;
  const ok = Array.isArray(messages) && messages.length > 0 && messages.every(
    (m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.length < 20000);
  if (!ok) return fail("Invalid or oversized message.", 400);
  const system = `You are MATRIX AI. ${MODES[body.mode] ?? MODES.Auto}${body.voice ? " Reply briefly in plain spoken sentences." : ""}`;
  const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    signal: req.signal,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, stream: true, max_tokens: 2048, messages: [{ role: "system", content: system }, ...messages.slice(-20)] }),
  }).catch(() => null);
  if (!res?.ok || !res.body) return fail(`NVIDIA request failed (${res?.status ?? "network"}). Check key, model and URL.`, 502);
  let buffer = "";
  const text = res.body.pipeThrough(new TextDecoderStream()).pipeThrough(new TransformStream<string, string>({
    transform(chunk, out) {
      const lines = (buffer + chunk).split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
        try { const t = JSON.parse(line.slice(5)).choices?.[0]?.delta?.content; if (t) out.enqueue(t); } catch {}
      }
    },
  })).pipeThrough(new TextEncoderStream());
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
