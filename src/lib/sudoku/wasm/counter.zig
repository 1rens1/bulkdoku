const geometry = @import("geometry.zig");
const size = geometry.size;
const unit_indices = geometry.unit_indices;

const Trail = struct {
    cell: u8,
    bit: u32,
    index: u8,
};

const Board = struct {
    masks: geometry.Masks = .{},
    empty: [size]u8 = undefined,
    trail: [size]Trail = undefined,

    fn search(self: *Board, remaining_start: usize, limit: u64, trail_start: usize) u64 {
        var remaining = remaining_start;
        var trail_top = trail_start;
        var best: usize = 0;
        var choices: u32 = 0;
        // Propagate forced naked singles before branching and undo via the trail.
        while (remaining > 0) {
            var placed = false;
            var fewest: u32 = 10;
            var index: usize = 0;
            while (index < remaining) {
                const cell = self.empty[index];
                const mask = self.masks.available(unit_indices[cell]);
                if (mask == 0) {
                    self.undo(trail_start, trail_top, remaining);
                    return 0;
                }
                if (mask & (mask - 1) == 0) {
                    self.masks.toggle(unit_indices[cell], mask);
                    self.trail[trail_top] = .{
                        .cell = cell,
                        .bit = mask,
                        .index = @intCast(index),
                    };
                    trail_top += 1;
                    self.empty[index] = self.empty[remaining - 1];
                    remaining -= 1;
                    placed = true;
                    continue;
                }
                const population = @popCount(mask);
                if (population < fewest) {
                    fewest = population;
                    best = index;
                    choices = mask;
                }
                index += 1;
            }
            if (!placed) break;
        }
        if (remaining == 0) {
            self.undo(trail_start, trail_top, remaining);
            return 1;
        }
        const cell = self.empty[best];
        const units = unit_indices[cell];
        self.empty[best] = self.empty[remaining - 1];
        var solutions: u64 = 0;
        while (choices != 0 and solutions < limit) {
            const bit = choices & (0 -% choices);
            choices ^= bit;
            self.masks.toggle(units, bit);
            solutions += self.search(remaining - 1, limit - solutions, trail_top);
            self.masks.toggle(units, bit);
        }
        self.empty[best] = cell;
        self.undo(trail_start, trail_top, remaining);
        return solutions;
    }

    fn undo(self: *Board, start: usize, end: usize, remaining_start: usize) void {
        var remaining = remaining_start;
        var i = end;
        while (i > start) {
            i -= 1;
            const entry = self.trail[i];
            self.masks.toggle(unit_indices[entry.cell], entry.bit);
            self.empty[remaining] = self.empty[entry.index];
            self.empty[entry.index] = entry.cell;
            remaining += 1;
        }
    }
};

fn load(board: *Board, input: *const geometry.Grid, skip: usize) ?usize {
    var remaining: usize = 0;
    for (input, 0..) |digit, cell| {
        if (cell == skip) continue;
        if (digit == 0) {
            board.empty[remaining] = @intCast(cell);
            remaining += 1;
            continue;
        }
        if (digit > 9) return null;
        const bit = geometry.bitAt(digit - 1);
        const units = unit_indices[cell];
        if (board.masks.available(units) & bit == 0) return null;
        board.masks.toggle(units, bit);
    }
    return remaining;
}

pub fn count(input: *const geometry.Grid, limit: u64) u64 {
    var board: Board = .{};
    const remaining = load(&board, input, size) orelse return 0;
    return board.search(remaining, limit, 0);
}

// Before removal there was exactly one solution. A second solution must
// use a different digit in the cell that was just cleared.
pub fn uniqueAfterRemoving(input: *const geometry.Grid, cell: u8, digit: u8) bool {
    var board: Board = .{};
    const remaining = load(&board, input, cell) orelse return false;
    const units = unit_indices[cell];
    var alternatives = board.masks.available(units) & ~geometry.bitAt(digit - 1);
    while (alternatives != 0) {
        const bit = geometry.firstBit(alternatives);
        alternatives ^= bit;
        board.masks.toggle(units, bit);
        if (board.search(remaining, 1, 0) != 0) return false;
        board.masks.toggle(units, bit);
    }
    return true;
}
