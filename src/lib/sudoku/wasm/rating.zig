const g = @import("geometry.zig");
const bitAt = g.bitAt;
const firstBit = g.firstBit;
const unit_cells = g.unit_cells;
const unit_indices = g.unit_indices;

// Each row or column intersects three boxes. Each box intersects three rows
// and three columns. Keep the source and target order stable for seeded runs.
const LockedGroup = struct {
    segments: [3][3]u8,
    targets: [3][6]u8,

    fn init(source: usize, destinations: [3]usize) LockedGroup {
        var result: LockedGroup = undefined;
        for (destinations, 0..) |destination, segment| {
            var shared: usize = 0;
            var outside: usize = 0;
            for (unit_cells[destination]) |cell| {
                const units = unit_indices[cell];
                if (units.row == source or units.column == source or units.box == source) {
                    result.segments[segment][shared] = cell;
                    shared += 1;
                } else {
                    result.targets[segment][outside] = cell;
                    outside += 1;
                }
            }
        }
        return result;
    }
};

const locked_groups = groups: {
    @setEvalBranchQuota(10000);
    var groups: [36]LockedGroup = undefined;
    for (0..9) |i| {
        const row_box = 18 + i / 3 * 3;
        groups[i] = .init(i, .{ row_box, row_box + 1, row_box + 2 });
        const col_box = 18 + i / 3;
        groups[9 + i] = .init(9 + i, .{ col_box, col_box + 3, col_box + 6 });
        const first_row = i / 3 * 3;
        const first_col = 9 + i % 3 * 3;
        groups[18 + i * 2] = .init(18 + i, .{ first_row, first_row + 1, first_row + 2 });
        groups[19 + i * 2] = .init(18 + i, .{ first_col, first_col + 1, first_col + 2 });
    }
    break :groups groups;
};

pub const Difficulty = enum(u8) {
    ungraded,
    beginner,
    easy,
    medium,
    hard,
    expert,
};

pub const Rater = struct {
    masks: [g.size]u32,
    placed: g.Masks,
    singles: [g.size]u8,
    singles_top: usize,
    empty_count: usize,

    pub fn rate(self: *Rater, givens: *const g.Grid, ceiling: Difficulty) Difficulty {
        self.placed = .{};
        self.singles_top = 0;
        self.empty_count = 0;
        for (givens, 0..) |value, cell| {
            if (value == 0) continue;
            if (value > 9) return .ungraded;
            const units = unit_indices[cell];
            const bit = bitAt(value - 1);
            if (self.placed.available(units) & bit == 0) return .ungraded;
            self.placed.toggle(units, bit);
            self.masks[cell] = 0;
        }
        for (givens, 0..) |value, cell| {
            if (value != 0) continue;
            const mask = self.placed.available(unit_indices[cell]);
            if (mask == 0) return .ungraded;
            self.masks[cell] = mask;
            self.empty_count += 1;
            self.queueSingle(@intCast(cell), mask);
        }

        var hardest: Difficulty = .beginner;
        while (true) {
            while (self.singles_top > 0) {
                self.singles_top -= 1;
                const cell = self.singles[self.singles_top];
                const bit = self.masks[cell];
                if (bit != 0 and !self.place(cell, bit)) return .ungraded;
            }
            if (self.empty_count == 0) return hardest;
            const level = self.nextTechnique(ceiling);
            if (level == .ungraded) return .ungraded;
            if (@backingInt(level) > @backingInt(hardest)) hardest = level;
        }
    }

    fn nextTechnique(self: *Rater, ceiling: Difficulty) Difficulty {
        if (@backingInt(ceiling) >= @backingInt(Difficulty.easy)) {
            switch (self.hiddenSingle()) {
                .none => {},
                .placed => return .easy,
                .contradiction => return .ungraded,
            }
        }
        if (@backingInt(ceiling) >= @backingInt(Difficulty.medium) and
            (self.locked() or self.subsets(2))) return .medium;
        if (@backingInt(ceiling) >= @backingInt(Difficulty.hard) and
            (self.subsets(3) or self.fish(2))) return .hard;
        if (ceiling == .expert and (self.xyWing() or self.fish(3))) return .expert;
        return .ungraded;
    }

    inline fn queueSingle(self: *Rater, cell: u8, mask: u32) void {
        if (mask != 0 and mask & (mask - 1) == 0) {
            self.singles[self.singles_top] = cell;
            self.singles_top += 1;
        }
    }

    fn place(self: *Rater, cell: u8, bit: u32) bool {
        self.masks[cell] = 0;
        self.empty_count -= 1;
        self.placed.toggle(unit_indices[cell], bit);
        for (&g.peers[cell]) |peer| {
            const mask = self.masks[peer];
            if (mask & bit == 0) continue;
            const next = mask ^ bit;
            if (next == 0) return false;
            self.masks[peer] = next;
            self.queueSingle(peer, next);
        }
        return true;
    }

    inline fn eliminate(self: *Rater, cell: u8, drop: u32) bool {
        const mask = self.masks[cell];
        const next = mask & ~drop;
        if (next == mask) return false;
        self.masks[cell] = next;
        self.queueSingle(cell, next);
        return true;
    }

    fn hiddenSingle(self: *Rater) enum { none, placed, contradiction } {
        for (&unit_cells, self.placed.units) |*unit, placed| {
            if (placed == g.full) continue;
            var seen: u32 = 0;
            var repeated: u32 = 0;
            for (unit) |cell| {
                const mask = self.masks[cell];
                repeated |= seen & mask;
                seen |= mask;
            }
            if (seen | placed != g.full) return .contradiction;
            const unique = seen & ~repeated;
            if (unique == 0) continue;
            const bit = firstBit(unique);
            for (unit) |cell| {
                if (self.masks[cell] & bit != 0)
                    return if (self.place(cell, bit)) .placed else .contradiction;
            }
        }
        return .none;
    }

    fn locked(self: *Rater) bool {
        for (&locked_groups) |*group| {
            var segments: [3]u32 = @splat(0);
            for (group.segments, 0..) |segment, i| {
                for (segment) |cell| segments[i] |= self.masks[cell];
            }
            for (&group.targets, 0..) |*targets, i| {
                const bits = segments[i] & ~(segments[(i + 1) % 3] | segments[(i + 2) % 3]);
                if (bits == 0) continue;
                var union_mask: u32 = 0;
                for (targets) |cell| union_mask |= self.masks[cell];
                if (bits & union_mask == 0) continue;
                const bit = firstBit(bits & union_mask);
                for (targets) |cell| _ = self.eliminate(cell, bit);
                return true;
            }
        }
        return false;
    }

    fn subsets(self: *Rater, comptime size: usize) bool {
        for (&unit_cells, self.placed.units) |*unit, placed| {
            if (9 - @popCount(placed) <= size) continue;
            var cells: [9]u32 = undefined;
            for (unit, 0..) |cell, i| cells[i] = self.masks[cell];
            if (self.findSubset(size, false, unit, &cells)) return true;

            var positions: [9]u32 = @splat(0);
            for (cells, 0..) |mask, i| {
                var bits = mask;
                while (bits != 0) : (bits &= bits - 1) {
                    positions[@ctz(bits)] |= bitAt(i);
                }
            }
            if (self.findSubset(size, true, unit, &positions)) return true;
        }
        return false;
    }

    fn findSubset(self: *Rater, comptime size: usize, comptime hidden: bool, unit: *const [9]u8, values: *const [9]u32) bool {
        var indices: [9]u8 = undefined;
        var count: usize = 0;
        for (values, 0..) |mask, i| {
            if (mask != 0 and @popCount(mask) <= size) {
                indices[count] = @intCast(i);
                count += 1;
            }
        }
        if (count < size) return false;
        for (indices[0..count], 0..) |a, ia| {
            for (indices[ia + 1 .. count], ia + 1..) |b, ib| {
                const pair = values[a] | values[b];
                const selected = bitAt(a) | bitAt(b);
                const population = @popCount(pair);
                if (size == 2) {
                    if (population == 2 and self.reduceSubset(hidden, unit, selected, pair)) return true;
                } else if (population <= 3) {
                    for (indices[ib + 1 .. count]) |c| {
                        const triple = pair | values[c];
                        if (@popCount(triple) == 3 and self.reduceSubset(hidden, unit, selected | bitAt(c), triple))
                            return true;
                    }
                }
            }
        }
        return false;
    }

    fn reduceSubset(self: *Rater, comptime hidden: bool, unit: *const [9]u8, selected: u32, combined: u32) bool {
        var changed = false;
        var affected = if (hidden) combined else g.full & ~selected;
        while (affected != 0) : (affected &= affected - 1) {
            const cell = unit[@ctz(affected)];
            if (self.eliminate(cell, if (hidden) ~selected else combined)) changed = true;
        }
        return changed;
    }

    fn fish(self: *Rater, comptime size: usize) bool {
        var tables: [2][9][9]u32 = @splat(@splat(@splat(0)));
        for (&self.masks, unit_indices) |mask, units| {
            var bits = mask;
            while (bits != 0) : (bits &= bits - 1) {
                const digit = @ctz(bits);
                tables[0][digit][units.row] |= bitAt(units.column - 9);
                tables[1][digit][units.column - 9] |= bitAt(units.row);
            }
        }
        for (&tables, 0..) |*table, direction| {
            for (table, 0..) |covers, digit| {
                var indices: [9]u8 = undefined;
                var count: usize = 0;
                for (covers, 0..) |positions, i| {
                    const population = @popCount(positions);
                    if (population >= 2 and population <= size) {
                        indices[count] = @intCast(i);
                        count += 1;
                    }
                }
                if (count < size) continue;
                const bit = bitAt(digit);
                for (indices[0..count], 0..) |a, ia| {
                    for (indices[ia + 1 .. count], ia + 1..) |b, ib| {
                        const pair = covers[a] | covers[b];
                        const selected = bitAt(a) | bitAt(b);
                        const population = @popCount(pair);
                        if (size == 2) {
                            if (population == 2 and self.reduceFish(direction * 9, bit, selected, pair))
                                return true;
                        } else if (population <= 3) {
                            for (indices[ib + 1 .. count]) |c| {
                                const triple = pair | covers[c];
                                if (@popCount(triple) == 3 and self.reduceFish(direction * 9, bit, selected | bitAt(c), triple))
                                    return true;
                            }
                        }
                    }
                }
            }
        }
        return false;
    }

    fn reduceFish(self: *Rater, offset: usize, bit: u32, bases: u32, covers: u32) bool {
        var changed = false;
        var other_bases = g.full & ~bases;
        while (other_bases != 0) : (other_bases &= other_bases - 1) {
            const unit = &unit_cells[offset + @ctz(other_bases)];
            var positions = covers;
            while (positions != 0) : (positions &= positions - 1) {
                if (self.eliminate(unit[@ctz(positions)], bit)) changed = true;
            }
        }
        return changed;
    }

    fn xyWing(self: *Rater) bool {
        var bivalues: [g.size]u8 = undefined;
        var count: usize = 0;
        for (&self.masks, 0..) |mask, cell| {
            if (@popCount(mask) == 2) {
                bivalues[count] = @intCast(cell);
                count += 1;
            }
        }
        if (count < 3) return false;
        const cells = bivalues[0..count];
        for (cells) |pivot| {
            const hinge = self.masks[pivot];
            for (cells, 0..) |a, ia| {
                if (a == pivot or !g.sharesUnit(pivot, a)) continue;
                const first = self.masks[a];
                const shared = hinge & first;
                if (@popCount(shared) != 1) continue;
                const drop = first ^ shared;
                const wanted = (hinge ^ shared) | drop;
                for (cells[ia + 1 ..]) |b| {
                    if (b == pivot or self.masks[b] != wanted or !g.sharesUnit(pivot, b)) continue;
                    var changed = false;
                    for (&g.peers[a]) |cell| {
                        if (cell != b and g.sharesUnit(cell, b) and self.eliminate(cell, drop)) changed = true;
                    }
                    if (changed) return true;
                }
            }
        }
        return false;
    }
};
