"use client";

import { seededRandom } from "@/lib/sudoku/generator";

const COLORS = ["#f2b52c", "#e4572e", "#2a9d8f", "#3a6ea5", "#c84c9b", "#7cb518"];

// Fixed pseudo-random layout (render must stay pure); nobody notices it repeats.
const rand = seededRandom("confetti");
const PIECES = Array.from({ length: 70 }, (_, i) => ({
  left: rand() * 100,
  delay: rand() * 0.6,
  duration: 2.2 + rand() * 1.6,
  size: 7 + rand() * 7,
  drift: (rand() - 0.5) * 120,
  spin: (rand() - 0.5) * 1080,
  color: COLORS[i % COLORS.length],
  round: rand() < 0.3,
}));

/** A short, CSS-only confetti shower. Hidden for people who prefer reduced motion. */
export function Confetti() {
  return (
    <div className="confetti pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {PIECES.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              background: p.color,
              borderRadius: p.round ? "50%" : 2,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              "--drift": `${p.drift}px`,
              "--spin": `${p.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
