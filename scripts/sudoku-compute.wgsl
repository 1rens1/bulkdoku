// One independent board per invocation. Answer 2 requests an exact CPU retry.
@group(0) @binding(0) var<storage, read> input: array<u32>;
@group(0) @binding(1) var<storage, read_write> output: array<u32>;
// Values follow Method in benchmark.zig. The other methods share the
// same uniqueness kernel and differ in the way Zig chooses clue layouts.
override mode: u32 = 0u;
const exactCover = 4u;
const unitPropagation = 5u;
const strategy = 6u;
const repair = 9u;
const walk = 10u;
var<private> used: array<u32, 27>;
var<private> empty: array<u32, 81>;
var<private> stack: array<u32, 81>;

fn toggle(cell: u32, bit: u32) {
    used[cell/9] ^= bit;
    used[9+cell%9] ^= bit;
    used[18+cell/27*3+cell%9/3] ^= bit;
}

fn candidates(cell: u32) -> u32 {
    return 511u & ~(used[cell/9] | used[9+cell%9] | used[18+cell/27*3+cell%9/3]);
}

fn solve(base: u32) -> u32 {
    // Byte 80 is the last given. The remaining bytes identify a
    // removed cell and its excluded digit for single-clue checks.
    let header = input[base+20];
    let special = ((header>>8)&255u)-1u;
    var count = 0u;
    for (var c = 0u; c < 81; c++) {
        let packed = (input[base+c/4]>>(8*(c%4)))&255u;
        let digit = packed&15u;
        if mode == unitPropagation {used[c/3] |= (packed>>4)<<(3*(c%3));}
        if digit == 0 {
            empty[count] = c;
            count++;
        } else if mode != unitPropagation { toggle(c,1u<<(digit-1)); }
    }
    var depth = 0u;
    var found = 0u;
    var undo = false;
    // Stack entries pack the chosen digit and the untried candidates.
    // Swapping preserves all remaining cells in the suffix after undo.
    for (var step = 0u; step < 1024; step++) {
        if depth == count {
            found++;
            if (mode == strategy || mode == repair || mode == walk) {return 1u;}
            if special < 81 || found == 2 {return 0u;}
            undo = true;
        }
        var choices = 0u;
        if undo {
            if depth == 0 {return 1u;}
            depth--;
            let entry = stack[depth];
            toggle(empty[depth],entry&511u);
            choices = entry>>9;
        } else {
            var best = depth;
            var fewest = 10u;
            for (var j = depth; j<count; j++) {
                let cell = empty[j];
                var mask = candidates(cell);
                if cell == special {mask &= ~(1u<<((header>>16)-1));}
                let n = countOneBits(mask);
                if n<fewest {
                    best = j;
                    fewest = n;
                    choices = mask;
                    if n <= 1 {break;}
                }
            }
            if (mode == strategy || mode == repair || mode == walk) && fewest != 1 {return 0u;}
            // Implicit unit/digit columns. A unit clause forces its sole cell.
            if (mode == exactCover || mode == unitPropagation) && fewest > 1 {
                for (var unit = 0u; unit < 27; unit++) {
                    var missing = 511u & ~used[unit];
                    while missing != 0 {
                        let bit = missing & (0u-missing);
                        missing ^= bit;
                        var hits = 0u;
                        var pos = depth;
                        for (var j = depth; j<count; j++) {
                            let c = empty[j];
                            if (unit == c/9 || unit == 9+c%9 || unit == 18+c/27*3+c%9/3) && (candidates(c)&bit) != 0 {
                                hits++;
                                pos = j;
                                if hits >= fewest {break;}
                            }
                        }
                        if hits == 0 {
                            choices = 0u;
                            fewest = 0u;
                            break;
                        }
                        if hits == 1 {
                            choices = bit;
                            best = pos;
                            fewest = 1u;
                            break;
                        }
                        // Branch on the cell covering a small column first.
                        if mode == exactCover && hits<fewest {
                            best = pos;
                            choices = candidates(empty[pos]);
                            fewest = hits;
                        }
                    }
                    if fewest <= 1 {break;}
                }
            }
            let tmp = empty[best];
            empty[best] = empty[depth];
            empty[depth] = tmp;
        }
        undo = choices == 0;
        if !undo {
            let bit = choices & (0u-choices);
            stack[depth] = bit | ((choices^bit)<<9);
            toggle(empty[depth],bit);
            depth++;
        }
    }
    return 2u;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
    if id.x >= arrayLength(&output) {return;}
    output[id.x] = solve(id.x*21);
}

fn byteAt(base: u32, i: u32) -> u32 {
    return (input[base+i/4]>>(8*(i%4)))&255u;
}

@compute @workgroup_size(64)
fn transform(@builtin(global_invocation_id) id: vec3u) {
    if id.x >= arrayLength(&output) {return;}
    var word = 0u;
    for (var j = 0u; j < 4; j++) {
        let i = id.x*4+j;
        let base = i/162*43;
        let digit = byteAt(base,i%162);
        word |= byteAt(base,162+digit)<<(8*j);
    }
    output[id.x] = word;
}
