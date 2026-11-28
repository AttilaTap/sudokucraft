// Runs puzzle generation off the main thread so the UI never freezes
// (a "hard" puzzle can take a second or two on an older phone).
import { DIFFICULTIES, Difficulty, generate, generateDaily } from "./generator";

// A bare string is the original message format; still accepted so a page and a worker from
// different app versions (possible right after an update) keep understanding each other.
export type WorkerRequest = { difficulty: Difficulty } | { daily: string } | Difficulty;

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  if (typeof req === "object" && "daily" in req) {
    self.postMessage(generateDaily(req.daily));
    return;
  }
  const d = typeof req === "string" ? req : req.difficulty;
  self.postMessage(generate(DIFFICULTIES.includes(d) ? d : "easy"));
};
