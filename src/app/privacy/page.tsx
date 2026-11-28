import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Adatvédelem · Privacy – Sudoku",
};

// Plain, static privacy policy (required by Google for a published OAuth app).
export default function Privacy() {
  return (
    <main className="mx-auto max-w-[640px] px-5 py-8 text-lg leading-relaxed">
      <Link href="/" className="text-[var(--line)] font-bold">
        ← Sudoku
      </Link>

      <section lang="hu" className="mt-6">
        <h1 className="mb-3 text-3xl font-extrabold text-[var(--line)]">Adatvédelem</h1>
        <p className="mb-3">
          A Sudoku egy családi, reklámmentes játék. Bejelentkezés nélkül minden csak a saját eszközödön tárolódik.
        </p>
        <p className="mb-2">Ha Google-fiókkal bejelentkezel, ezeket tároljuk:</p>
        <ul className="mb-3 list-disc pl-6">
          <li>a neved és e-mail-címed (a Google-fiókodból),</li>
          <li>a folyamatban lévő játékod és a statisztikáid.</li>
        </ul>
        <p className="mb-3">
          Ezeket kizárólag arra használjuk, hogy a játékod minden eszközödön meglegyen. Nem adjuk tovább, nem
          használjuk hirdetésre, és nincs követés vagy analitika. Az adatok a Vercel és a Neon (EU, Frankfurt)
          szerverein vannak.
        </p>
        <p>
          Ha szeretnéd, hogy töröljük az adataidat, szólj annak, aki megosztotta veled az alkalmazást, vagy írj a
          Google bejelentkezési ablakában megjelenő támogatási címre.
        </p>
      </section>

      <hr className="my-8 border-[var(--thin)]" />

      <section lang="en">
        <h2 className="mb-3 text-3xl font-extrabold text-[var(--line)]">Privacy</h2>
        <p className="mb-3">
          Sudoku is a family, ad-free game. Without signing in, everything stays on your own device.
        </p>
        <p className="mb-2">If you sign in with Google, we store:</p>
        <ul className="mb-3 list-disc pl-6">
          <li>your name and email address (from your Google account),</li>
          <li>your game in progress and your statistics.</li>
        </ul>
        <p className="mb-3">
          This is used only to keep your game on all your devices. It is never shared or sold, never used for
          advertising, and there is no tracking or analytics. Data is hosted by Vercel and Neon (EU, Frankfurt).
        </p>
        <p>
          To have your data deleted, ask the person who shared the app with you, or write to the support address
          shown on the Google sign-in screen.
        </p>
      </section>

      <p className="mt-8 text-base text-[var(--muted)]">2026-11-28</p>
    </main>
  );
}
