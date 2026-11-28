// Runs puzzle generation off the main thread so the UI never freezes
// (a "hard" puzzle can take a second or two on an older phone).
import { Difficulty, generate } from "./generator";

self.onmessage = (e: MessageEvent<Difficulty>) => {
  self.postMessage(generate(e.data));
};
