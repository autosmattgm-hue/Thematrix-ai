import "./globals.css";
import Link from "next/link";
import { Lightbulb, MessageSquare, Mic } from "lucide-react";
import InstallPrompt from "@/components/install-prompt";
export const metadata = { title: "MATRIX AI", description: "Think Beyond Limits." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body className="flex h-dvh flex-col md:flex-row">
      <link rel="manifest" href="/manifest.json" />
      <meta name="theme-color" content="#05080d" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black" />
      <meta name="apple-mobile-web-app-title" content="MATRIX AI" />
      <nav className="flex items-center gap-2 border-b border-white/10 p-3 md:w-48 md:flex-col md:items-stretch md:border-r md:border-b-0">
        <b className="mr-auto flex items-center gap-2 md:mr-0 md:mb-4"><span className="orb size-6" />MATRIX AI</b>
        <Link className="btn" href="/"><MessageSquare size={16} />Chat</Link>
        <Link className="btn" href="/ideas"><Lightbulb size={16} />Ideas</Link>
        <Link className="btn" href="/talk"><Mic size={16} />Talk</Link>
      </nav>
      <main className="min-h-0 min-w-0 flex-1">{children}</main>
      <InstallPrompt />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.register('/sw.js').then(() => {
                console.log('[PWA] service worker registered');
              }).catch((err) => {
                console.log('[PWA] service worker registration failed:', err);
              });
            }
          `,
        }}
      />
    </body></html>
  );
}
