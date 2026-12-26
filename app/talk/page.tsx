"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { streamChat } from "@/lib/ai";
import type { Msg } from "@/lib/modes";
import { getRecognizer, speak } from "@/lib/voice";

export default function Talk() {
  const [state, setState] = useState("idle");
  const [log, setLog] = useState<Msg[]>([]);
  const [error, setError] = useState("");
  const [voices, setVoices] = useState<string[]>([]);
  const [voice, setVoice] = useState("");
  const [sound, setSound] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const live = useRef(false), rec = useRef<any>(null), abort = useRef<AbortController | null>(null);
  const history = useRef<Msg[]>([]), opts = useRef({ sound, voice });
  opts.current = { sound, voice };
  const active = !["idle", "ended", "muted"].includes(state);

  function stop(next: string) {
    live.current = false;
    rec.current?.abort(); abort.current?.abort(); window.speechSynthesis?.cancel();
    setState(next);
  }
  function listen() {
    if (!live.current) return;
    const r = getRecognizer();
    if (!r) { setError("Speech recognition is not supported here. Try Chrome or Edge."); return stop("idle"); }
    rec.current = r;
    let heard = "";
    r.lang = navigator.language;
    r.onstart = () => setState("listening");
    r.onresult = (e: any) => (heard = e.results[0][0].transcript);
    r.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      setError(e.error === "not-allowed" ? "Microphone permission was denied. Allow it in your browser settings." : `Speech error: ${e.error}`);
      stop("idle");
    };
    r.onend = () => { if (live.current && rec.current === r) heard ? reply(heard) : listen(); };
    r.start();
  }
  async function reply(text: string) {
    setState("thinking");
    history.current = [...history.current, { role: "user", content: text }];
    setLog(history.current);
    abort.current = new AbortController();
    try {
      const answer = await streamChat({ messages: history.current, mode: "Auto", voice: true }, () => {}, abort.current.signal);
      if (!live.current) return;
      history.current = [...history.current, { role: "assistant", content: answer }];
      setLog(history.current);
      if (!opts.current.sound) return listen();
      setState("speaking");
      speak(answer, opts.current.voice, listen);
    } catch (e) {
      if (live.current) { setError((e as Error).message); stop("idle"); }
    }
  }
  function start() {
    if (state !== "muted") { history.current = []; setLog([]); setSeconds(0); }
    setError(""); live.current = true; listen();
  }
  useEffect(() => {
    const load = () => setVoices(window.speechSynthesis?.getVoices().map((v) => v.name) ?? []);
    load(); window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => { window.speechSynthesis?.removeEventListener("voiceschanged", load); stop("idle"); };
  }, []);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [active]);

  return (
    <div className="flex h-full flex-col items-center gap-5 overflow-y-auto p-6 text-center">
      <h1 className="text-2xl font-semibold">MATRIX Talk</h1>
      <div className={`orb my-6 size-52 ${state}`} />
      <p role="status" className="text-emerald-300">{state[0].toUpperCase() + state.slice(1)}, {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {active
          ? <button className="btn panel" onClick={() => stop("muted")}><MicOff size={18} />Mute mic</button>
          : <button className="btn bg-emerald-500 text-black" onClick={start}><Mic size={18} />{state === "muted" ? "Unmute" : "Start talking"}</button>}
        <button className="btn panel" onClick={() => { if (sound && state === "speaking") { speechSynthesis.cancel(); } setSound(!sound); }}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}Speaker {sound ? "on" : "off"}</button>
        <button className="btn panel" disabled={state === "idle" || state === "ended"} onClick={() => stop("ended")}><PhoneOff size={18} />End</button>
      </div>
      <select aria-label="Voice" className="btn panel max-w-full" value={voice} onChange={(e) => setVoice(e.target.value)}><option value="">Default voice</option>{voices.map((v) => <option key={v}>{v}</option>)}</select>
      <div className="w-full max-w-xl space-y-2 text-left">{log.map((m, i) => <p key={i}><b className="text-emerald-300">{m.role === "user" ? "You" : "MATRIX"}: </b>{m.content}</p>)}</div>
    </div>
  );
}
