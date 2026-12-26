/* eslint-disable @typescript-eslint/no-explicit-any */
// Swap these functions to use a dedicated speech provider later.
export const getRecognizer = (): any => {
  const w = window as any;
  const R = w.SpeechRecognition || w.webkitSpeechRecognition;
  return R ? new R() : null;
};
export function speak(text: string, voice: string, done: () => void) {
  const u = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, ""));
  u.voice = speechSynthesis.getVoices().find((v) => v.name === voice) ?? null;
  u.onend = u.onerror = done;
  speechSynthesis.speak(u);
}
