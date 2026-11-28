// Runs puzzle generation off the main thread so the UI never freezes
// (a "hard" puzzle can take a second or two on an older phone).
import { Difficulty, generate, generateDaily } from "./generator";

export type WorkerRequest = { difficulty: Difficulty } | { daily: string };

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  self.postMessage("daily" in req ? generateDaily(req.daily) : generate(req.difficulty));
};
