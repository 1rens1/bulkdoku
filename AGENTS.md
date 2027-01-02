## Project Configuration

- **Language**: TypeScript
- **Package Manager**: bun
- **Add-ons**: prettier, eslint, vitest, tailwindcss, sveltekit-adapter, ai-tools

## Architecture

- The editor uses SvelteKit, Svelte 5, Tailwind CSS and Paraglide. The preview, print view and exports share page layout code in [src/lib/bulkdoku](./src/lib/bulkdoku).
- The [Sudoku engine](./src/lib/sudoku/wasm) is written in Zig and compiled to WebAssembly. The binary is tracked. Rebuild it with Zig 0.17.1 and `bun run build:sudoku-wasm` when changing engine code.
- The [worker pool](./src/lib/sudoku/pool.ts) schedules independently seeded jobs, validates results, preserves output order and rejects exact duplicate grids within a book. Keep reproducibility within each generator version in mind when changing the engine.
- Beginner, Easy and Medium use logical solves during clue selection. Hard and Expert count solutions during clue removal and stop at two. [The presets](./src/lib/sudoku/presets.ts) define clue ranges and difficulty techniques. The engine uses [Tommy Ettinger's Mulberry32](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c) for seeded randomness.

## Verification

Use the Bun and Node.js versions pinned in [CI](./.github/workflows/ci.yml).

```sh
bun run check
bun run lint
bun run test
bun run playwright-core install chromium
bun run test:browser
```

The browser suite builds the static site and checks offline use, mobile layouts, generation, saved books and exports. See the [benchmark report](./docs/benchmarks.md) for historical measurements and reproduction commands.

## Deployment

Cloudflare Pages builds `main` with `bun run build` and serves `build`. Set `PUBLIC_SITE_URL` to the deployment's canonical origin (`https://bulkdoku.pages.dev` for the official site). Local development falls back to the current request origin.

## Commits

- After completing a coherent change, suggest a concise Conventional Commit title and ask, for example: “Commit? `fix(web): keep page settings in sync`” Do this whenever a change is ready to commit; skip it for discussion-only work or incomplete changes.

---

You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available Svelte MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.
