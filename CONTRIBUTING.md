# Contributing to bulkdoku

## Report a bug

Search [open and closed issues](https://github.com/1rens1/bulkdoku/issues?q=is%3Aissue) for the same problem. If you find one, add any details that help reproduce it. Otherwise, [open an issue](https://github.com/1rens1/bulkdoku/issues/new) and include:

- The steps to reproduce the problem, what you expected and what happened.
- Your browser and version, operating system, and whether the problem happens on the hosted site or a local checkout.
- Relevant settings, such as language, paper size, difficulty, layout, or export format. Include a screenshot or sanitized profile export if it helps reproduce the issue.

## Suggest an improvement

Share suggestions, ideas, and feature requests in [GitHub Discussions](https://github.com/1rens1/bulkdoku/discussions). Describe what you are trying to do and what would improve the workflow. Examples and mockups are welcome. Discuss the scope of substantial features before implementing them.

## Set up a local checkout

Fork the repository if you need a place to publish your branch. Clone your fork or the repository, then create a branch from the current default branch. Install Bun and Node.js. The versions used for development are listed in the [README](./README.md#run-locally).

```sh
bun install
bun run dev
```

Open the URL printed by the dev server. The browser uses the checked-in Sudoku WebAssembly binary. For engine changes, install Zig 0.17.1, run `bun run build:sudoku-wasm`, and include the rebuilt binary with the source changes.

## Verify your change

For code changes, run the project checks from the repository root:

```sh
bun run check
bun run lint
bun run test
```

For changes to browser behavior, run the browser suite. It builds the static site and exercises generation, exports, saved books, mobile layouts and offline use.

```sh
bunx playwright-core install chromium
bun run test:browser
```

Exercise the affected workflow in the app as well. For layout changes, compare the preview with the relevant print or export output. For translated text, check the affected locale in the app. For documentation changes, verify local links and image paths and inspect the rendered Markdown if available.

## Open a pull request

Pull requests are welcome for fixes, translations, documentation, and features.

1. Keep the change focused. Use a short Conventional Commit title such as `fix(web): preserve booklet margins`.
2. Push your branch and open a pull request against the project's default branch. Link any related issue or discussion.
3. Explain what changed, how to reproduce or review it, and which checks you ran. Include screenshots for visible changes when they help reviewers compare the result.
4. Respond to review comments and rerun the checks affected by any follow-up changes.

Keep README screenshots in [`docs/assets`](./docs/assets/) and reference them with repository-relative paths.
