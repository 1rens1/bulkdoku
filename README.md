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

The browser suite builds the static site and checks offline use, mobile layouts, generation, saved books and exports.

## Sudoku benchmarks

Over 100 runs, generating 3,500 Medium puzzles took **2.617 s with one worker** and **0.543 s with eight workers** on average. Eight workers completed the batch **4.8× faster**.

<!-- Mermaid uses separate slots for the bars and labels. The CSS hides spacer bars and places each series beside its batch label. -->

```mermaid
---
config:
  themeCSS: |
    .plot rect:not(:nth-of-type(5n + 2)) { visibility: hidden; }
    .plot rect { transform-box: fill-box; }
    .bar-plot-0 rect { transform: translateX(-157.5%); }
    .bar-plot-1 rect { transform: translateX(-52.5%); }
    .bar-plot-2 rect { transform: translateX(52.5%); }
    .bar-plot-3 rect { transform: translateX(157.5%); }
  xyChart:
    width: 840
    xAxis:
      labelFontSize: 14
---
xychart-beta
    title "Medium puzzle generation throughput"
    x-axis "Puzzles in batch" ["⁣", "35", "⁣⁣", "⁣⁣⁣", "⁣⁣⁣⁣", "⁣⁣⁣⁣⁣", "350", "⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣⁣⁣", "3,500", "⁣⁣⁣⁣⁣⁣⁣⁣⁣⁣"]
    y-axis "Mean puzzles per second" 0 --> 7000
    bar "1 worker" [0, 931, 0, 0, 0, 0, 1239, 0, 0, 0, 0, 1338, 0]
    bar "2 workers" [0, 879, 0, 0, 0, 0, 1303, 0, 0, 0, 0, 1471, 0]
    bar "4 workers" [0, 1009, 0, 0, 0, 0, 2132, 0, 0, 0, 0, 2497, 0]
    bar "8 workers" [0, 1518, 0, 0, 0, 0, 5063, 0, 0, 0, 0, 6445, 0]
```

```mermaid
---
config:
  themeCSS: |
    .plot rect:not(:nth-of-type(5n + 2)) { visibility: hidden; }
    .plot rect { transform-box: fill-box; }
    .bar-plot-0 rect { transform: translateX(-157.5%); }
    .bar-plot-1 rect { transform: translateX(-52.5%); }
    .bar-plot-2 rect { transform: translateX(52.5%); }
    .bar-plot-3 rect { transform: translateX(157.5%); }
  xyChart:
    width: 840
    xAxis:
      labelFontSize: 14
---
xychart-beta
    title "Time to first Medium generation progress"
    x-axis "Puzzles in batch" ["⁣", "35", "⁣⁣", "⁣⁣⁣", "⁣⁣⁣⁣", "⁣⁣⁣⁣⁣", "350", "⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣⁣", "⁣⁣⁣⁣⁣⁣⁣⁣⁣", "3,500", "⁣⁣⁣⁣⁣⁣⁣⁣⁣⁣"]
    y-axis "Mean milliseconds" 0 --> 20
    bar "1 worker" [0, 8.2, 0, 0, 0, 0, 7.6, 0, 0, 0, 0, 8.4, 0]
    bar "2 workers" [0, 12.7, 0, 0, 0, 0, 13.8, 0, 0, 0, 0, 11.6, 0]
    bar "4 workers" [0, 16.9, 0, 0, 0, 0, 14.9, 0, 0, 0, 0, 16.3, 0]
    bar "8 workers" [0, 11.9, 0, 0, 0, 0, 11.0, 0, 0, 0, 0, 11.4, 0]
```

See [benchmark details](./docs/benchmarks.md) for the full averages, settings, and reproduction commands.

## Build and deploy

Run `bun run build` and serve the **build/** directory. Use `bun run preview` for a local production preview.

For Cloudflare Pages, use `main` as the production branch, `bun run build` as the build command and `build` as the output directory. The site is fully static. If you change domains, update the site URL in `src/lib/config/site.ts` and the sitemap link in `static/robots.txt`.

## License

[GNU AGPL-3.0-only](./LICENSE). Third-party notices are available in the app under **About**.
