# Benchmarks

## Puzzle generation

Results are arithmetic means from 100 sequential runs of the generation benchmark on revision `d69aa4b`, using headless Chromium 159.0.8154.6. Each run starts a fresh browser. Timings vary with browser, hardware, and system load.

The script uses seed 321, the built-in difficulty presets, no clue symmetry, and a limit of 6,000 attempts per puzzle. Singles-only solving is disabled for all measured difficulties. For each Medium batch size, the script verifies that puzzle and solution bytes match across worker counts. The 2- and 4-worker results come from a separate 100-run pass with the same Medium workloads.

```sh
bun install --frozen-lockfile
bunx playwright-core install chromium
mkdir -p benchmark-logs
for run in $(seq 1 100); do
  bun run benchmark:sudoku > "benchmark-logs/$run.log" 2>&1 || break
done
```

The frozen install uses the dependency versions in `bun.lock` and fails if the manifest requires a lockfile update.

Throughput is averaged per run. Total and first progress measure wall-clock time. A progress callback can report a batch of puzzles. SD is the sample standard deviation of total time.

| Difficulty | Puzzles | Workers | Mean total (s) | Total SD (s) | Mean puzzles/s | Mean first progress (ms) |
| ---------- | ------: | ------: | -------------: | -----------: | -------------: | -----------------------: |
| Medium     |      35 |       1 |          0.038 |        0.002 |            931 |                      8.2 |
| Medium     |      35 |       2 |          0.041 |        0.007 |            879 |                     12.7 |
| Medium     |      35 |       4 |          0.036 |        0.006 |          1,009 |                     16.9 |
| Medium     |      35 |       8 |          0.023 |        0.003 |          1,518 |                     11.9 |
| Medium     |     350 |       1 |          0.283 |        0.010 |          1,239 |                      7.6 |
| Medium     |     350 |       2 |          0.270 |        0.019 |          1,303 |                     13.8 |
| Medium     |     350 |       4 |          0.166 |        0.016 |          2,132 |                     14.9 |
| Medium     |     350 |       8 |          0.069 |        0.003 |          5,063 |                     11.0 |
| Medium     |   3,500 |       1 |          2.617 |        0.051 |          1,338 |                      8.4 |
| Medium     |   3,500 |       2 |          2.386 |        0.124 |          1,471 |                     11.6 |
| Medium     |   3,500 |       4 |          1.407 |        0.087 |          2,497 |                     16.3 |
| Medium     |   3,500 |       8 |          0.543 |        0.017 |          6,445 |                     11.4 |
| Hard       |      35 |       1 |          0.512 |        0.012 |             68 |                     67.7 |
| Hard       |     350 |       8 |          1.069 |        0.046 |            328 |                     81.7 |
| Expert     |     350 |       8 |          0.250 |        0.013 |          1,404 |                     34.4 |

Each run also tests 350 Medium boards with consecutive seeds starting at 321. Building solved boards took 8.5 ms on average, full puzzle generation took 232.1 ms, and rechecking uniqueness took 2.6 ms. Every puzzle passed the uniqueness check. Starting a worker and completing its first empty request took 6.2 ms on average. The next 100 empty requests averaged 0.018 ms per round trip.

### Puzzle settings

Each configuration generated 35 puzzles per batch for 100 trials. Beginner uses singles-only solving. Both difficulties were tested with and without 180° rotational clue symmetry. The browser stays open across trials, and the starting worker count rotates across trials. Output matched across worker counts on every trial.

```sh
bun run benchmark:sudoku --configurations
```

| Difficulty | Singles only | Symmetry   | 1 worker (ms) | 2 workers (ms) | 4 workers (ms) | 8 workers (ms) |
| ---------- | ------------ | ---------- | ------------: | -------------: | -------------: | -------------: |
| Beginner   | Yes          | None       |          8.44 |           7.62 |           9.01 |          14.29 |
| Beginner   | Yes          | Rotational |          8.37 |           7.77 |           9.61 |          14.30 |
| Medium     | No           | None       |         42.10 |          25.46 |          18.00 |          20.55 |
| Medium     | No           | Rotational |         43.06 |          24.96 |          17.61 |          20.18 |

## Preview rendering

```sh
bunx playwright-core install chromium firefox
PUBLIC_SITE_URL=http://localhost:4173 bun run build
bun scripts/benchmark-preview.ts
```

These figures are from a separate single run. The script generates a one-page Beginner book on Letter paper, then simulates keyboard zoom and pan in headless Chromium 159.0.8154.6 and Firefox 159.0. The desktop viewport is 1,366 × 900 CSS pixels at device scale factor 1. The narrow viewport is 390 × 844 CSS pixels at device scale factor 2. The table reports the 95th percentile of frame intervals over 72 zoom frames and 48 pan frames.

| Browser  | Viewport width (CSS px) | Preview descendants | Zoom p95 (ms) | Pan p95 (ms) |
| -------- | ----------------------: | ------------------: | ------------: | -----------: |
| Chromium |                   1,366 |                 123 |          16.9 |         17.0 |
| Chromium |                     390 |                 123 |          17.3 |         17.0 |
| Firefox  |                   1,366 |                 123 |          18.0 |         19.0 |
| Firefox  |                     390 |                 123 |          18.0 |         19.0 |

All four configurations passed the zoom, pan, and fit-after-resize checks. Initial zoom reached 3.09× the fitted width, maximum zoom reached 10.00×, and measured pan displacement was about 98.8 CSS pixels.
