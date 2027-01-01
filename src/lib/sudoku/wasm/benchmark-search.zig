// Implicit Sudoku exact cover. Each live assignment covers a cell and three
// unit/digit columns. For DPLL, propagate unit clauses then branch on a literal.
const g = @import("geometry.zig");
const State = struct {
    masks: g.Masks = .{},
    grid: g.Grid,
    solution: *const g.Grid,
    fn search(self: *State, different: bool, comptime sat: bool) bool {
        var best: usize = 0;
        var choices: u32 = 0;
        var fewest: usize = 10;
        var positions: [27][9]u16 = @splat(@splat(0));
        for (self.grid, 0..) |digit, i| {
            if (digit != 0) continue;
            const units = g.unit_indices[i];
            var available = self.masks.available(units);
            const count = @popCount(available);
            if (count == 0) return false;
            if (count < fewest) {
                fewest = count;
                best = i;
                choices = available;
            }
            if (fewest == 1) break;
            while (available != 0) : (available &= available - 1) {
                const d = @ctz(available);
                positions[units.row][d] |= @as(u16, 1) << @intCast(i % 9);
                positions[units.column][d] |= @as(u16, 1) << @intCast(i / 9);
                positions[units.box][d] |= @as(u16, 1) << @intCast(i / 9 % 3 * 3 + i % 3);
            }
        }
        if (fewest == 10) return different;
        if (fewest > 1) {
            var unit: usize = 0;
            var digit: usize = 0;
            var cells: u16 = 0;
            for (&positions, 0..) |*row, u| {
                for (row, 0..) |mask, d| {
                    if (self.masks.units[u] & g.bitAt(d) != 0) continue;
                    const count = @popCount(mask);
                    if (count == 0) return false;
                    if (count < fewest and (!sat or count == 1)) {
                        fewest = count;
                        unit = u;
                        digit = d;
                        cells = mask;
                    }
                }
            }
            if (cells != 0) {
                while (cells != 0) : (cells &= cells - 1) {
                    if (self.place(g.unit_cells[unit][@ctz(cells)], g.bitAt(digit), different, sat)) return true;
                }
                return false;
            }
        }
        // The nine literals in a cell are mutually exclusive. The remaining
        // choices implement the negative branches without copying the board.
        while (choices != 0) : (choices &= choices - 1) {
            if (self.place(best, g.firstBit(choices), different, sat)) return true;
        }
        return false;
    }
    fn place(self: *State, cell: usize, bit: u32, different: bool, comptime sat: bool) bool {
        const units = g.unit_indices[cell];
        self.grid[cell] = @ctz(bit) + 1;
        self.masks.toggle(units, bit);
        const result = self.search(different or self.solution[cell] != self.grid[cell], sat);
        self.masks.toggle(units, bit);
        self.grid[cell] = 0;
        return result;
    }
};
pub fn unique(grid: *const g.Grid, solution: *const g.Grid, assumptions: ?*const g.Masks) bool {
    var state = State{ .grid = grid.*, .solution = solution };
    if (assumptions) |masks| {
        state.masks = masks.*;
        return !state.search(false, true);
    }
    for (grid, 0..) |d, i| {
        if (d != 0) state.masks.toggle(g.unit_indices[i], g.bitAt(d - 1));
    }
    return !state.search(false, false);
}
