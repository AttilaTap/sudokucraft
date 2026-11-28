"use client";

import { boxOf, colOf, rowOf } from "@/lib/sudoku/core";
import { Game, isGiven, isWrong, valueAt } from "@/lib/game";
import type { Lang } from "@/lib/i18n";

type Props = {
  game: Game;
  selected: number | null;
  focusDigit: number | null;
  onSelect: (i: number) => void;
  lang: Lang;
};

export function Board({ game, selected, focusDigit, onSelect, lang }: Props) {
  const selValue = selected !== null ? valueAt(game, selected) : (focusDigit ?? 0);

  return (
    <div
      role="grid"
      aria-label="Sudoku"
      className="grid aspect-square w-full grid-cols-9 grid-rows-9 overflow-hidden rounded-xl border-[3px] border-[var(--line)] bg-[var(--surface)] shadow-md"
    >
      {Array.from({ length: 81 }, (_, i) => {
        const v = valueAt(game, i);
        const r = rowOf(i), c = colOf(i);
        const isSel = i === selected;
        const isPeer =
          selected !== null &&
          !isSel &&
          (rowOf(selected) === r || colOf(selected) === c || boxOf(selected) === boxOf(i));
        const isSame = !isSel && selValue !== 0 && v === selValue;
        const wrong = isWrong(game, i);

        const bg = isSel
          ? "bg-[var(--sel)]"
          : wrong
            ? "bg-[var(--wrong-bg)]"
            : isSame
              ? "bg-[var(--same)]"
              : isPeer
                ? "bg-[var(--peer)]"
                : "";
        const color = isGiven(game, i)
          ? "text-[var(--given)] font-extrabold"
          : wrong
            ? "text-[var(--wrong)] font-extrabold"
            : "text-[var(--entry)] font-bold";
        // thick lines between 3×3 boxes, thin lines elsewhere
        const borders = [
          c < 8 && (c % 3 === 2 ? "border-r-[3px] border-r-[var(--line)]" : "border-r border-r-[var(--thin)]"),
          r < 8 && (r % 3 === 2 ? "border-b-[3px] border-b-[var(--line)]" : "border-b border-b-[var(--thin)]"),
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <button
            key={i}
            role="gridcell"
            aria-label={(lang === "hu" ? `${r + 1}. sor, ${c + 1}. oszlop` : `Row ${r + 1}, column ${c + 1}`) + (v ? `: ${v}` : "")}
            onClick={() => onSelect(i)}
            className={`relative flex min-h-0 min-w-0 items-center justify-center select-none ${borders} ${bg} ${color} text-[calc(min(100cqw,100cqh)*0.085)] leading-none transition-colors`}
          >
            {v !== 0 ? (
              v
            ) : game.notes[i] ? (
              <span className="absolute inset-0 grid grid-cols-3 grid-rows-3 p-[6%] text-[calc(min(100cqw,100cqh)*0.034)] leading-none font-extrabold text-[var(--note)]">
                {Array.from({ length: 9 }, (_, k) => {
                  const has = (game.notes[i] & (1 << k)) !== 0;
                  return (
                    <span
                      key={k}
                      className={`flex items-center justify-center rounded-sm ${
                        has && selValue === k + 1 ? "bg-[var(--same)] text-[var(--ink)]" : ""
                      }`}
                    >
                      {has ? k + 1 : ""}
                    </span>
                  );
                })}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
