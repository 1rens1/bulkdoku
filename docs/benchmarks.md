# Benchmarks

## Puzzle generation

Results are arithmetic means from 100 sequential runs of the generation benchmark on revision `efbe6be`, using headless Chromium 159.0.8154.6. Each run starts a fresh browser. Timings vary with browser, hardware, and system load.

The script uses seed 321, the built-in difficulty presets, no clue symmetry, and a limit of 6,000 attempts per puzzle. Singles-only solving is disabled for all measured difficulties. For each Medium batch size, the script verifies that puzzle and solution bytes match across worker counts.

```sh
bun install --frozen-lockfile
bunx playwright-core install chromium
mkdir -p benchmark-logs
for run in $(seq 1 100); do
  bun run benchmark:sudoku > "benchmark-logs/$run.log" 2>&1 || break
done
```

The frozen install uses the dependency versions in `bun.lock` and fails if the manifest requires a lockfile update.

### Worker scaling

For large batches (350–3,500 puzzles), adding workers scales throughput up to 8 workers — reaching **9,768 puzzles/s** (**4.0× faster** than 1 worker). On tiny batches (35 puzzles), worker startup overhead offsets the gain past 4 workers.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/benchmark-worker-scaling-dark.svg" />
    <img src="./assets/benchmark-worker-scaling-light.svg" alt="Medium puzzle generation throughput and time to first progress across 1, 2, 4, and 8 workers" width="880" />
  </picture>
</p>

Throughput is averaged per run. Total and first progress measure wall-clock time. A progress callback can report a batch of puzzles. SD is the sample standard deviation of total time.

| Difficulty | Puzzles | Workers | Mean total (s) | Total SD (s) | Mean puzzles/s | Mean first progress (ms) |
| ---------- | ------: | ------: | -------------: | -----------: | -------------: | -----------------------: |
| Medium     |      35 |       1 |          0.028 |        0.002 |          1,272 |                     10.7 |
| Medium     |      35 |       2 |          0.019 |        0.001 |          1,856 |                     10.2 |
| Medium     |      35 |       4 |          0.016 |        0.001 |          2,164 |                     11.3 |
| Medium     |      35 |       8 |          0.023 |        0.002 |          1,501 |                     14.0 |
| Medium     |     350 |       1 |          0.162 |        0.009 |          2,169 |                      9.9 |
| Medium     |     350 |       2 |          0.096 |        0.006 |          3,668 |                     10.0 |
| Medium     |     350 |       4 |          0.065 |        0.003 |          5,429 |                     11.8 |
| Medium     |     350 |       8 |          0.053 |        0.003 |          6,659 |                     14.4 |
| Medium     |   3,500 |       1 |          1.445 |        0.034 |          2,423 |                     10.8 |
| Medium     |   3,500 |       2 |          0.822 |        0.021 |          4,261 |                     10.1 |
| Medium     |   3,500 |       4 |          0.512 |        0.011 |          6,845 |                     12.2 |
| Medium     |   3,500 |       8 |          0.358 |        0.008 |          9,768 |                     15.5 |
| Hard       |      35 |       1 |          0.513 |        0.009 |             68 |                     69.7 |
| Hard       |     350 |       8 |          1.121 |        0.029 |            313 |                     92.5 |
| Expert     |     350 |       8 |          0.281 |        0.009 |          1,245 |                     40.1 |

In the separate 350-board Medium micro-check (consecutive seeds starting at 321):

- **Solved boards:** 9.7 ms total (`27.7 µs/board`)
- **Full puzzle generation:** 145.0 ms total (`414 µs/board`)
- **Uniqueness recheck:** 3.0 ms total (`8.6 µs/board`) — every puzzle passed
- **Worker overhead:** 6.7 ms to start a worker and complete its first empty request; 0.018 ms per empty round trip after that

### Puzzle settings (small batches)

Each configuration generated 35 puzzles per batch for 100 trials. Beginner uses singles-only solving. Both difficulties were tested with and without 180° rotational clue symmetry. The browser stays open across trials, and the starting worker count rotates across trials. Output matched across worker counts on every trial.

```sh
bun run benchmark:sudoku --configurations
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/benchmark-configurations-dark.svg" />
    <img src="./assets/benchmark-configurations-light.svg" alt="35-puzzle batch time for Beginner and Medium with and without rotational symmetry across 1, 2, 4, and 8 workers" width="760" />
  </picture>
</p>

| Difficulty | Singles only | Symmetry   | 1 worker (ms) | 2 workers (ms) | 4 workers (ms) | 8 workers (ms) |
| ---------- | ------------ | ---------- | ------------: | -------------: | -------------: | -------------: |
| Beginner   | Yes          | None       |          8.51 |           8.37 |          10.38 |          15.92 |
| Beginner   | Yes          | Rotational |          8.48 |           8.43 |          10.61 |          16.21 |
| Medium     | No           | None       |         29.77 |          19.83 |          15.52 |          21.46 |
| Medium     | No           | Rotational |         36.00 |          22.42 |          19.16 |          21.51 |

### Where generation time goes

These figures come from a separate native Zig (`-O ReleaseFast`) instrumentation run over the same 350 seeds starting at 321, with no clue symmetry and a limit of 6,000 attempts per puzzle. Per-call `clock_gettime` overhead (`11.0 ns`) is calibrated and subtracted. Absolute times are lower than WebAssembly in a browser, while time shares and call counts reflect the engine's actual work per step.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/benchmark-step-breakdown-dark.svg" />
    <img src="./assets/benchmark-step-breakdown-light.svg" alt="100% stacked bar chart of step shares split by algorithm path alongside log-scale time per puzzle" width="900" />
  </picture>
</p>

- **Logical walk (Beginner–Medium):** Backtracking cost stays nearly flat (`10.7–12.1 µs/puzzle`), while logical rating grows **156×** from Beginner (`1.9 µs`) to Medium (`293 µs`).
- **Solution counting (Hard–Expert):** Single-cell and batch uniqueness checks account for **68.7%** of Hard and **81.9%** of Expert runtime.
- **Shuffling** stays negligible across every preset (**0.1%–2.1%** of total time).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/benchmark-attempts-dark.svg" />
    <img src="./assets/benchmark-attempts-light.svg" alt="Average solved grids tried per puzzle and cost per single attempt across all five difficulties" width="880" />
  </picture>
</p>

Hard takes **4.1× longer** than Expert per puzzle (`11.9 ms` vs `2.90 ms`), yet each attempt costs almost the same (`181 µs` vs `193 µs`). The difference comes from retrying **4.4× more solved grids** (`65.6` vs `15.0`) to land inside Hard's rating band.

#### Per-puzzle step timings (native Zig)

| Difficulty | Time / puzzle | Time / attempt | Backtracking | Shuffling | Add clue | Logical rating | Batch count | Single-cell check |   Other |
| ---------- | ------------: | -------------: | -----------: | --------: | -------: | -------------: | ----------: | ----------------: | ------: |
| Beginner   |       12.9 µs |        12.9 µs |      10.7 µs |   0.17 µs |  0.05 µs |         1.9 µs |           — |                 — |  0.1 µs |
| Easy       |       42.4 µs |        42.0 µs |      10.9 µs |   0.89 µs |  0.16 µs |        29.7 µs |           — |                 — |  0.8 µs |
| Medium     |      312.1 µs |       255.8 µs |      12.1 µs |   2.60 µs |  0.46 µs |       293.3 µs |           — |                 — |  3.5 µs |
| Hard       |      11.91 ms |       181.4 µs |     668.1 µs |  23.34 µs |        — |        2.96 ms |    512.2 µs |           7.67 ms | 74.1 µs |
| Expert     |       2.90 ms |       193.2 µs |     148.6 µs |   3.57 µs |        — |       358.5 µs |    170.0 µs |           2.20 ms | 14.8 µs |

#### Average calls per puzzle

| Difficulty | Attempts | Shuffles | Backtrack calls | Walk restores | Add clue calls | Rating calls | Batch count calls | Single-cell checks |
| ---------- | -------: | -------: | --------------: | ------------: | -------------: | -----------: | ----------------: | -----------------: |
| Beginner   |     1.00 |      2.0 |            86.5 |           0.0 |            0.7 |          1.7 |               0.0 |                0.0 |
| Easy       |     1.01 |      9.2 |            87.2 |           3.6 |            2.2 |         23.2 |               0.0 |                0.0 |
| Medium     |     1.22 |     28.5 |           105.1 |          13.1 |            5.6 |        122.5 |               0.0 |                0.0 |
| Hard       |    65.63 |    196.3 |         5,628.5 |           0.0 |            0.0 |      1,067.1 |             534.6 |            2,591.7 |
| Expert     |    14.99 |     30.0 |         1,284.4 |           0.0 |            0.0 |         96.3 |             136.0 |              630.8 |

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
