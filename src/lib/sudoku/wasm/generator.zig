const g = @import("geometry.zig");
const counter = @import("counter.zig");
const rating = @import("rating.zig");
const Difficulty = rating.Difficulty;
const size = g.size;

pub const Options = struct {
    min: usize,
    max: usize,
    rotational: bool,
    singles: bool,
    difficulty: Difficulty,
};

pub const Random = struct {
    state: u32,

    pub fn next(self: *Random, max: usize) usize {
        // Mulberry32. The high word of the product is floor(random * max).
        self.state +%= 0x6d2b79f5;
        var value = (self.state ^ (self.state >> 15)) *% (self.state | 1);
        value ^= value +% ((value ^ (value >> 7)) *% (value | 61));
        value ^= value >> 14;
        return @intCast((@as(u64, value) * max) >> 32);
    }

    pub fn shuffle(self: *Random, cells: []u8) void {
        var remaining = cells.len;
        while (remaining > 1) {
            const index = self.next(remaining);
            remaining -= 1;
            const last = cells[remaining];
            cells[remaining] = cells[index];
            cells[index] = last;
        }
    }
};

const indices = indices: {
    var cells: g.Grid = undefined;
    for (&cells, 0..) |*cell, i| cell.* = @intCast(i);
    break :indices cells;
};

fn fill(cells: *g.Grid, masks: *g.Masks, order: *const g.Grid, random: *Random) bool {
    var best: ?u8 = null;
    var choices: u32 = 0;
    var fewest: u32 = 10;
    for (order) |cell| {
        if (cells[cell] != 0) continue;
        const available = masks.available(g.unit_indices[cell]);
        const count = @popCount(available);
        if (count >= fewest) continue;
        if (count == 0) return false;
        best = cell;
        choices = available;
        fewest = count;
        if (count == 1) break;
    }
    const cell = best orelse return true;
    const units = g.unit_indices[cell];
    while (choices != 0) {
        const skip = random.next(@popCount(choices));
        var remaining = choices;
        for (0..skip) |_| remaining &= remaining - 1;
        const bit = g.firstBit(remaining);
        choices ^= bit;
        cells[cell] = @ctz(bit) + 1;
        masks.toggle(units, bit);
        if (fill(cells, masks, order, random)) return true;
        masks.toggle(units, bit);
        cells[cell] = 0;
    }
    return false;
}

pub fn solvedBoard(cells: *g.Grid, random: *Random) void {
    var masks: g.Masks = .{};
    var order = indices;
    cells.* = @splat(0);
    random.shuffle(&order);
    _ = fill(cells, &masks, &order, random);
}

pub fn removeClues(
    puzzle: *g.Grid,
    solution: *const g.Grid,
    options: Options,
    random: *Random,
    rater: *rating.Rater,
) usize {
    puzzle.* = solution.*;
    const target = options.min + random.next(options.max - options.min + 1);
    var order = indices;
    const groups = order[0..if (options.rotational) 41 else size];
    random.shuffle(groups);
    const difficulty = options.difficulty;
    const singles = options.singles or difficulty == .beginner;
    const minimum = if (difficulty != .ungraded and !singles) options.min else target;
    const rating_start = if (difficulty == .hard or difficulty == .expert) options.max else target;
    const batch = !options.rotational and !singles and difficulty != .ungraded;
    var paused_until: usize = 0;
    var clues: usize = size;
    var rated_at: usize = 0;
    var accepted: g.Grid = undefined;
    var accepted_count: usize = 0;
    var index: usize = 0;

    while (index < groups.len) : (index += 1) {
        if (batch and clues > rating_start and index >= paused_until) {
            const count = @min(8, clues - rating_start, groups.len - index);
            const chunk = groups[index .. index + count];
            for (chunk) |cell| puzzle[cell] = 0;
            // A unique subset proves all intermediate boards are unique.
            if (counter.count(puzzle, 2) == 1) {
                clues -= count;
                if (difficulty == .hard) {
                    @memcpy(accepted[accepted_count..][0..count], chunk);
                    accepted_count += count;
                }
                index += count - 1;
                if (clues == rating_start) {
                    if (rater.rate(puzzle, difficulty) == difficulty) return clues;
                    rated_at = clues;
                }
                continue;
            }
            for (chunk) |cell| puzzle[cell] = solution[cell];
            paused_until = index + count;
        }

        const cell = groups[index];
        if (options.rotational and cell == 40 and minimum == target and target % 2 == 1) continue;
        const other = if (options.rotational) 80 - cell else cell;
        const count: usize = if (cell == other) 1 else 2;
        if (clues - count < minimum) continue;
        puzzle[cell] = 0;
        puzzle[other] = 0;
        const unique = if (count == 1)
            counter.uniqueAfterRemoving(puzzle, cell, solution[cell])
        else
            counter.count(puzzle, 2) == 1;
        if (!unique or (singles and rater.rate(puzzle, .beginner) != .beginner)) {
            puzzle[cell] = solution[cell];
            puzzle[other] = solution[other];
            continue;
        }

        clues -= count;
        if (difficulty == .hard) {
            accepted[accepted_count] = cell;
            accepted_count += 1;
        }
        if (clues > rating_start) continue;
        if (difficulty == .ungraded or singles or rater.rate(puzzle, difficulty) == difficulty)
            return clues;
        rated_at = clues;
    }

    if (clues > options.max) return 0;
    if (rated_at != clues and
        (difficulty == .ungraded or singles or rater.rate(puzzle, difficulty) == difficulty))
        return clues;
    if (difficulty == .hard) {
        // Reinstating a group preserves uniqueness and can change the logical rating.
        random.shuffle(accepted[0..accepted_count]);
        for (accepted[0..@min(accepted_count, 8)]) |cell| {
            const other = if (options.rotational) 80 - cell else cell;
            const restored_count = clues + @as(usize, if (cell == other) 1 else 2);
            if (restored_count > options.max) continue;
            puzzle[cell] = solution[cell];
            puzzle[other] = solution[other];
            if (rater.rate(puzzle, difficulty) == difficulty) return restored_count;
            puzzle[cell] = 0;
            puzzle[other] = 0;
        }
    }
    return 0;
}
