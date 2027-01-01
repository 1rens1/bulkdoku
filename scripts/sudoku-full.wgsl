// Single-dispatch full-GPU Sudoku generation (`walk`) and digit relabeling (`bank`).
// Zero CPU<->GPU round trips per clue: each invocation generates one complete,
// Medium-rated, uniquely solvable puzzle (or transforms one banked puzzle).

struct Params {
    count: u32,
    seed: u32,
    width: u32,
    limit: u32,
}

@group(0) @binding(0) var<uniform> params: Params;
// Per board output for `walk`: 42 u32s = 81 puzzle bytes (words 0..20), 81 solution bytes (words 21..41).
// Word 20 high byte = status (1 = ok, 0 = failed).
@group(0) @binding(1) var<storage, read_write> output: array<u32>;
@group(0) @binding(2) var<storage, read> bank_in: array<u32>;

// Compact private state per invocation.
// puzzle, solution, and order are packed 4 bytes per u32 (21 u32s each).
// masks holds 3 nine-bit candidate masks per u32 (10 bits each, 27 u32s).
var<private> rng_state: u32;
var<private> puz: array<u32, 21>;
var<private> sol: array<u32, 21>;
var<private> ord: array<u32, 21>;
var<private> used: array<u32, 27>;
var<private> masks: array<u32, 27>;
var<private> stack: array<u32, 81>;
var<private> singles_buf: array<u32, 21>; // 4 cell indices per u32
var<private> singles_top: u32;
var<private> empty_count: u32;

fn rngNext(max_val: u32) -> u32 {
    rng_state = rng_state + 0x6d2b79f5u;
    var v = (rng_state ^ (rng_state >> 15u)) * (rng_state | 1u);
    v = v ^ (v + ((v ^ (v >> 7u)) * (v | 61u)));
    v = v ^ (v >> 14u);
    // High 32 bits of u32(v) * u32(max_val) using 16-bit split (no u64 in WGSL).
    let a0 = v & 0xffffu;
    let a1 = v >> 16u;
    let b0 = max_val & 0xffffu;
    let b1 = max_val >> 16u;
    let mid = a0 * b1 + a1 * b0 + ((a0 * b0) >> 16u);
    return a1 * b1 + (mid >> 16u);
}

fn getB(arr: ptr<private, array<u32, 21>>, i: u32) -> u32 {
    return ((*arr)[i >> 2u] >> ((i & 3u) << 3u)) & 0xffu;
}

fn setB(arr: ptr<private, array<u32, 21>>, i: u32, val: u32) {
    let w = i >> 2u;
    let s = (i & 3u) << 3u;
    (*arr)[w] = ((*arr)[w] & ~(0xffu << s)) | ((val & 0xffu) << s);
}

fn getMask(c: u32) -> u32 {
    return (masks[c / 3u] >> ((c % 3u) * 10u)) & 0x1ffu;
}

fn setMask(c: u32, m: u32) {
    let w = c / 3u;
    let s = (c % 3u) * 10u;
    masks[w] = (masks[w] & ~(0x1ffu << s)) | ((m & 0x1ffu) << s);
}

fn pushSingle(c: u32) {
    if singles_top >= 81u { return; }
    let w = singles_top >> 2u;
    let s = (singles_top & 3u) << 3u;
    singles_buf[w] = (singles_buf[w] & ~(0xffu << s)) | (c << s);
    singles_top = singles_top + 1u;
}

fn popSingle() -> u32 {
    singles_top = singles_top - 1u;
    return (singles_buf[singles_top >> 2u] >> ((singles_top & 3u) << 3u)) & 0xffu;
}

fn toggleUsed(c: u32, bit: u32) {
    let r = c / 9u;
    let col = c % 9u;
    let b = (r / 3u) * 3u + col / 3u;
    used[r] ^= bit;
    used[9u + col] ^= bit;
    used[18u + b] ^= bit;
}

fn availMask(c: u32) -> u32 {
    let r = c / 9u;
    let col = c % 9u;
    let b = (r / 3u) * 3u + col / 3u;
    return 0x1ffu & ~(used[r] | used[9u + col] | used[18u + b]);
}

fn unitCell(u: u32, i: u32) -> u32 {
    if u < 9u {
        return u * 9u + i;
    }
    if u < 18u {
        return i * 9u + (u - 9u);
    }
    let b = u - 18u;
    return ((b / 3u) * 3u + i / 3u) * 9u + (b % 3u) * 3u + (i % 3u);
}

fn sharesUnit(a: u32, b: u32) -> bool {
    let ra = a / 9u;
    let ca = a % 9u;
    let rb = b / 9u;
    let cb = b % 9u;
    return ra == rb || ca == cb || ((ra / 3u) == (rb / 3u) && (ca / 3u) == (cb / 3u));
}

fn shuffleOrder() {
    var rem = 81u;
    while rem > 1u {
        let j = rngNext(rem);
        rem = rem - 1u;
        let last = getB(&ord, rem);
        let pick = getB(&ord, j);
        setB(&ord, rem, pick);
        setB(&ord, j, last);
    }
}

fn initOrder() {
    for (var i = 0u; i < 21u; i = i + 1u) {
        let b = i * 4u;
        var w = b;
        if b + 1u < 81u { w |= (b + 1u) << 8u; }
        if b + 2u < 81u { w |= (b + 2u) << 16u; }
        if b + 3u < 81u { w |= (b + 3u) << 24u; }
        ord[i] = w;
    }
    shuffleOrder();
}

// Iterative randomized MRV backtracking to construct a solved grid.
fn generateSolved() -> bool {
    for (var i = 0u; i < 21u; i = i + 1u) { sol[i] = 0u; }
    for (var i = 0u; i < 27u; i = i + 1u) { used[i] = 0u; }
    initOrder();

    var depth = 0u;
    var undo = false;
    for (var step = 0u; step < 4096u; step = step + 1u) {
        if depth == 81u { return true; }
        var cell = 0u;
        var choices = 0u;
        if undo {
            if depth == 0u { return false; }
            depth = depth - 1u;
            let entry = stack[depth];
            cell = entry & 0x7fu;
            let chosen_bit = (entry >> 7u) & 0x1ffu;
            choices = (entry >> 16u) & 0x1ffu;
            toggleUsed(cell, chosen_bit);
            setB(&sol, cell, 0u);
        } else {
            var fewest = 10u;
            for (var k = 0u; k < 81u; k = k + 1u) {
                let c = getB(&ord, k);
                if getB(&sol, c) != 0u { continue; }
                let m = availMask(c);
                let n = countOneBits(m);
                if n < fewest {
                    fewest = n;
                    cell = c;
                    choices = m;
                    if n <= 1u { break; }
                }
            }
            if fewest == 0u {
                undo = true;
                continue;
            }
        }
        if choices == 0u {
            undo = true;
            continue;
        }
        let n_choices = countOneBits(choices);
        var skip = 0u;
        if n_choices > 1u { skip = rngNext(n_choices); }
        var rem = choices;
        for (var s = 0u; s < skip; s = s + 1u) {
            rem = rem & (rem - 1u);
        }
        let bit = rem & (0u - rem);
        let rest = choices ^ bit;
        let digit = countTrailingZeros(bit) + 1u;
        setB(&sol, cell, digit);
        toggleUsed(cell, bit);
        stack[depth] = cell | (bit << 7u) | (rest << 16u);
        depth = depth + 1u;
        undo = false;
    }
    return false;
}

// --- Logical rater (ceiling = Medium: naked singles, hidden singles, locked, pairs) ---

fn queueIfSingle(c: u32, m: u32) {
    if m != 0u && (m & (m - 1u)) == 0u {
        pushSingle(c);
    }
}

fn raterPlace(c: u32, bit: u32) -> bool {
    setMask(c, 0u);
    empty_count = empty_count - 1u;
    toggleUsed(c, bit);
    let r = c / 9u;
    let col = c % 9u;
    let b = (r / 3u) * 3u + col / 3u;
    // Row peers
    for (var i = 0u; i < 9u; i = i + 1u) {
        let p = r * 9u + i;
        let m = getMask(p);
        if (m & bit) != 0u {
            let nxt = m ^ bit;
            if nxt == 0u { return false; }
            setMask(p, nxt);
            queueIfSingle(p, nxt);
        }
    }
    // Column peers
    for (var i = 0u; i < 9u; i = i + 1u) {
        let p = i * 9u + col;
        let m = getMask(p);
        if (m & bit) != 0u {
            let nxt = m ^ bit;
            if nxt == 0u { return false; }
            setMask(p, nxt);
            queueIfSingle(p, nxt);
        }
    }
    // Box peers
    let r0 = (b / 3u) * 3u;
    let c0 = (b % 3u) * 3u;
    for (var i = 0u; i < 9u; i = i + 1u) {
        let p = (r0 + i / 3u) * 9u + c0 + (i % 3u);
        let m = getMask(p);
        if (m & bit) != 0u {
            let nxt = m ^ bit;
            if nxt == 0u { return false; }
            setMask(p, nxt);
            queueIfSingle(p, nxt);
        }
    }
    return true;
}

fn raterElim(c: u32, drop: u32) -> bool {
    let m = getMask(c);
    let nxt = m & ~drop;
    if nxt == m { return false; }
    setMask(c, nxt);
    queueIfSingle(c, nxt);
    return true;
}

// Returns: 0 = none, 1 = placed, 2 = contradiction
fn hiddenSingle() -> u32 {
    for (var u = 0u; u < 27u; u = u + 1u) {
        let pl = used[u];
        if pl == 0x1ffu { continue; }
        var seen = 0u;
        var rep = 0u;
        for (var i = 0u; i < 9u; i = i + 1u) {
            let m = getMask(unitCell(u, i));
            rep |= seen & m;
            seen |= m;
        }
        if (seen | pl) != 0x1ffu { return 2u; }
        let uniq = seen & ~rep;
        if uniq == 0u { continue; }
        let bit = uniq & (0u - uniq);
        for (var i = 0u; i < 9u; i = i + 1u) {
            let c = unitCell(u, i);
            if (getMask(c) & bit) != 0u {
                if raterPlace(c, bit) { return 1u; }
                return 2u;
            }
        }
    }
    return 0u;
}

fn lockedCandidates() -> bool {
    // 0..8: row -> box, 9..17: col -> box, 18..26: box -> row, 27..35: box -> col
    for (var r = 0u; r < 9u; r = r + 1u) {
        var seg0 = 0u; var seg1 = 0u; var seg2 = 0u;
        for (var k = 0u; k < 3u; k = k + 1u) {
            seg0 |= getMask(r * 9u + k);
            seg1 |= getMask(r * 9u + 3u + k);
            seg2 |= getMask(r * 9u + 6u + k);
        }
        for (var si = 0u; si < 3u; si = si + 1u) {
            var bits = seg0 & ~(seg1 | seg2);
            if si == 1u { bits = seg1 & ~(seg0 | seg2); }
            else if si == 2u { bits = seg2 & ~(seg0 | seg1); }
            if bits == 0u { continue; }
            let br0 = (r / 3u) * 3u;
            let bc0 = si * 3u;
            var um = 0u;
            for (var dr = 0u; dr < 3u; dr = dr + 1u) {
                if br0 + dr == r { continue; }
                for (var dc = 0u; dc < 3u; dc = dc + 1u) {
                    um |= getMask((br0 + dr) * 9u + bc0 + dc);
                }
            }
            if (bits & um) == 0u { continue; }
            let bit = (bits & um) & (0u - (bits & um));
            for (var dr = 0u; dr < 3u; dr = dr + 1u) {
                if br0 + dr == r { continue; }
                for (var dc = 0u; dc < 3u; dc = dc + 1u) {
                    _ = raterElim((br0 + dr) * 9u + bc0 + dc, bit);
                }
            }
            return true;
        }
    }
    for (var col = 0u; col < 9u; col = col + 1u) {
        var seg0 = 0u; var seg1 = 0u; var seg2 = 0u;
        for (var k = 0u; k < 3u; k = k + 1u) {
            seg0 |= getMask(k * 9u + col);
            seg1 |= getMask((3u + k) * 9u + col);
            seg2 |= getMask((6u + k) * 9u + col);
        }
        for (var si = 0u; si < 3u; si = si + 1u) {
            var bits = seg0 & ~(seg1 | seg2);
            if si == 1u { bits = seg1 & ~(seg0 | seg2); }
            else if si == 2u { bits = seg2 & ~(seg0 | seg1); }
            if bits == 0u { continue; }
            let br0 = si * 3u;
            let bc0 = (col / 3u) * 3u;
            var um = 0u;
            for (var dc = 0u; dc < 3u; dc = dc + 1u) {
                if bc0 + dc == col { continue; }
                for (var dr = 0u; dr < 3u; dr = dr + 1u) {
                    um |= getMask((br0 + dr) * 9u + bc0 + dc);
                }
            }
            if (bits & um) == 0u { continue; }
            let bit = (bits & um) & (0u - (bits & um));
            for (var dc = 0u; dc < 3u; dc = dc + 1u) {
                if bc0 + dc == col { continue; }
                for (var dr = 0u; dr < 3u; dr = dr + 1u) {
                    _ = raterElim((br0 + dr) * 9u + bc0 + dc, bit);
                }
            }
            return true;
        }
    }
    for (var b = 0u; b < 9u; b = b + 1u) {
        let br0 = (b / 3u) * 3u;
        let bc0 = (b % 3u) * 3u;
        // Box -> row
        var r0 = 0u; var r1 = 0u; var r2 = 0u;
        for (var dc = 0u; dc < 3u; dc = dc + 1u) {
            r0 |= getMask(br0 * 9u + bc0 + dc);
            r1 |= getMask((br0 + 1u) * 9u + bc0 + dc);
            r2 |= getMask((br0 + 2u) * 9u + bc0 + dc);
        }
        for (var si = 0u; si < 3u; si = si + 1u) {
            var bits = r0 & ~(r1 | r2);
            if si == 1u { bits = r1 & ~(r0 | r2); }
            else if si == 2u { bits = r2 & ~(r0 | r1); }
            if bits == 0u { continue; }
            let row = br0 + si;
            var um = 0u;
            for (var col = 0u; col < 9u; col = col + 1u) {
                if col >= bc0 && col < bc0 + 3u { continue; }
                um |= getMask(row * 9u + col);
            }
            if (bits & um) == 0u { continue; }
            let bit = (bits & um) & (0u - (bits & um));
            for (var col = 0u; col < 9u; col = col + 1u) {
                if col >= bc0 && col < bc0 + 3u { continue; }
                _ = raterElim(row * 9u + col, bit);
            }
            return true;
        }
        // Box -> col
        var c0 = 0u; var c1 = 0u; var c2 = 0u;
        for (var dr = 0u; dr < 3u; dr = dr + 1u) {
            c0 |= getMask((br0 + dr) * 9u + bc0);
            c1 |= getMask((br0 + dr) * 9u + bc0 + 1u);
            c2 |= getMask((br0 + dr) * 9u + bc0 + 2u);
        }
        for (var si = 0u; si < 3u; si = si + 1u) {
            var bits = c0 & ~(c1 | c2);
            if si == 1u { bits = c1 & ~(c0 | c2); }
            else if si == 2u { bits = c2 & ~(c0 | c1); }
            if bits == 0u { continue; }
            let col = bc0 + si;
            var um = 0u;
            for (var row = 0u; row < 9u; row = row + 1u) {
                if row >= br0 && row < br0 + 3u { continue; }
                um |= getMask(row * 9u + col);
            }
            if (bits & um) == 0u { continue; }
            let bit = (bits & um) & (0u - (bits & um));
            for (var row = 0u; row < 9u; row = row + 1u) {
                if row >= br0 && row < br0 + 3u { continue; }
                _ = raterElim(row * 9u + col, bit);
            }
            return true;
        }
    }
    return false;
}

fn pairs() -> bool {
    for (var u = 0u; u < 27u; u = u + 1u) {
        if 9u - countOneBits(used[u]) <= 2u { continue; }
        var cells: array<u32, 9>;
        for (var i = 0u; i < 9u; i = i + 1u) {
            cells[i] = getMask(unitCell(u, i));
        }
        // Naked pairs
        for (var a = 0u; a < 9u; a = a + 1u) {
            let ma = cells[a];
            if countOneBits(ma) != 2u { continue; }
            for (var b = a + 1u; b < 9u; b = b + 1u) {
                if cells[b] != ma { continue; }
                var changed = false;
                for (var k = 0u; k < 9u; k = k + 1u) {
                    if k == a || k == b { continue; }
                    if raterElim(unitCell(u, k), ma) { changed = true; }
                }
                if changed { return true; }
            }
        }
        // Hidden pairs
        var pos: array<u32, 9>;
        for (var d = 0u; d < 9u; d = d + 1u) { pos[d] = 0u; }
        for (var i = 0u; i < 9u; i = i + 1u) {
            var bits = cells[i];
            while bits != 0u {
                let d = countTrailingZeros(bits);
                bits &= bits - 1u;
                pos[d] |= 1u << i;
            }
        }
        for (var a = 0u; a < 9u; a = a + 1u) {
            let pa = pos[a];
            if countOneBits(pa) != 2u { continue; }
            for (var b = a + 1u; b < 9u; b = b + 1u) {
                if pos[b] != pa { continue; }
                let pair_digits = (1u << a) | (1u << b);
                let drop = 0x1ffu & ~pair_digits;
                var changed = false;
                var aff = pa;
                while aff != 0u {
                    let i = countTrailingZeros(aff);
                    aff &= aff - 1u;
                    if raterElim(unitCell(u, i), drop) { changed = true; }
                }
                if changed { return true; }
            }
        }
    }
    return false;
}

// Returns: 0 = ungraded, 1 = beginner, 2 = easy, 3 = medium
fn rateMedium() -> u32 {
    for (var i = 0u; i < 27u; i = i + 1u) {
        used[i] = 0u;
        masks[i] = 0u;
    }
    singles_top = 0u;
    empty_count = 0u;
    for (var c = 0u; c < 81u; c = c + 1u) {
        let v = getB(&puz, c);
        if v == 0u { continue; }
        let bit = 1u << (v - 1u);
        if (availMask(c) & bit) == 0u { return 0u; }
        toggleUsed(c, bit);
    }
    for (var c = 0u; c < 81u; c = c + 1u) {
        if getB(&puz, c) != 0u { continue; }
        let m = availMask(c);
        if m == 0u { return 0u; }
        setMask(c, m);
        empty_count = empty_count + 1u;
        queueIfSingle(c, m);
    }
    var hardest = 1u;
    for (var iter = 0u; iter < 512u; iter = iter + 1u) {
        while singles_top > 0u {
            let c = popSingle();
            let bit = getMask(c);
            if bit != 0u && !raterPlace(c, bit) { return 0u; }
        }
        if empty_count == 0u { return hardest; }
        let hs = hiddenSingle();
        if hs == 2u { return 0u; }
        if hs == 1u {
            if hardest < 2u { hardest = 2u; }
            continue;
        }
        if lockedCandidates() || pairs() {
            hardest = 3u;
            continue;
        }
        return 0u;
    }
    return 0u;
}

fn addUnresolved(clues_in: u32) -> u32 {
    var best_cell = getB(&ord, clues_in);
    var best_cnt = 0u;
    for (var k = 0u; k < 81u; k = k + 1u) {
        let c = getB(&ord, k);
        if getB(&puz, c) != 0u { continue; }
        let cnt = countOneBits(getMask(c));
        if cnt > best_cnt {
            best_cnt = cnt;
            best_cell = c;
        }
    }
    setB(&puz, best_cell, getB(&sol, best_cell));
    return clues_in + 1u;
}

fn writeBoard(idx: u32, ok: u32) {
    let base = idx * 42u;
    for (var i = 0u; i < 21u; i = i + 1u) {
        output[base + i] = puz[i];
        output[base + 21u + i] = sol[i];
    }
    output[base + 20u] = (output[base + 20u] & 0xffu) | (ok << 24u);
}

@compute @workgroup_size(64)
fn walk_main(@builtin(global_invocation_id) id: vec3u) {
    if id.x >= params.count { return; }
    rng_state = params.seed + id.x;

    var ok = 0u;
    var clues = 0u;
    var index = 0u;
    var phase = 0u; // 0 = adding to solve, 1 = removing
    var moves = 0u;
    var need_start = true;

    for (var step = 0u; step < 12000u; step = step + 1u) {
        if need_start {
            if !generateSolved() { ok = 2u; break; }
            _ = rngNext(9u); // match target draw in benchmark.zig
            initOrder();
            for (var i = 0u; i < 21u; i = i + 1u) { puz[i] = 0u; }
            for (var k = 0u; k < 28u; k = k + 1u) {
                let c = getB(&ord, k);
                setB(&puz, c, getB(&sol, c));
            }
            clues = 28u;
            index = 0u;
            phase = 0u;
            moves = 0u;
            need_start = false;
        }

        if phase == 1u {
            while index < 81u && getB(&puz, getB(&ord, index)) == 0u {
                index = index + 1u;
            }
            if index == 81u || clues == 28u {
                if moves < params.limit {
                    moves = moves + 1u;
                    shuffleOrder();
                    let target_clues = 28u + params.width;
                    for (var k = 0u; k < 81u; k = k + 1u) {
                        if clues >= target_clues { break; }
                        let c = getB(&ord, k);
                        if getB(&puz, c) != 0u { continue; }
                        setB(&puz, c, getB(&sol, c));
                        clues = clues + 1u;
                    }
                    shuffleOrder();
                    index = 0u;
                } else {
                    need_start = true;
                }
                continue;
            }
            setB(&puz, getB(&ord, index), 0u);
            clues = clues - 1u;
        }

        let level = rateMedium();
        if level == 3u && clues <= 36u {
            ok = 1u;
            break;
        }
        if phase == 0u {
            if level == 0u {
                clues = addUnresolved(clues);
            } else {
                phase = 1u;
            }
        } else {
            if level == 0u {
                let c = getB(&ord, index);
                setB(&puz, c, getB(&sol, c));
                clues = clues + 1u;
            }
            index = index + 1u;
        }
    }

    writeBoard(id.x, ok);
}

// --- Bank transform: 1 thread per output u32, cached bind group, zero loops ---
fn bankByte(base: u32, i: u32) -> u32 {
    return (bank_in[base + (i >> 2u)] >> ((i & 3u) << 3u)) & 0xffu;
}

@compute @workgroup_size(64)
fn bank_transform(@builtin(global_invocation_id) id: vec3u) {
    let total_words = (params.count * 162u + 3u) >> 2u;
    if id.x >= total_words { return; }
    var word = 0u;
    for (var j = 0u; j < 4u; j = j + 1u) {
        let i = id.x * 4u + j;
        if i >= params.count * 162u { break; }
        let slot = i / 162u;
        let base = slot * 43u; // 172 bytes per slot (43 u32s)
        let digit = bankByte(base, i % 162u);
        word |= bankByte(base, 162u + digit) << (j << 3u);
    }
    output[id.x] = word;
}

fn mulMod(a_in: u32, b_in: u32, m: u32) -> u32 {
    var a = a_in % m;
    var b = b_in;
    var res = 0u;
    for (var i = 0u; i < 18u; i = i + 1u) {
        if b == 0u { break; }
        if (b & 1u) != 0u {
            res = (res + a) % m;
        }
        a = (a + a) % m;
        b = b >> 1u;
    }
    return res;
}

// Pure-GPU bank generation from a 64-entry base bank (each 41 u32s = 164 bytes).
// Zero CPU permutation packing or upload per batch!
@compute @workgroup_size(64)
fn bank_from_seed(@builtin(global_invocation_id) id: vec3u) {
    if id.x >= params.count { return; }
    let bid = params.seed + id.x;
    let slot = bid & 63u;
    let q = bid >> 6u;
    var rank = mulMod(q, 104729u, 362880u);
    var digits: array<u32, 10>;
    for (var i = 0u; i < 10u; i = i + 1u) { digits[i] = i; }
    for (var k = 0u; k < 8u; k = k + 1u) {
        let rem = 9u - k;
        let j = 1u + (rank % rem);
        rank = rank / rem;
        let tmp = digits[rem];
        digits[rem] = digits[j];
        digits[j] = tmp;
    }
    let src_base = slot * 41u;
    let dst_base = id.x * 41u;
    for (var w = 0u; w < 41u; w = w + 1u) {
        let src = bank_in[src_base + w];
        let b0 = digits[src & 0xffu];
        let b1 = digits[(src >> 8u) & 0xffu];
        let b2 = digits[(src >> 16u) & 0xffu];
        let b3 = digits[(src >> 24u) & 0xffu];
        output[dst_base + w] = b0 | (b1 << 8u) | (b2 << 16u) | (b3 << 24u);
    }
}
