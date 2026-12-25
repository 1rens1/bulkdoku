<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/lib/assets/brand/logotype-dark.svg" />
    <img src="src/lib/assets/brand/logotype.svg" alt="bulkdoku" width="226" />
  </picture>
</p>

<p align="center">A fast, customizable Sudoku worksheet and booklet maker that runs in your browser.</p>

<p align="center">
  <a href="https://bulkdoku.pages.dev"><img src="https://img.shields.io/website?url=https%3A%2F%2Fbulkdoku.pages.dev&label=live%20site" alt="Live site status" /></a>
  <a href="https://github.com/1rens1/bulkdoku/stargazers"><img src="https://img.shields.io/github/stars/1rens1/bulkdoku?style=flat&label=GitHub%20stars" alt="GitHub stars" /></a>
  <a href="https://github.com/1rens1/bulkdoku/commits/main"><img src="https://img.shields.io/github/last-commit/1rens1/bulkdoku?label=last%20updated" alt="Last commit" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--only-blue" alt="AGPL-3.0-only license" /></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./readme-device-mockup-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./readme-device-mockup-light.png" />
    <img src="./readme-device-mockup-light.png" alt="bulkdoku desktop app beside an iPhone 18 Pro with a 9:41 status bar, shown in the matching color scheme" width="900" />
  </picture>
</p>

## Make a book

1. Pick the page count, difficulty, paper size and orientation. Start with automatic spacing or set the grid yourself.
2. Adjust margins, fonts, colors and page details. For a folded booklet, check both reading order and print order in the preview.
3. Select **Generate**. Print directly, save a PDF or export PNG and SVG images. Multiple images download as a ZIP.

Save a profile to reuse your layout or export it as JSON to move it to another browser. The latest generated book stays in IndexedDB when available. Download a copy before clearing site data or changing devices.

The app works offline after the first successful cache installation. It supports English, Indonesian, Spanish, Brazilian Portuguese, French, German and Japanese.

## How it works

**SvelteKit, Svelte 5 and TypeScript** power the editor. Tailwind CSS styles the controls, Paraglide handles translations and a shared page layout drives the preview, print view and exports.

**Zig compiled to WebAssembly** builds and rates puzzles. TypeScript schedules independent seeded jobs in Web Workers, validates worker results, keeps output order stable and rejects exact duplicate grids within a book.

### Build a solved grid

Each job starts from a 32-bit seed. Mulberry32 supplies the reproducible pseudo-random choices. The generator shuffles the order in which empty cells are considered, then recursively fills one cell at a time. At each step it chooses an empty cell with the fewest legal digits, tries candidates in seeded random order, and backtracks when a choice leads to a contradiction. Row, column and box bitmasks make candidate checks quick.

### Remove clues and prove uniqueness

Clue removal begins from the solved grid and a shuffled list of cells. With rotational symmetry enabled, the list represents opposite-cell pairs. A removal is retained only if the result has exactly one solution. The solution counter propagates forced singles, then branches on a cell with the fewest candidates. It stops at two solutions because a second solution is enough to reject the removal.

For ordinary non-singles puzzles without rotational symmetry, the generator first tries removing batches of up to eight clues. If the batch result is unique, each intermediate board is unique too: restoring any subset of the removed clues only adds constraints. If a batch fails, its clues are restored and considered individually. This reduces repeated solution-count searches while preserving the uniqueness guarantee.

```mermaid
flowchart TD
    A[Seed a puzzle job] --> B[Shuffle empty-cell search order]
    B --> C[Choose empty cell with fewest legal digits]
    C --> D{Candidates available?}
    D -->|Yes| E[Try next seeded-random candidate]
    E --> F[Recurse with row, column and box masks]
    F -->|Dead end| D
    F -->|Grid filled| G[Save solved grid]
    G --> H[Shuffle cells or rotational pairs]
    H --> I{Batch removal enabled?}
    I -->|Yes| J[Remove up to eight clues]
    J --> K{Exactly one solution?}
    K -->|Yes| L[Keep batch]
    K -->|No| M[Restore batch, try cells individually]
    I -->|No| M
    M --> N{Removal stays unique?}
    N -->|No| H
    N -->|Yes| O[Keep removal]
    L --> P[Rate logical difficulty]
    O --> P
    P -->|Requested tier reached| Q[Return puzzle and solution]
    P -->|Not reached, clues remain| H
    P -->|Removal limit reached| R[Try another seeded grid]
```

### Rate logical difficulty

The rater starts with naked singles and repeatedly applies the next available technique up to the requested tier. It records the hardest technique needed to finish the board. The tiers in this implementation are:

| Difficulty | Techniques introduced       | Clues |
| ---------- | --------------------------- | ----: |
| Beginner   | Naked singles               | 40–50 |
| Easy       | Hidden singles              | 34–42 |
| Medium     | Locked candidates and pairs | 28–36 |
| Hard       | Triples and X-Wing          | 24–32 |
| Expert     | XY-Wing and Swordfish       | 22–30 |

Beginner puzzles must solve using naked singles. Easy adds hidden singles, Medium adds locked candidates and pairs, Hard adds triples and X-Wing, and Expert adds XY-Wing and Swordfish. The displayed clue ranges are generator targets. A rated puzzle may finish within the configured minimum and maximum rather than exactly at its randomly selected target.

The generator uses established search and Sudoku-solving techniques. Its implementation is project code. Mulberry32 is the named component with a published author, [Tommy Ettinger](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c).

## Run locally

Install Bun and Node.js. Development was tested with Bun 1.4.5 and Node.js 26.

```sh
bun install
bun run dev
```

The WebAssembly binary is checked in. Only engine changes need Zig 0.17.1 and `bun run build:sudoku-wasm`.

## Check a release

```sh
bun run check
bun run lint
bun run test
bunx playwright-core install chromium
bun run test:browser
```

The browser suite builds the static site and checks offline use, mobile layouts, generation, saved books and exports. Run `bun run benchmark:sudoku` to compare seeded generation across worker counts.

## Sudoku benchmarks

These are single-run measurements from revision `d69aa4b` on Fedora 45 x86-64 (Linux 7.3.10), an Intel Core Ultra 7 258V with eight logical CPUs, Bun 1.4.5, Node.js 26.14.0, and Playwright 1.65.2. Timings vary with hardware, browser, and system load.

### Puzzle generation

```sh
bun install --frozen-lockfile
bunx playwright-core install chromium
bun run benchmark:sudoku
```

The script uses headless Chromium 159.0.8154.6, seed 321, the built-in difficulty presets, no clue symmetry, and a limit of 6,000 attempts per puzzle. Singles-only solving is disabled for all measured difficulties. The larger pool uses up to eight workers. For each Medium batch size, the script verifies that the puzzle and solution bytes match across pool sizes.

| Difficulty | Puzzles | Workers | Total (s) | Puzzles/s | First progress (ms) |
| ---------- | ------: | ------: | --------: | --------: | ------------------: |
| Medium     |      35 |       1 |     0.042 |       831 |                  10 |
| Medium     |      35 |       8 |     0.025 |     1,373 |                  13 |
| Medium     |     350 |       1 |     0.329 |     1,063 |                  10 |
| Medium     |     350 |       8 |     0.095 |     3,700 |                  11 |
| Medium     |   3,500 |       1 |     2.859 |     1,224 |                  10 |
| Medium     |   3,500 |       8 |     0.642 |     5,448 |                  15 |
| Hard       |      35 |       1 |     0.546 |        64 |                  73 |
| Hard       |     350 |       8 |     1.186 |       295 |                  80 |
| Expert     |     350 |       8 |     0.308 |     1,135 |                  49 |

The charts show Medium puzzle generation. Bars represent one worker, and the line represents eight workers.

```mermaid
xychart-beta
    title "Medium puzzle generation throughput"
    x-axis "Puzzles in batch" ["35", "350", "3500"]
    y-axis "Puzzles per second" 0 --> 6000
    bar [831, 1063, 1224]
    line [1373, 3700, 5448]
```

```mermaid
xychart-beta
    title "Time to first Medium generation progress"
    x-axis "Puzzles in batch" ["35", "350", "3500"]
    y-axis "Milliseconds" 0 --> 20
    bar [10, 10, 10]
    line [13, 11, 15]
```

Eight workers generated the 3,500-puzzle Medium batch about 4.5 times as fast. At 35 puzzles, eight workers finished 17 ms sooner, while one worker reported the first progress callback 3 ms sooner. A progress callback can report a batch of puzzles.

In a separate 350-board Medium measurement using consecutive seeds starting at 321, building solved boards took 8.6 ms, full puzzle generation took 267.7 ms, and rechecking uniqueness took 2.6 ms. All 350 puzzles passed the uniqueness check. Starting a worker and completing its first empty request took 6.5 ms. The next 100 empty requests averaged 0.016 ms per round trip.

### Preview rendering

```sh
bunx playwright-core install chromium firefox
bun run build
bun scripts/benchmark-preview.ts
```

The script generates a one-page Beginner book on Letter paper, then simulates keyboard zoom and pan in headless Chromium 159.0.8154.6 and Firefox 159.0. The desktop viewport is 1,366 × 900 CSS pixels at device scale factor 1. The narrow viewport is 390 × 844 CSS pixels at device scale factor 2. The table reports the 95th percentile of frame intervals over 72 zoom frames and 48 pan frames.

| Browser  | Viewport width (CSS px) | Preview descendants | Zoom p95 (ms) | Pan p95 (ms) |
| -------- | ----------------------: | ------------------: | ------------: | -----------: |
| Chromium |                   1,366 |                 123 |          16.9 |         17.0 |
| Chromium |                     390 |                 123 |          17.3 |         17.0 |
| Firefox  |                   1,366 |                 123 |          18.0 |         19.0 |
| Firefox  |                     390 |                 123 |          18.0 |         19.0 |

All four configurations passed the zoom, pan, and fit-after-resize checks. Initial zoom reached 3.09× the fitted width, maximum zoom reached 10.00×, and measured pan displacement was about 98.8 CSS pixels.

## Build and deploy

Run `bun run build` and serve the **build/** directory. Use `bun run preview` for a local production preview.

For Cloudflare Pages, use `main` as the production branch, `bun run build` as the build command and `build` as the output directory. The site is fully static. If you change domains, update the site URL in `src/lib/config/site.ts` and the sitemap link in `static/robots.txt`.

## License

[GNU AGPL-3.0-only](./LICENSE). Third-party notices are available in the app under **About**.
