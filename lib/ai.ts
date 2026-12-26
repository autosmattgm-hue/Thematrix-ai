import type { Msg } from "./modes";
export async function streamChat(body: { messages: Msg[]; mode: string; voice?: boolean }, onText: (all: string) => void, signal: AbortSignal) {
  const res = await fetch("/api/ai/chat", { method: "POST", body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "Request failed.");
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let all = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onText((all += value));
  }
  if (!all) throw new Error("The model returned no text.");
  return all;
}
