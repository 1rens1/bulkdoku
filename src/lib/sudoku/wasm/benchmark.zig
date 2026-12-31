// Medium, no symmetry. A lane advances until it needs a uniqueness decision.
// CPU and WebGPU consume the same requests, including the single-removal shortcut.
const g = @import("geometry.zig");
const gen = @import("generator.zig");
const counter = @import("counter.zig");
const rating = @import("rating.zig");
const Grid = g.Grid;
const Method = enum(u32) { original, reuse, additive, unavoidable, exact, sat, strategy, bank, pattern, repair, walk };
fn logicalRemoval() bool {
    return method == .repair or method == .walk;
}
const capacity = 4096;
const options = gen.Options{ .min = 28, .max = 36, .rotational = false, .singles = false, .difficulty = .medium };
var rater: rating.Rater = undefined;
var method: Method = .original;
var lanes: [capacity]Lane = undefined;
var requests: [capacity][21]u32 = undefined;
var answers: [capacity]u32 = undefined;
var output: [capacity][2]Grid = undefined;
var bank: [64][2]Grid = undefined;
var gpu = false;
var checks: u32 = 0;
var attempts: u32 = 0;
var fallbacks: u32 = 0;

fn shuffleGrid(grid: *Grid, random: *gen.Random) void {
    var digits = [_]u8{ 1, 2, 3, 4, 5, 6, 7, 8, 9 };
    random.shuffle(&digits);
    for (grid, 0..) |*d, i| d.* = digits[(i / 9 * 3 + i / 27 + i % 9) % 9];
}

// A rectangle spanning two boxes with alternating digits admits a second
// solution if all four corners are removed.
fn rectangle(p: *const Grid, s: *const Grid, cell: usize) bool {
    const row = cell / 9;
    const col = cell % 9;
    for (0..9) |r| {
        if (r == row or p[r * 9 + col] != 0) continue;
        for (0..9) |c| {
            if (c == col or (r / 3 == row / 3) == (c / 3 == col / 3)) continue;
            if (p[row * 9 + c] == 0 and p[r * 9 + c] == 0 and s[cell] == s[r * 9 + c] and s[row * 9 + c] == s[r * 9 + col]) return true;
        }
    }
    return false;
}

const Lane = struct {
    random: gen.Random,
    puzzle: Grid = undefined,
    solution: Grid = undefined,
    order: Grid = undefined,
    index: usize = 0,
    clues: usize = 0,
    target: usize = 0,
    paused: usize = 0,
    width: usize = 0,
    tries: usize = 0,
    moves: usize = 0,
    assumptions: g.Masks = .{},
    done: bool = false,

    fn start(self: *Lane) void {
        attempts += 1;
        if (self.tries >= 6000) @trap();
        if (method == .pattern) {
            shuffleGrid(&self.solution, &self.random);
        } else if (method != .reuse or self.tries % 16 == 0) {
            gen.solvedBoard(&self.solution, &self.random);
        }
        self.moves = 0;
        self.width = 0;
        self.tries += 1;
        self.target = 28 + self.random.next(9);
        for (&self.order, 0..) |*d, i| d.* = @intCast(i);
        self.random.shuffle(&self.order);
        self.index = 0;
        self.paused = 0;
        self.puzzle = self.solution;
        self.clues = 81;
        if (method == .sat) self.assumptions.units = @splat(g.full);
        if (method == .additive or method == .strategy or logicalRemoval()) {
            self.clues = 28;
            self.puzzle = @splat(0);
            for (self.order[0..28]) |c| self.puzzle[c] = self.solution[c];
        }
    }

    fn advance(self: *Lane) bool {
        while (!self.done) {
            if (logicalRemoval()) {
                if (self.width != 0) {
                    while (self.index < 81 and self.puzzle[self.order[self.index]] == 0) self.index += 1;
                    if (self.index == 81 or self.clues == 28) {
                        // Move to a nearby clue layout while keeping a solvable
                        // starting point. Bound the walk before changing grids.
                        if (method == .walk and self.moves < 24) {
                            self.moves += 1;
                            self.random.shuffle(&self.order);
                            for (self.order) |cell| {
                                if (self.clues >= 32) break;
                                if (self.puzzle[cell] != 0) continue;
                                self.puzzle[cell] = self.solution[cell];
                                self.clues += 1;
                            }
                            self.random.shuffle(&self.order);
                            self.index = 0;
                        } else self.start();
                        continue;
                    }
                    self.puzzle[self.order[self.index]] = 0;
                    self.clues -= 1;
                }
                if (gpu) return true;
                self.apply(false);
                continue;
            }
            if (method == .additive or method == .strategy) {
                if (method == .additive or gpu) return true;
                // A complete logical solve proves uniqueness.
                self.apply(false);
                continue;
            }
            if (self.index == 81 or self.clues == 28) {
                self.start();
                continue;
            }
            self.width = if (self.clues > self.target and self.index >= self.paused)
                @min(8, self.clues - self.target, 81 - self.index)
            else
                1;
            const chunk = self.order[self.index..][0..self.width];
            for (chunk) |cell| {
                self.puzzle[cell] = 0;
                if (method == .sat) self.assumptions.toggle(g.unit_indices[cell], g.bitAt(self.solution[cell] - 1));
            }
            if (method == .unavoidable) {
                for (chunk) |cell| {
                    if (rectangle(&self.puzzle, &self.solution, cell)) {
                        self.apply(false);
                        break;
                    }
                } else return true;
            } else return true;
        }
        return false;
    }

    fn add(self: *Lane) void {
        // Prefer a clue that the logical solver could not already infer.
        if (method == .additive) _ = rater.rate(&self.puzzle, .medium);
        var cell = self.order[self.clues];
        var best: u32 = 0;
        for (self.order) |c| {
            if (self.puzzle[c] != 0) continue;
            const choices = @popCount(rater.masks[c]);
            if (choices > best) {
                cell = c;
                best = choices;
            }
        }
        self.puzzle[cell] = self.solution[cell];
        self.clues += 1;
    }

    fn apply(self: *Lane, unique: bool) void {
        if (logicalRemoval()) {
            // Add unresolved clues until logic can finish, then try removing
            // the original givens. Restore each removal that stalls the rater.
            const level = if (unique) rating.Difficulty.beginner else rater.rate(&self.puzzle, .medium);
            if (level == .medium and self.clues <= 36) {
                self.done = true;
                return;
            }
            if (self.width == 0) {
                if (level == .ungraded) self.add() else self.width = 1;
            } else {
                if (level == .ungraded) {
                    const c = self.order[self.index];
                    self.puzzle[c] = self.solution[c];
                    self.clues += 1;
                }
                self.index += 1;
            }
            return;
        }
        if (method == .strategy) {
            const level = if (unique) rating.Difficulty.beginner else rater.rate(&self.puzzle, .medium);
            if (level == .medium) {
                self.done = true;
            } else if (level != .ungraded or self.clues == 36) {
                self.start();
            } else self.add();
            return;
        }
        if (method == .additive) {
            if (unique and rater.rate(&self.puzzle, .medium) == .medium) {
                self.done = true;
            } else if (unique or self.clues == 36) {
                self.start();
            } else self.add();
            return;
        }
        if (unique) {
            self.index += self.width;
            self.clues -= self.width;
            if (self.clues <= self.target and rater.rate(&self.puzzle, .medium) == .medium) self.done = true;
        } else {
            for (self.order[self.index..][0..self.width]) |c| {
                self.puzzle[c] = self.solution[c];
                if (method == .sat) self.assumptions.toggle(g.unit_indices[c], g.bitAt(self.solution[c] - 1));
            }
            if (self.width > 1) self.paused = self.index + self.width else self.index += 1;
        }
    }

    fn single(self: *Lane) bool {
        return self.width == 1 and method != .additive;
    }

    fn testUnique(self: *Lane) bool {
        if (method == .exact or method == .sat) return @import("benchmark-search.zig").unique(&self.puzzle, &self.solution, if (method == .sat) &self.assumptions else null);
        if (self.single()) {
            const c = self.order[self.index];
            return counter.uniqueAfterRemoving(&self.puzzle, c, self.solution[c]);
        }
        return counter.count(&self.puzzle, 2) == 1;
    }
};

export fn prepare() void {
    for (&bank, 0..) |*pair, i| {
        var random = gen.Random{ .state = @intCast(97831 + i) };
        while (true) {
            gen.solvedBoard(&pair[1], &random);
            if (gen.removeClues(&pair[0], &pair[1], options, &random, &rater) != 0) break;
        }
    }
}

export fn init(kind: u32, n: usize, seed: u32, use_gpu: bool) void {
    gpu = use_gpu;
    method = @fromBackingInt(@intCast(kind));
    checks = 0;
    attempts = 0;
    fallbacks = 0;
    for (lanes[0..n], 0..) |*lane, i| {
        lane.* = .{ .random = .{ .state = seed +% @as(u32, @intCast(i)) } };
        if (method == .bank) {
            // Enumerate permutations without replacement. Multiplication by a
            // number coprime to 9! permutes the ranks within each bank slot.
            const id = seed +% @as(u32, @intCast(i));
            const pair = bank[id % bank.len];
            var rank: usize = @intCast((@as(u64, id / bank.len) * 104729) % 362880);
            var digits = [_]u8{ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 };
            for (0..8) |k| {
                const remaining = 9 - k;
                const j = 1 + rank % remaining;
                rank /= remaining;
                const tmp = digits[remaining];
                digits[remaining] = digits[j];
                digits[j] = tmp;
            }
            if (gpu) {
                for (pair, 0..) |grid, j| {
                    for (grid, 0..) |d, k| bank_input[i][j * 81 + k] = d;
                }
                for (digits, 0..) |d, k| bank_input[i][162 + k] = d;
            } else for (pair, 0..) |grid, j| {
                for (grid, 0..) |d, k| output[i][j][k] = digits[d];
            }
            lane.done = true;
        } else lane.start();
    }
}

export fn cpu(n: usize) void {
    for (lanes[0..n], 0..) |*lane, i| {
        if (lane.done) continue;
        while (lane.advance()) {
            checks += 1;
            lane.apply(lane.testUnique());
        }
        output[i] = .{ lane.puzzle, lane.solution };
    }
}

var mapping: [capacity]usize = undefined;
export fn queue(n: usize) usize {
    var active: usize = 0;
    for (lanes[0..n], 0..) |*lane, i| {
        if (lane.done) continue;
        if (!lane.advance()) {
            output[i] = .{ lane.puzzle, lane.solution };
            continue;
        }
        mapping[active] = i;
        const request = &requests[active];
        request.* = @splat(0);
        for (lane.puzzle, 0..) |d, k| request[k / 4] |= @as(u32, d) << @intCast(8 * (k % 4));
        if (method == .sat) {
            // Pack each unit's nine assumption bits into three spare high nibbles.
            for (lane.assumptions.units, 0..) |mask, u| {
                for (0..3) |part| {
                    const k = u * 3 + part;
                    const bits = (mask >> @intCast(part * 3)) & 7;
                    request[k / 4] |= bits << @intCast(8 * (k % 4) + 4);
                }
            }
        }
        if (lane.single() and !logicalRemoval() and method != .exact and method != .sat) {
            const cell = lane.order[lane.index];
            request[20] |= (@as(u32, cell) + 1) << 8 | @as(u32, lane.solution[cell]) << 16;
        }
        active += 1;
    }
    checks += @intCast(active);
    return active;
}
export fn receive(n: usize) void {
    for (answers[0..n], mapping[0..n]) |a, i| {
        const lane = &lanes[i];
        if (a == 2) fallbacks += 1;
        lane.apply(if (a == 2) lane.testUnique() else a == 1);
        if (lane.done) output[i] = .{ lane.puzzle, lane.solution };
    }
}
export fn inputs() usize {
    return @intFromPtr(&requests);
}
export fn results() usize {
    return @intFromPtr(&answers);
}
export fn boards() usize {
    return @intFromPtr(&output);
}
export fn numChecks() u32 {
    return checks;
}
export fn numAttempts() u32 {
    return attempts;
}
export fn numFallbacks() u32 {
    return fallbacks;
}

var bank_input: [capacity][172]u8 = undefined;
export fn bankInputs() usize {
    return @intFromPtr(&bank_input);
}
export fn finishTail(n: usize) void {
    for (mapping[0..n]) |i| {
        const lane = &lanes[i];
        lane.apply(if (method == .strategy or logicalRemoval()) false else lane.testUnique());
        if (lane.done) output[i] = .{ lane.puzzle, lane.solution };
    }
    fallbacks += @intCast(n);
    gpu = false;
}
