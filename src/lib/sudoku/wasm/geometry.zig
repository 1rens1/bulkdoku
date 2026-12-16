pub const size = 81;
pub const full: u32 = 0x1ff;
pub const Grid = [size]u8;

pub const Units = struct {
    row: u8,
    column: u8,
    box: u8,
};

pub const unit_indices = indices: {
    var cells: [size]Units = undefined;
    for (&cells, 0..) |*cell, i| {
        const row = i / 9;
        const column = i % 9;
        cell.* = .{
            .row = @intCast(row),
            .column = @intCast(9 + column),
            .box = @intCast(18 + row / 3 * 3 + column / 3),
        };
    }
    break :indices cells;
};

pub const unit_cells = units: {
    var cells: [27][9]u8 = undefined;
    for (unit_indices, 0..) |u, i| {
        cells[u.row][i % 9] = @intCast(i);
        cells[u.column][i / 9] = @intCast(i);
        cells[u.box][i / 9 % 3 * 3 + i % 3] = @intCast(i);
    }
    break :units cells;
};

pub inline fn sharesUnit(a: u8, b: u8) bool {
    const x = unit_indices[a];
    const y = unit_indices[b];
    return x.row == y.row or x.column == y.column or x.box == y.box;
}

pub const peers = lists: {
    @setEvalBranchQuota(100000);
    var lists: [size][20]u8 = undefined;
    for (&lists, 0..) |*list, cell| {
        var count: usize = 0;
        for (0..size) |other| {
            if (cell == other or !sharesUnit(@intCast(cell), @intCast(other))) continue;
            list[count] = @intCast(other);
            count += 1;
        }
    }
    break :lists lists;
};

pub inline fn bitAt(index: usize) u32 {
    return @as(u32, 1) << @as(u5, @intCast(index));
}

pub inline fn firstBit(mask: u32) u32 {
    return mask & (0 -% mask);
}

pub const Masks = struct {
    units: [27]u32 = @splat(0),

    pub inline fn available(self: *const Masks, unit: Units) u32 {
        return full & ~(self.units[unit.row] | self.units[unit.column] | self.units[unit.box]);
    }

    pub inline fn toggle(self: *Masks, unit: Units, bit: u32) void {
        self.units[unit.row] ^= bit;
        self.units[unit.column] ^= bit;
        self.units[unit.box] ^= bit;
    }
};
