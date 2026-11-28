"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { Board } from "./Board";
import { Confetti } from "./Confetti";
import { Dialog } from "./Dialog";
import { ChartIcon, EraseIcon, MoonIcon, PencilIcon, PlusIcon, SunIcon, UserIcon } from "./icons";
import { Game, SaveDoc, emptyDoc, enter, isGiven, isPlayablePuzzle, newGame, placedCount, toggleNote, valueAt } from "@/lib/game";
import { Lang, dict } from "@/lib/i18n";
import { Theme, applyTheme, currentTheme, loadLang, saveLang, saveTheme } from "@/lib/settings";
import { BADGES, currentStreak, dayKey, emptyProgress, recordWin, starsFor } from "@/lib/progress";
import { DIFFICULTIES, Difficulty, Puzzle, dailyDifficulty, generate, generateDaily } from "@/lib/sudoku/generator";
import type { WorkerRequest } from "@/lib/sudoku/worker";
import { User, fetchRemote, loadLocal, pushRemote, saveLocal } from "@/lib/sync";

type Panel = "new" | "stats" | "account" | null;
type WinInfo = { stars: number; mistakes: number; newBadges: string[]; streak: number; daily?: string };

const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

export function SudokuApp() {
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang>("hu");
  const [doc, setDoc] = useState<SaveDoc>(emptyDoc);
  const [user, setUser] = useState<User | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [generating, setGenerating] = useState<Difficulty | null>(null);
  const [win, setWin] = useState<WinInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  // digit highlighted by tapping a key with no editable cell selected
  const [focusDigit, setFocusDigit] = useState<number | null>(null);

  const t = dict[lang];
  const game = doc.game;

  // refs so callbacks always see the latest values without re-subscribing listeners
  const docRef = useRef(doc);
  const userRef = useRef(user);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const worker = useRef<Worker | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const flush = useCallback(() => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = null;
    if (userRef.current) pushRemote(docRef.current);
  }, []);

  const commit = useCallback(
    (next: SaveDoc) => {
      const stamped = { ...next, updatedAt: Date.now() };
      docRef.current = stamped;
      setDoc(stamped);
      saveLocal(stamped);
      if (userRef.current) {
        if (pushTimer.current) clearTimeout(pushTimer.current);
        pushTimer.current = setTimeout(flush, 1500);
      }
    },
    [flush],
  );

  // --- startup: local save first (instant, offline), then reconcile with the server ---
  useEffect(() => {
    const local = loadLocal();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only storage after mount
    setLang(loadLang());
    setTheme(currentTheme());
    docRef.current = local;
    setDoc(local);
    setReady(true);
    if (!local.game) setPanel("new");

    fetchRemote().then(({ user, doc: remote }) => {
      if (!user) return;
      userRef.current = user;
      setUser(user);
      if (remote && remote.updatedAt > docRef.current.updatedAt) {
        docRef.current = remote;
        setDoc(remote);
        saveLocal(remote);
        setPanel(remote.game ? null : "new");
      } else if (docRef.current.updatedAt > 0) {
        pushRemote(docRef.current);
      }
    });

    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const updateGame = useCallback(
    (fn: (g: Game) => Game) => {
      const cur = docRef.current;
      if (!cur.game) return;
      const g = fn(cur.game);
      if (g === cur.game) return;
      if (!(g.completed && !cur.game.completed)) {
        commit({ ...cur, game: g });
        return;
      }
      // solved: count it, update streak / badges, then celebrate
      const stats = { ...cur.stats, [g.difficulty]: { ...cur.stats[g.difficulty], won: cur.stats[g.difficulty].won + 1 } };
      const { progress, newBadges } = recordWin({ ...cur, stats }, g);
      commit({ ...cur, game: g, stats, progress });
      setSelected(null);
      setCopied(false);
      setWin({ stars: starsFor(g.mistakes), mistakes: g.mistakes, newBadges, streak: progress.streak, daily: g.daily });
    },
    [commit],
  );

  // --- puzzle generation in a web worker ---
  const startGame = (difficulty: Difficulty, daily?: string) => {
    if (daily && docRef.current.game?.daily === daily) {
      setPanel(null); // already playing today's puzzle
      return;
    }
    worker.current?.terminate();
    const w = new Worker(new URL("../lib/sudoku/worker.ts", import.meta.url));
    worker.current = w;
    setGenerating(difficulty);
    setPanel(null);
    w.onmessage = (e: MessageEvent<Puzzle>) => {
      w.terminate();
      worker.current = null;
      // Never trust the worker blindly: right after an app update a stale cached worker could
      // answer in an old format. If the puzzle looks wrong, build it here on the main thread.
      let p = e.data;
      if (!p || p.difficulty !== difficulty || !Array.isArray(p.puzzle) || !isPlayablePuzzle(p.puzzle.join(""))) {
        p = daily ? generateDaily(daily) : generate(difficulty);
      }
      const cur = docRef.current;
      const stats = { ...cur.stats, [difficulty]: { ...cur.stats[difficulty], played: cur.stats[difficulty].played + 1 } };
      commit({ ...cur, game: newGame(p, daily), stats });
      setSelected(null);
      setNotesMode(false);
      setGenerating(null);
    };
    w.postMessage((daily ? { daily } : { difficulty }) satisfies WorkerRequest);
  };

  const cancelGenerating = () => {
    worker.current?.terminate();
    worker.current = null;
    setGenerating(null);
    if (!docRef.current.game) setPanel("new");
  };

  const input = useCallback(
    (d: number) => {
      if (selected === null) return;
      updateGame((g) => (notesMode && d !== 0 ? toggleNote(g, selected, d) : enter(g, selected, d)));
    },
    [selected, notesMode, updateGame],
  );

  // a digit key: fills the selected cell, or — with nothing editable selected — highlights that digit
  const pressDigit = useCallback(
    (d: number) => {
      const g = docRef.current.game;
      if (g && selected !== null && !isGiven(g, selected) && !g.completed) {
        input(d);
      } else {
        setSelected(null);
        setFocusDigit((f) => (f === d ? null : d));
      }
    },
    [selected, input],
  );

  // --- hardware keyboard (tablets / desktop) ---
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel || generating) return;
      if (e.key >= "1" && e.key <= "9") pressDigit(+e.key);
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") input(0);
      else if (e.key.toLowerCase() === "n") setNotesMode((m) => !m);
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        setSelected((s) => {
          const i = s ?? 40;
          const r = Math.floor(i / 9), c = i % 9;
          if (e.key === "ArrowUp") return ((r + 8) % 9) * 9 + c;
          if (e.key === "ArrowDown") return ((r + 1) % 9) * 9 + c;
          if (e.key === "ArrowLeft") return r * 9 + ((c + 8) % 9);
          return r * 9 + ((c + 1) % 9);
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [input, pressDigit, panel, generating]);

  const selectCell = (i: number) => {
    setSelected(i);
    setFocusDigit(null);
  };

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
    applyTheme(next);
  };

  const changeLang = (l: Lang) => {
    setLang(l);
    saveLang(l);
    document.documentElement.lang = l;
  };

  if (!ready) return <div className="h-dvh" />;

  const selectedEditable = !!game && selected !== null && !isGiven(game, selected) && !game.completed;
  const canErase = selectedEditable && (valueAt(game!, selected!) !== 0 || game!.notes[selected!] !== 0);
  const progress = doc.progress ?? emptyProgress();
  const today = dayKey();
  const streak = currentStreak(progress, today);
  const todayDaily = progress.daily[today];

  const shareDaily = async (w: WinInfo) => {
    const [, m, d] = w.daily!.split("-");
    const text = t.shareText(`${m}.${d}.`, starText(w.stars), w.mistakes);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      // share sheet dismissed
    }
  };

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[520px] flex-col px-4 pt-[max(env(safe-area-inset-top),0.5rem)] pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      {/* header */}
      <header className="flex shrink-0 items-center justify-between py-1">
        <h1 className="text-[1.75rem] font-black tracking-tight text-[var(--line)]">Sudoku</h1>
        <div className="flex items-center">
          <button onClick={toggleTheme} className="icon-btn" aria-label={theme === "dark" ? t.lightMode : t.darkMode}>
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            onClick={() => changeLang(lang === "hu" ? "en" : "hu")}
            className="icon-btn text-base font-extrabold"
            aria-label={t.language}
          >
            {lang === "hu" ? "EN" : "HU"}
          </button>
          <button onClick={() => setPanel("stats")} className="icon-btn" aria-label={t.stats}>
            <ChartIcon />
          </button>
          <button onClick={() => setPanel("account")} className="icon-btn overflow-hidden" aria-label={user ? t.signOut : t.signIn}>
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- tiny avatar from Google
              <img src={user.image} alt="" className="h-9 w-9 rounded-full ring-2 ring-[var(--line)]" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon />
            )}
          </button>
        </div>
      </header>

      {/* game block: status + board + controls stay together, centered in the leftover height */}
      <main className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
        <div className="flex shrink-0 items-center justify-between text-lg">
          <span className="rounded-full bg-[var(--peer)] px-3 py-1 font-extrabold">
            {game ? (game.daily ? `☀️ ${t.difficulty[game.difficulty]}` : t.difficulty[game.difficulty]) : " "}
          </span>
          {streak > 0 && (
            <span className="text-lg font-extrabold" aria-label={t.streak(streak)}>
              🔥 {streak}
            </span>
          )}
          {game && (
            <span className="font-semibold text-[var(--muted)]">
              {t.mistakes}:{" "}
              <b className={`text-xl ${game.mistakes ? "text-[var(--wrong)]" : "text-[var(--ink)]"}`}>{game.mistakes}</b>
            </span>
          )}
        </div>

        {/* board: square, as wide as the screen but shrinks on short phones */}
        <div className="flex min-h-0 shrink items-center justify-center [container-type:size]" style={{ height: "min(calc(100vw - 2rem), 488px)" }}>
          <div className="aspect-square w-[min(100cqw,100cqh)]">
            {game ? (
              <Board game={game} selected={selected} focusDigit={focusDigit} onSelect={selectCell} lang={lang} />
            ) : (
              <div className="h-full w-full rounded-xl border-[3px] border-dashed border-[var(--thin)]" />
            )}
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2">
          <button onClick={() => setPanel("new")} className="tool-btn">
            <PlusIcon />
            {t.newGame}
          </button>
          <button
            onClick={() => setNotesMode((m) => !m)}
            aria-pressed={notesMode}
            className={`tool-btn ${notesMode ? "tool-btn-on" : ""}`}
          >
            <PencilIcon />
            {t.notes}
            <span className={`rounded-full px-2 text-sm font-extrabold ${notesMode ? "bg-[var(--surface)] text-[var(--ink)]" : "bg-[var(--peer)]"}`}>
              {notesMode ? t.on : t.off}
            </span>
          </button>
        </div>

        {/* keypad: 2 × 5 — digits 1–9 and erase */}
        <div className="grid shrink-0 grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
            const left = game ? 9 - placedCount(game, d) : 9;
            return (
              <button
                key={d}
                onClick={() => pressDigit(d)}
                disabled={!game || game.completed || left === 0}
                aria-label={`${d}`}
                className={`num-btn ${notesMode ? "num-btn-notes" : ""} ${focusDigit === d && !selectedEditable ? "num-btn-focus" : ""}`}
              >
                <span className="text-[clamp(1.7rem,4.8dvh,2.6rem)] leading-none">{d}</span>
                <span className="mt-0.5 text-xs font-extrabold text-[var(--muted)]">{left > 0 ? left : "✓"}</span>
              </button>
            );
          })}
          <button onClick={() => input(0)} disabled={!canErase} aria-label={t.erase} className="num-btn text-[var(--ink)]">
            <EraseIcon />
            <span className="mt-1 text-xs font-extrabold">{t.erase}</span>
          </button>
        </div>
      </main>

      {/* dialogs */}
      {panel === "new" && (
        <Dialog title={t.chooseDifficulty} onClose={game ? () => setPanel(null) : undefined}>
          <div className="flex flex-col gap-3">
            <button
              // stays fully readable once solved (a disabled button would be faded), it just does nothing
              onClick={() => !todayDaily && startGame(dailyDifficulty(today), today)}
              aria-disabled={!!todayDaily}
              className={`flex items-center gap-4 rounded-xl border-2 border-[var(--sel-strong)] bg-[var(--same)] p-4 text-left ${todayDaily ? "cursor-default" : "active:scale-[0.98]"}`}
            >
              <span className="text-4xl" aria-hidden>
                {todayDaily ? "✅" : "☀️"}
              </span>
              <span>
                <span className="block text-xl font-extrabold">
                  {t.daily} · {t.difficulty[dailyDifficulty(today)]}
                </span>
                <span className="block font-semibold">
                  {todayDaily ? t.dailySolved(starText(starsFor(todayDaily.mistakes))) : t.dailyHint}
                </span>
              </span>
            </button>
            {DIFFICULTIES.map((d, i) => (
              <button key={d} onClick={() => startGame(d)} className="flex items-center gap-4 rounded-xl border-2 border-[var(--thin)] p-4 text-left active:scale-[0.98] hover:border-[var(--accent)]">
                <span className="text-2xl tracking-tighter text-[var(--sel-strong)]" aria-hidden>
                  {"★".repeat(i + 1)}
                  <span className="text-[var(--thin)]">{"★".repeat(3 - i)}</span>
                </span>
                <span>
                  <span className="block text-xl font-bold">{t.difficulty[d]}</span>
                  <span className="block text-[var(--muted)]">{t.difficultyHint[d]}</span>
                </span>
              </button>
            ))}
            {game && (
              <button onClick={() => setPanel(null)} className="mt-1 py-2 text-lg text-[var(--muted)]">
                {t.cancel}
              </button>
            )}
          </div>
        </Dialog>
      )}

      {generating && (
        <Dialog title={t.generating}>
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--thin)] border-t-[var(--accent)]" />
            <p className="text-lg">{t.difficulty[generating]}</p>
            <button onClick={cancelGenerating} className="text-lg text-[var(--muted)]">
              {t.cancel}
            </button>
          </div>
        </Dialog>
      )}

      {panel === "stats" && (
        <Dialog title={t.stats} onClose={() => setPanel(null)}>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            {[
              [`🔥 ${streak}`, t.streak(streak).replace(/^\d+\s*/, "")],
              [`✅ ${DIFFICULTIES.reduce((n, d) => n + doc.stats[d].won, 0)}`, t.totalSolved],
              [`🌟 ${progress.flawless}`, t.flawlessCount],
            ].map(([big, small]) => (
              <div key={small} className="rounded-xl bg-[var(--peer)] px-1 py-2">
                <div className="text-2xl font-black">{big}</div>
                <div className="text-sm leading-tight font-bold text-[var(--muted)]">{small}</div>
              </div>
            ))}
          </div>
          <p className="mb-3 text-center text-[var(--muted)]">
            {t.bestStreak}: <b className="text-[var(--ink)]">{progress.bestStreak}</b>
          </p>
          <table className="w-full text-lg">
            <thead>
              <tr className="text-[var(--muted)]">
                <th className="py-1 text-left font-normal" />
                <th className="py-1 text-right font-normal">{t.played}</th>
                <th className="py-1 text-right font-normal">{t.won}</th>
              </tr>
            </thead>
            <tbody>
              {DIFFICULTIES.map((d) => (
                <tr key={d} className="border-t border-[var(--peer)]">
                  <td className="py-2 font-semibold">{t.difficulty[d]}</td>
                  <td className="py-2 text-right tabular-nums">{doc.stats[d].played}</td>
                  <td className="py-2 text-right font-bold tabular-nums">{doc.stats[d].won}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="mt-5 mb-2 text-xl font-extrabold">
            {t.badgesTitle} ({Object.keys(progress.badges).length}/{BADGES.length})
          </h3>
          <ul className="grid grid-cols-3 gap-2">
            {BADGES.map((b) => {
              const got = !!progress.badges[b.id];
              const [name, hint] = t.badges[b.id];
              return (
                <li
                  key={b.id}
                  className={`flex flex-col items-center rounded-xl border-2 p-2 text-center ${
                    got ? "border-[var(--sel-strong)] bg-[var(--same)]" : "border-dashed border-[var(--thin)]"
                  }`}
                >
                  <span className={`text-3xl ${got ? "" : "opacity-30 grayscale"}`} aria-hidden>
                    {b.icon}
                  </span>
                  <span className="text-sm leading-tight font-extrabold">{name}</span>
                  {!got && <span className="mt-0.5 text-xs leading-tight font-semibold text-[var(--muted)]">{hint}</span>}
                </li>
              );
            })}
          </ul>
          <button onClick={() => setPanel(null)} className="primary-btn mt-5">
            {t.close}
          </button>
        </Dialog>
      )}

      {panel === "account" && (
        <Dialog title={user?.name ?? "Google"} onClose={() => setPanel(null)}>
          {user ? (
            <div className="flex flex-col gap-4 text-center">
              <p className="text-[var(--muted)]">
                {t.syncedAs} <b className="text-[var(--ink)]">{user.email}</b>
              </p>
              <button
                onClick={() => {
                  flush();
                  signOut({ redirect: false }).then(() => {
                    setUser(null);
                    userRef.current = null;
                    setPanel(null);
                  });
                }}
                className="secondary-btn"
              >
                {t.signOut}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 text-center">
              <p className="text-lg">{t.localOnly}</p>
              <button onClick={() => signIn("google")} className="primary-btn flex items-center justify-center gap-3">
                <GoogleLogo />
                {t.signIn}
              </button>
            </div>
          )}
          <a href="/privacy" className="mt-4 block text-center text-base text-[var(--muted)] underline">
            {t.privacy}
          </a>
        </Dialog>
      )}

      {win && (
        <>
          <Confetti />
          <Dialog title={`${t.congrats} 🎉`} onClose={() => setWin(null)}>
            <p className="text-center text-5xl tracking-wider text-[var(--sel-strong)]" aria-label={`${win.stars}/3`}>
              {starText(win.stars)}
            </p>
            <p className="mt-2 text-center text-xl font-semibold">{t.solvedWith(win.mistakes)}</p>
            {win.streak > 1 && <p className="mt-1 text-center text-lg font-bold">🔥 {t.streak(win.streak)}</p>}

            {win.newBadges.length > 0 && (
              <div className="mt-4 rounded-xl border-2 border-[var(--sel-strong)] bg-[var(--same)] p-3 text-center">
                <p className="font-extrabold">{t.newBadge}</p>
                {win.newBadges.map((id) => (
                  <p key={id} className="text-lg font-bold">
                    {BADGES.find((b) => b.id === id)?.icon} {t.badges[id][0]}
                  </p>
                ))}
              </div>
            )}

            {win.daily && (
              <button onClick={() => shareDaily(win)} className="secondary-btn mt-4">
                {copied ? t.copied : `📤 ${t.share}`}
              </button>
            )}
            <button
              onClick={() => {
                setWin(null);
                setPanel("new");
              }}
              className="primary-btn mt-3"
            >
              {t.playAgain}
            </button>
          </Dialog>
        </>
      )}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
