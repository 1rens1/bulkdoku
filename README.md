# bulkdoku

Blazingly fast, customizable, browser-only bulk generator for printable Sudoku puzzles.

## Sudoku generation

Bulkdoku runs in the browser. It fits puzzles to the selected paper size by
default. You can choose a density preset or set your own grid and puzzle count,
then export single pages or a folded booklet.
Each book supports up to 1,000 puzzle pages and 35,000 puzzles.
The Zig engine generates solved grids, removes clues, verifies uniqueness, and
rates the puzzles in WebAssembly. TypeScript manages scheduling, cancellation,
and the UI. The same engine runs in Web Workers and locally. The API supports
rotational clue symmetry, a fixed seed, and an explicit worker count. Batches
reject exact duplicate puzzles.

Difficulty is the hardest deduction used by the logical solver. The solver
starts with the simplest technique after every deduction. A puzzle that stalls
has no rating and cannot be selected for a rated batch. Clue ranges are separate
density bounds.

| Difficulty | Additional techniques                     | Clues |
| ---------- | ----------------------------------------- | ----: |
| Beginner   | Naked singles                             | 40–50 |
| Easy       | Hidden singles                            | 34–42 |
| Medium     | Locked candidates, naked and hidden pairs | 28–36 |
| Hard       | Naked and hidden triples, X-Wing          | 24–32 |
| Expert     | XY-Wing, Swordfish                        | 22–30 |

## Checks and benchmarks

Run `bun run check` and `bun run test` for type checks and unit tests. Install
the test browser with `bunx playwright-core install chromium`, then run
`bun run test:browser` to test the static build.

Run `bun run benchmark:sudoku` to measure generation stages and compare
throughput at different worker counts in Chromium. The benchmark uses
seed 321 and checks that each worker count produces byte-identical ordered
puzzles and solutions.

For rated puzzles without symmetry or a singles-only requirement, the
generator checks chunks of removals above the rating window. If the remaining
board has one solution, intermediate boards have a superset of its clues and
share the same unique solution. A failed chunk is restored and checked one clue
at a time. After removing a single clue, the engine checks only for solutions
with a different digit in that cell. The previous board already proved the
original digit leads to exactly one solution.

### Full Zig engine benchmark

Median elapsed generation time across three interleaved runs in Chromium 159
on a Linux desktop with an Intel Core Ultra 7 258V. All runs used seed 321,
included worker startup and result transfer, and returned identical ordered
puzzles and solutions. The previous app used Zig for solution counts and
TypeScript for the remaining generation stages.

| Difficulty | Puzzles | Workers | Previous engine | Full Zig engine |
| ---------- | ------: | ------: | --------------: | --------------: |
| Hard       |      35 |       1 |        1,182 ms |          838 ms |
| Hard       |     350 |       8 |        2,774 ms |        1,726 ms |
| Expert     |     350 |       8 |          727 ms |          432 ms |
| Medium     |   3,500 |       8 |        1,297 ms |          942 ms |
| Beginner   |     350 |       8 |           66 ms |           50 ms |

WebAssembly must be enabled in the browser. The module is bundled with the
app, so normal builds use the checked-in binary. To rebuild it from source,
run `bun run build:sudoku-wasm` with Zig 0.17.1.
