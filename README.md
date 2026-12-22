# bulkdoku

Make printable Sudoku worksheets and folded puzzle books in your browser. Choose a difficulty, fit the puzzles to your paper, and generate up to **1,000 puzzle pages** at a time. No account or server-side generator is needed.

[Open bulkdoku](https://bulkdoku.pages.dev/) · [Report an issue](https://github.com/1rens1/bulkdoku/issues)

<img src="./page-details-preview.png" alt="Weekly Sudoku worksheet with a title, date, difficulty and 35 numbered-clue grids" width="390" />

## Make a book

1. Pick the page count, difficulty, paper size and orientation. Start with automatic spacing or set the grid yourself.
2. Adjust margins, fonts, colors and page details. For a folded booklet, check both reading order and print order in the preview.
3. Select **Generate**. Print directly, save a PDF or export PNG and SVG images. Multiple images download as a ZIP.

Save a profile to reuse your layout or export it as JSON to move it to another browser. The latest generated book stays in IndexedDB when available. Download a copy before clearing site data or changing devices.

The app works offline after the first successful cache installation. It supports English, Indonesian, Spanish, Brazilian Portuguese, French, German and Japanese.

## How it works

**SvelteKit, Svelte 5 and TypeScript** power the editor. Tailwind CSS styles the controls, Paraglide handles translations and a shared page layout drives the preview, print view and exports.

**Zig compiled to WebAssembly** generates a solved board and removes clues while checking for a unique solution. A logical solver grades each puzzle by the techniques it needs. Web Workers generate batches in parallel, and the app rejects exact duplicates within a batch.

| Difficulty | Techniques introduced       | Clues |
| ---------- | --------------------------- | ----: |
| Beginner   | Naked singles               | 40–50 |
| Easy       | Hidden singles              | 34–42 |
| Medium     | Locked candidates and pairs | 28–36 |
| Hard       | Triples and X-Wing          | 24–32 |
| Expert     | XY-Wing and Swordfish       | 22–30 |

## Run locally

Install Bun and Node.js. Development was tested with Bun 1.4.5 and Node.js 26.

```sh
bun install --frozen-lockfile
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

## Build and deploy

Run `bun run build` and serve the **build/** directory. Use `bun run preview` for a local production preview.

For Cloudflare Pages, use `main` as the production branch, `bun run build` as the build command and `build` as the output directory. The site is fully static. If you change domains, update the site URL in `src/lib/config/site.ts` and the sitemap link in `static/robots.txt`.

## License

[GNU AGPL-3.0-only](./LICENSE). Third-party notices are available in the app under **About**.
