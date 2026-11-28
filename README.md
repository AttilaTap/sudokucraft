# Sudokucraft

A calm, ad-free Sudoku PWA for phones. Hungarian / English, four difficulty levels,
pencil notes, mistake highlighting, Google sign-in to keep progress and stats across devices.

Stack: Next.js 16 (App Router) · Tailwind 4 · Auth.js (Google) · Neon Postgres · Vercel.

## How the puzzles are made (`src/lib/sudoku`)

- **Rules** – 9×9 grid; every row, column and 3×3 box holds 1–9 exactly once. A proper puzzle has exactly one solution.
- **Full grid** (`solver.ts`) – backtracking with bitmasks, branching on the cell with the fewest options (MRV), digits tried in random order. There are ~6.67×10²¹ valid grids.
- **Digging holes** (`generator.ts`) – remove clues in 180°-symmetric pairs in random order; keep a removal only if a solution counter (stops at 2) still finds exactly one solution. 17 clues is the proven minimum for a unique puzzle.
- **Difficulty** (`rater.ts`) – solved with human techniques, rated by the hardest one needed,
  *and* the number of givens must fall in the level's range (`CLUES` in `generator.ts`):
  - Easy (38–42 givens): naked/hidden singles
  - Medium (30–34): + locked candidates, naked/hidden pairs
  - Hard (26–29): + naked/hidden triples, X-Wing
  - Expert (22–26, not symmetric): needs more than that
  The generator retries until both match. Generation runs in a Web Worker (`worker.ts`); Hard takes ~0.1 s on desktop, up to a few seconds on old phones.

## Data & sync

Local-first: the game is saved to `localStorage` on every move, so it works offline.
When signed in, the same document (`SaveDoc` in `src/lib/game.ts`) is mirrored to
`/api/progress` → `players` table; the newer `updatedAt` wins.

## Setup

```bash
npm install
cp .env.example .env.local        # fill in the values
node --env-file=.env.local scripts/db-setup.mjs   # creates the table
npm run dev
npm test                          # engine tests
```

Google OAuth redirect URIs to register:
`http://localhost:3000/api/auth/callback/google` and `https://<your-domain>/api/auth/callback/google`.

Icons are rendered from `scripts/icon.svg` with `node scripts/make-icons.mjs`.
