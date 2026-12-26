"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Md from "@/components/md";
import { streamChat } from "@/lib/ai";

const CATS = ["Startup", "Website", "Mobile app", "SaaS", "AI business", "Automation", "Marketplace", "E-commerce", "Fintech", "Edtech", "Social platform", "Developer project", "Underserved market"];
const SHAPE = "Use headings: title, description, problem, solution, target users, features, business model, complexity, roadmap, risks, improvements. Label assumptions; do not invent market data.";

export default function Ideas() {
  const [cat, setCat] = useState("SaaS");
  const [need, setNeed] = useState("");
  const [idea, setIdea] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const router = useRouter();

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem("ideas") ?? "[]")); } catch {}
    return () => abort.current?.abort();
  }, []);
  function store(list: string[]) {
    try { localStorage.setItem("ideas", JSON.stringify(list)); setSaved(list); } catch { setError("Your browser could not save this."); }
  }
  async function ask(prompt: string) {
    setBusy(true); setError(""); setIdea("");
    abort.current = new AbortController();
    try { await streamChat({ messages: [{ role: "user", content: prompt }], mode: "Business" }, setIdea, abort.current.signal); }
    catch (e) { if ((e as Error).name !== "AbortError") setError((e as Error).message); }
    setBusy(false);
  }
  const generate = () => ask(`Give one realistic, original ${cat} idea. Interests: ${need || "open"}. ${SHAPE}${idea ? ` Make it different from: ${idea.slice(0, 500)}` : ""}`);

  return (
    <div className="mx-auto h-full max-w-3xl space-y-4 overflow-y-auto p-6">
      <h1 className="text-3xl font-semibold">What do you want to build?</h1>
      <div className="flex flex-wrap gap-2">{CATS.map((c) => <button key={c} aria-pressed={c === cat} className={`btn panel ${c === cat ? "!bg-emerald-500 text-black" : ""}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      <textarea aria-label="Your interests" className="panel w-full p-3" rows={3} maxLength={2000} value={need} onChange={(e) => setNeed(e.target.value)} placeholder="For example: recurring monthly revenue, small shops, a solo developer" />
      <button className="btn bg-emerald-500 text-black" onClick={() => (busy ? abort.current?.abort() : generate())}>{busy ? "Stop" : idea ? "Generate another idea" : "Generate idea"}</button>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {idea && <article className="panel p-4">
        <Md text={idea} />
        {!busy && <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn panel" disabled={saved.includes(idea)} onClick={() => store([idea, ...saved])}>{saved.includes(idea) ? "Saved" : "Save idea"}</button>
          <button className="btn panel" onClick={() => ask(`Expand this idea in more depth:\n${idea.slice(0, 12000)}`)}>Expand idea</button>
          <button className="btn panel" onClick={() => ask(`Write a phased MVP development plan with tech stack and tasks for:\n${idea.slice(0, 12000)}`)}>Create development plan</button>
          <button className="btn panel" onClick={() => { try { localStorage.setItem("draft", `Help me start building this:\n${idea.slice(0, 12000)}`); router.push("/"); } catch { setError("Could not pass the idea to chat."); } }}>Start building</button>
        </div>}
      </article>}
      {saved.map((s, i) => <details key={i} className="panel p-3">
        <summary>{s.replace(/[#*]/g, "").trim().split("\n")[0]}</summary>
        <Md text={s} />
        <button className="btn" onClick={() => store(saved.filter((_, j) => j !== i))}>Delete</button>
      </details>)}
    </div>
  );
}
