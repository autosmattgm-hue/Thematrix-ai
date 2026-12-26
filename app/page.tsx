"use client";
import { useEffect, useRef, useState } from "react";
import Md from "@/components/md";
import { getRecognizer, speak } from "@/lib/voice";
import { ArrowUp, Copy, Mic, Pencil, Plus, RotateCcw, Square, Trash2 } from "lucide-react";
import { streamChat } from "@/lib/ai";
import { MODES, Msg } from "@/lib/modes";

type Chat = { id: string; title: string; messages: Msg[] };
const IDEAS = ["Find a SaaS idea nobody is executing well", "Help me build a full-stack app", "Create a marketing strategy", "Explain a hard programming concept"];

export default function ChatPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [id, setId] = useState("");
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("Auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [editing, setEditing] = useState(-1);
  const [panel, setPanel] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const messages = chats.find((c) => c.id === id)?.messages ?? [];

  useEffect(() => {
    try { setChats(JSON.parse(localStorage.getItem("chats") ?? "[]")); } catch {}
    try {
      const d = localStorage.getItem("draft");
      if (d) { setInput(d); setMode("Developer"); localStorage.removeItem("draft"); }
    } catch {}
    setLoaded(true);
    return () => abort.current?.abort();
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem("chats", JSON.stringify(chats)); } catch {} }, [chats, loaded]);

  async function run(history: Msg[]) {
    const chatId = id || crypto.randomUUID();
    const put = (m: Msg[]) => setChats((all) => {
      const next = { id: chatId, title: all.find((c) => c.id === chatId)?.title ?? m[0].content.slice(0, 40), messages: m };
      return all.some((c) => c.id === chatId) ? all.map((c) => (c.id === chatId ? next : c)) : [next, ...all];
    });
    setId(chatId); setBusy(true); setError(""); put(history);
    abort.current = new AbortController();
    try {
      await streamChat({ messages: history, mode }, (t) => put([...history, { role: "assistant", content: t }]), abort.current.signal);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    }
    setBusy(false);
  }
  function send(text = input) {
    if (!text.trim() || busy) return;
    const content = text.trim() + (file ? `\n\nAttached file ${file.name}:\n\`\`\`\n${file.text}\n\`\`\`` : "");
    if (content.length >= 20000) return setError("Message and file are too long. Shorten them.");
    setInput(""); setFile(null); setEditing(-1);
    run([...(editing >= 0 ? messages.slice(0, editing) : messages), { role: "user", content }]);
  }
  async function attach(f?: File) {
    if (!f) return;
    if (f.size > 15000) return setError("Attach a text file under 15 KB.");
    const text = await f.text();
    if (text.includes("\0")) return setError("Only text files work for now, not PDF, DOCX or images.");
    setError(""); setFile({ name: f.name, text });
  }
  function dictate() {
    const r = getRecognizer();
    if (!r) return setError("Voice input is not supported in this browser.");
    r.onresult = (e: { results: { transcript: string }[][] }) => setInput((v) => `${v} ${e.results[0][0].transcript}`.trim());
    r.onerror = (e: { error: string }) => setError(`Microphone: ${e.error}`);
    r.start();
  }
  function exportChat() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([messages.map((m) => `## ${m.role}\n\n${m.content}`).join("\n\n")], { type: "text/markdown" }));
    a.download = "matrix-chat.md"; a.click(); URL.revokeObjectURL(a.href);
  }
  const lastUser = messages.map((m) => m.role).lastIndexOf("user");

  return (
    <div className="flex h-full">
      <aside className={`${panel ? "flex" : "hidden"} w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r border-white/10 p-3 lg:flex`}>
        <button className="btn border border-emerald-400/30" disabled={busy} onClick={() => { setId(""); setError(""); }}><Plus size={16} />New chat</button>
        <input aria-label="Search chats" placeholder="Search chats" className="panel px-3 py-2 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} />
        {!chats.length && <p className="p-3 text-sm text-slate-500">No conversations yet.</p>}
        {chats.filter((c) => (c.title + c.messages.map((m) => m.content).join(" ")).toLowerCase().includes(query.toLowerCase())).map((c) => (
          <div key={c.id} className="flex">
            <button className={`btn min-w-0 flex-1 ${c.id === id ? "bg-white/10" : ""}`} disabled={busy} onClick={() => { setId(c.id); setEditing(-1); setPanel(false); }}><span className="truncate">{c.title}</span></button>
            <button className="btn" aria-label="Rename chat" disabled={busy} onClick={() => { const t = window.prompt("Rename chat", c.title)?.trim(); if (t) setChats(chats.map((x) => (x.id === c.id ? { ...x, title: t } : x))); }}><Pencil size={14} /></button>
            <button className="btn" aria-label="Delete chat" disabled={busy} onClick={() => { setChats(chats.filter((x) => x.id !== c.id)); if (c.id === id) setId(""); }}><Trash2 size={14} /></button>
          </div>
        ))}
      </aside>
      <section className="mx-auto flex h-full min-w-0 max-w-3xl flex-1 flex-col p-4">
        <div className="flex justify-end">
          <button className="btn mr-auto lg:hidden" onClick={() => setPanel(!panel)}>History</button>
          {messages.length > 0 && <button className="btn" onClick={exportChat}>Export chat</button>}
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto ${messages.length ? "space-y-5" : "flex flex-col items-center justify-center text-center"}`}>
          {!messages.length && <><div className="orb mb-6 size-28" /><h1 className="text-3xl font-semibold">Think beyond limits.<br />How can I help you today?</h1></>}
          {messages.map((m, i) => m.role === "user"
            ? <div key={i} className="panel ml-auto w-fit max-w-[85%] whitespace-pre-wrap px-4 py-2">{m.content}<button className="btn ml-auto" disabled={busy} onClick={() => { setInput(m.content); setEditing(i); }}><Pencil size={14} />Edit</button></div>
            : <div key={i}><Md text={m.content} />
                <button className="btn" onClick={() => navigator.clipboard.writeText(m.content).catch(() => setError("Copy failed."))}><Copy size={14} />Copy</button>
                <button className="btn" onClick={() => { speechSynthesis.cancel(); speak(m.content, "", () => {}); }}>Read aloud</button>
                <button className="btn" onClick={() => speechSynthesis.cancel()}>Stop reading</button></div>)}
          {busy && <p role="status" className="text-emerald-300">MATRIX is responding…</p>}
        </div>
        {error && <p role="alert" className="py-2 text-sm text-red-300">{error}</p>}
        {!busy && lastUser >= 0 && <button className="btn self-start" onClick={() => run(messages.slice(0, lastUser + 1))}><RotateCcw size={14} />Regenerate</button>}
        {editing >= 0 && <button className="btn self-start" onClick={() => { setEditing(-1); setInput(""); }}>Cancel edit (sending replaces later messages)</button>}
        {file && <button className="btn self-start" onClick={() => setFile(null)}>{file.name} (remove)</button>}
        <div className="panel p-3">
          <textarea aria-label="Message" rows={1} value={input} placeholder="Ask me anything…" className="field-sizing-content max-h-48 w-full resize-none bg-transparent outline-none"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          <div className="flex justify-between">
            <select aria-label="Mode" className="btn" value={mode} onChange={(e) => setMode(e.target.value)}>{Object.keys(MODES).map((m) => <option key={m} value={m}>MATRIX {m}</option>)}</select>
            <label className="btn ml-auto">Attach<input type="file" className="sr-only" accept=".txt,.csv,.md,.json,.js,.ts,.tsx,.py,.html,.css,.sql" onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <button className="btn" aria-label="Voice input" onClick={dictate}><Mic size={16} /></button>
            <button className="btn bg-emerald-500 text-black" aria-label={busy ? "Stop" : "Send"} onClick={() => (busy ? abort.current?.abort() : send())}>{busy ? <Square size={16} /> : <ArrowUp size={16} />}</button>
          </div>
        </div>
        {!messages.length && <div className="mt-3 flex flex-wrap justify-center gap-2">{IDEAS.map((p) => <button key={p} className="btn panel" onClick={() => send(p)}>{p}</button>)}</div>}
      </section>
    </div>
  );
}
