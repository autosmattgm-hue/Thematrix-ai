"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<Promise<any> | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as any);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  async function install() {
    if (!deferred) return;
    const choice = await deferred;
    setDeferred(null);
    setShow(false);
    return choice;
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      <div className="panel flex items-center gap-3 px-3 py-2 text-sm shadow-lg">
        <span>Install MATRIX AI as an app?</span>
        <button
          className="btn bg-emerald-500 text-black"
          onClick={install}
        >
          <Download size={14} /> Install
        </button>
      </div>
    </div>
  );
}
