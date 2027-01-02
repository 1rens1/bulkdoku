<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/lib/assets/brand/logotype-dark.svg" />
    <img src="src/lib/assets/brand/logotype.svg" alt="bulkdoku" width="226" />
  </picture>
</p>

<p align="center">Make printable Sudoku worksheets and booklets in your browser.</p>

<p align="center"><a href="https://bulkdoku.pages.dev">Open bulkdoku</a></p>

<p align="center">
  <a href="https://bulkdoku.pages.dev"><img src="https://img.shields.io/website?url=https%3A%2F%2Fbulkdoku.pages.dev&label=live%20site" alt="Live site status" /></a>
  <a href="https://github.com/1rens1/bulkdoku/stargazers"><img src="https://img.shields.io/github/stars/1rens1/bulkdoku?style=flat&label=GitHub%20stars" alt="GitHub stars" /></a>
  <a href="https://github.com/1rens1/bulkdoku/commits/main"><img src="https://img.shields.io/github/last-commit/1rens1/bulkdoku?label=last%20updated" alt="Last commit" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--only-blue" alt="AGPL-3.0-only license" /></a>
</p>

https://github.com/user-attachments/assets/8b14bbfd-cacd-4eff-ad8d-9554e6c06c5a

Customize puzzle difficulty, page layout and print order for folded booklets. Save reusable layout profiles, print directly, or export as PDF, PNG or SVG. The app works offline once it has cached its files.

## Stack

**SvelteKit, Svelte 5 and TypeScript** power the editor. Tailwind CSS styles the controls, Paraglide handles translations, and the preview, print view and exports share one layout engine. The Sudoku engine is written in **Zig**, compiled to **WebAssembly**, and runs in parallel across Web Workers.

## How puzzle generation works

- **Build a solved grid.** Seeded backtracking fills the cell with the fewest legal digits first. Row, column and box bitmasks track candidates, while Mulberry32 makes random choices reproducible within a generator version.
- **Choose clues and verify uniqueness.** Beginner through Medium use logical deductions to guide clue selection. Hard and Expert propagate forced singles and count solutions during clue removal, stopping as soon as a second solution is found. Rotational symmetry pairs opposite cells when adding or removing clues.
- **Rate difficulty.** The rater tracks the hardest technique needed to solve a puzzle, from naked singles through X-Wing and Swordfish. The worker pool preserves puzzle order and rejects duplicate grids within a book.

<details>
<summary>View the puzzle generation flowchart</summary>

```mermaid
flowchart TD
    A[Build a solved grid from a seed] --> B{Difficulty preset}
    B -->|Beginner, Easy or Medium| C[Start with a partial grid]
    C --> D[Add clues until logic solves the grid]
    D --> E[Try clue removals and keep logically solvable results]
    B -->|Hard or Expert| F[Try removing clues from the solved grid]
    F --> G[Keep removals that leave exactly one solution]
    E --> H{Rating and clue range match?}
    G --> H
    H -->|Yes| I[Return puzzle and solution]
    H -->|No| J[Try another clue layout or solved grid]
```

</details>

## Sudoku benchmarks

In 100 runs on revision `efbe6be`, generating 3,500 Medium puzzles took **1.445 s with one worker** and **0.358 s with eight workers** on average. Eight workers completed the batch **4.0× faster**.

Each line represents a batch size.

```mermaid
xychart-beta
    title "Medium puzzle generation throughput"
    x-axis "Workers" ["1", "2", "4", "8"]
    y-axis "Mean puzzles per second" 0 --> 10000
    line "35 puzzles" [1272, 1856, 2164, 1501]
    line "350 puzzles" [2169, 3668, 5429, 6659]
    line "3,500 puzzles" [2423, 4261, 6845, 9768]
```

```mermaid
xychart-beta
    title "Time to first Medium generation progress"
    x-axis "Workers" ["1", "2", "4", "8"]
    y-axis "Mean milliseconds" 0 --> 20
    line "35 puzzles" [10.7, 10.2, 11.3, 14.0]
    line "350 puzzles" [9.9, 10.0, 11.8, 14.4]
    line "3,500 puzzles" [10.8, 10.1, 12.2, 15.5]
```

See the [benchmark report](./docs/benchmarks.md) for the full averages, settings, preview timings and reproduction commands.

## Run locally

Install Bun and Node.js, then start the development server.

```sh
bun install
bun run dev
```

To self-host, run `PUBLIC_SITE_URL=https://your-domain.example bun run build` and serve the static `build/` directory.

## Contribute

Report reproducible bugs in [GitHub Issues](https://github.com/1rens1/bulkdoku/issues). Share suggestions, ideas, and feature requests in [GitHub Discussions](https://github.com/1rens1/bulkdoku/discussions).

Pull requests are welcome for fixes, translations, documentation, and features. Discuss substantial features before opening a PR. See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, checks, and pull request guidance.

## Desktop and mobile

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme-device-mockup-dark.png" />
    <img src="./docs/assets/readme-device-mockup-light.png" alt="The bulkdoku editor and Sudoku preview on desktop and mobile" width="900" />
  </picture>
</p>

## License

[GNU AGPL-3.0-only](./LICENSE). Third-party notices are available in the app under **About**.
