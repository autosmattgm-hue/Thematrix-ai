export const MODES: Record<string, string> = {
  Auto: "Help with any task.",
  Creative: "Focus on original writing and creative concepts.",
  Developer: "Act as a senior software engineer. Put code in fenced blocks. Never claim you ran it.",
  Research: "Give structured analysis. Never invent sources.",
  Business: "For ideas cover problem, audience, product, features, alternatives, revenue, tech, MVP roadmap and risks. Never invent market data.",
  Reasoning: "Reason carefully and show the key steps.",
};
export type Msg = { role: "user" | "assistant"; content: string };
