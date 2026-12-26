"use client";
import { useRef } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

function Code({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <div>
      <button className="btn ml-auto" onClick={() => navigator.clipboard.writeText(ref.current?.innerText ?? "").catch(() => {})}>Copy code</button>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}
export default function Md({ text }: { text: string }) {
  return <div className="md"><Markdown remarkPlugins={[gfm]} rehypePlugins={[highlight]} components={{ pre: Code }}>{text}</Markdown></div>;
}
