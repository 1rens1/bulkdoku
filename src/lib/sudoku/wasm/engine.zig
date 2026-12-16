const g = @import("geometry.zig");
const counter = @import("counter.zig");
const generator = @import("generator.zig");
const rating = @import("rating.zig");

var puzzle: g.Grid = undefined;
var solution: g.Grid = undefined;
var rater: rating.Rater = undefined;
var random_state: u32 = 0;

export fn input_ptr() usize {
    return @intFromPtr(&puzzle);
}

export fn solution_ptr() usize {
    return @intFromPtr(&solution);
}

export fn count_solutions(limit: f64) f64 {
    return @floatFromInt(counter.count(&puzzle, @intFromFloat(limit)));
}

export fn rate(ceiling: u8) u8 {
    return @backingInt(rater.rate(&puzzle, @fromBackingInt(@intCast(ceiling))));
}

export fn solved_board(seed: u32) void {
    var random: generator.Random = .{ .state = seed };
    generator.solvedBoard(&solution, &random);
}

export fn rng_state() u32 {
    return random_state;
}

export fn generate(seed: u32, attempts: f64, min: usize, max: usize, flags: u8, difficulty: u8) usize {
    const options: generator.Options = .{
        .min = min,
        .max = max,
        .rotational = flags & 1 != 0,
        .singles = flags & 2 != 0,
        .difficulty = @fromBackingInt(@intCast(difficulty)),
    };
    var random: generator.Random = .{ .state = seed };
    const limit: u64 = @intFromFloat(attempts);
    var attempt: u64 = 0;
    while (attempt < limit) : (attempt += 1) {
        generator.solvedBoard(&solution, &random);
        const clues = generator.removeClues(&puzzle, &solution, options, &random, &rater);
        if (clues != 0) return clues;
    }
    random_state = random.state;
    return 0;
}
