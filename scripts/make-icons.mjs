// Renders scripts/icon.svg into the PNG sizes the PWA manifest and iOS need.
// Run with: node scripts/make-icons.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg = readFileSync(new URL("./icon.svg", import.meta.url));
const out = (p) => new URL(`../${p}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

for (const [file, size] of [
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["src/app/apple-icon.png", 180],
  ["src/app/icon.png", 64],
]) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(out(file));
  console.log("wrote", file);
}
