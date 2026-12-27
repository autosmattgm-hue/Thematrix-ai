"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { streamChat } from "@/lib/ai";
import type { Msg } from "@/lib/modes";
import { getRecognizer, speak } from "@/lib/voice";

export default function Talk() {
  const [state, setState] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [error, setError] = useState("");
  const live = useRef(false);
  const rec = useRef<any>(null);
  const abort = useRef<AbortController | null>(null);
  const history = useRef<Msg[]>([]);
  const wakeMode = useRef(true);

  function stopRecognition() {
    live.current = false;
    rec.current?.abort();
  }

  function listen(onResult: (text: string) => void, onEnd: () => void, continuous = true) {
    const r = getRecognizer();
    if (!r) {
      setError("Speech recognition not supported. Use Chrome or Edge.");
      stopRecognition();
      setState("idle");
      return;
    }
    rec.current = r;
    r.continuous = continuous;
    r.interimResults = false;
    r.lang = navigator.language;
    r.onstart = () => {
      live.current = true;
      setState(wakeMode.current ? "idle" : "listening");
    };
    r.onresult = (e: any) => onResult(e.results[0][0].transcript);
    r.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") {
        if (live.current) listen(onResult, onEnd, continuous);
        return;
      }
      if (e.error === "not-allowed") {
        setError("Microphone permission was denied. Allow it in your browser settings.");
        stopRecognition();
        setState("idle");
        return;
      }
      if (live.current) listen(onResult, onEnd, continuous);
    };
    r.onend = () => {
      if (live.current && rec.current === r) onEnd();
    };
    r.start();
  }

  async function handleCommand(text: string) {
    setState("thinking");
    history.current = [...history.current, { role: "user", content: text }];
    abort.current = new AbortController();
    try {
      const answer = await streamChat(
        { messages: history.current, mode: "Auto", voice: true },
        () => {},
        abort.current.signal
      );
      if (!live.current) return;
      history.current = [...history.current, { role: "assistant", content: answer }];
      if (answer.trim()) {
        setState("speaking");
        speak(answer, "", () => {
          if (live.current) startWakeWordListening();
        });
      } else {
        startWakeWordListening();
      }
    } catch (e) {
      if (live.current) {
        setError(e instanceof Error ? e.message : String(e));
        startWakeWordListening();
      }
    }
  }

  function startWakeWordListening() {
    wakeMode.current = true;
    setState("idle");
    listen(
      (transcript) => {
        const lower = transcript.toLowerCase();
        if (lower.includes("hey matrix") || lower.includes("hey, matrix") || lower.includes("matrix")) {
          stopRecognition();
          wakeMode.current = false;
          setState("listening");
          listen(
            (command) => {
              stopRecognition();
              handleCommand(command);
            },
            () => {
              if (live.current) startWakeWordListening();
            },
            false
          );
        }
      },
      () => {
        if (live.current) startWakeWordListening();
      },
      true
    );
  }

  function start() {
    setError("");
    live.current = true;
    startWakeWordListening();
  }

  useEffect(() => {
    start();
    return () => stopRecognition();
  }, []);

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-6">
      <div className={`orb my-6 size-52 ${state}`} />
    </div>
  );
}
