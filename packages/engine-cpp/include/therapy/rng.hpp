#pragma once

#include <cstddef>
#include <cstdint>
#include <vector>

// Seeded RNG, ported from packages/engine/src/engine/rng.ts.
//
// Why this piece second. A save stores { seed, cursor } and nothing else, so
// a run replays exactly â€” that is what makes a bug report reproducible and a
// balance regression detectable. It also means the two implementations have
// to agree *bit for bit*: if they drift by one bit on one draw, every draw
// after it differs, and a save written by one replays as a different game in
// the other. There is no "close enough" here, which makes this the right
// place to prove the port rather than assume it.
//
// The whole difficulty is that JavaScript has one number type: a double. The
// original gets 32-bit integer arithmetic out of it with operators that
// coerce on the way in:
//
//     x >>> n          ToUint32(x), then a logical shift
//     x ^ y   x | y    ToInt32 on both, result is signed 32-bit
//     Math.imul(a, b)  32-bit multiply, keeping the low half
//
// `uint32_t` has those semantics natively â€” unsigned overflow is *defined*
// to wrap modulo 2^32, unlike signed overflow, which is undefined behaviour
// and would make this a lottery. So the port is a plain transcription, and
// the one place it is not is marked below.

namespace therapy {

/**
 * One step of mulberry32. Returns a double in [0, 1).
 *
 * Reading it against the TypeScript, two coercions deserve a second look:
 *
 *   t ^= t + Math.imul(...)   The `+` is double addition, not 32-bit. But
 *                             both operands are 32-bit, so the sum is below
 *                             2^33 and exact in a double, and `^` then takes
 *                             it modulo 2^32 anyway. Wrapping uint32 addition
 *                             lands on the same bits.
 *
 *   t >>> 15                  A *logical* shift on the unsigned value. `>>`
 *                             on uint32_t is logical; on int32_t it would
 *                             copy the sign bit and quietly diverge for half
 *                             of all inputs.
 */
double mulberry32(std::uint32_t a);

struct Draw {
    double value;
    std::uint32_t cursor;
};

/**
 * Pure draw: returns the value and the cursor the caller must store.
 *
 * Here the port is NOT exact, and the direction of the error is the opposite
 * of what you would guess.
 *
 * The original computes `cursor * 0x9e3779b1` in double arithmetic. A double
 * holds integers exactly only to 2^53, and 2^53 / 0x9e3779b1 is 3,393,263 —
 * so from cursor 3,393,265 on, that product starts losing its low bit. The
 * low bit is exactly what mulberry32 goes on to mix, so a lost bit there
 * comes out as a completely different number.
 *
 * This version wraps the multiply at 32 bits instead, which is what the
 * whole function is doing anyway, and stays exact for every cursor. So the
 * C++ is right and the TypeScript is wrong above the bound. That is still a
 * problem rather than a win: a save holds only { seed, cursor }, so the two
 * engines would replay the same save as two different games, and neither
 * could tell which.
 *
 * Nothing real is near the bound — a session draws on the order of a hundred
 * times, and reaching 3.4 million would take tens of thousands of years of
 * play. rng_test.cpp pins both sides of it anyway: below, the two agree and
 * the vectors are dual-verified; above, the vectors come from exact integer
 * arithmetic, so if the engine ever does start drawing in bulk, a test says
 * so rather than a player losing a save.
 */
Draw draw(std::uint32_t seed, std::uint32_t cursor);

struct Pick {
    std::size_t index;
    std::uint32_t cursor;
};

/**
 * Weighted pick. Returns the chosen index and the advanced cursor.
 *
 * On a total of zero or less it returns index 0 and the cursor *unchanged* â€”
 * no draw happened, so nothing was consumed. That asymmetry is deliberate in
 * the original and is load-bearing: advancing the cursor on a no-op draw
 * would shift every later draw in the run.
 */
Pick pickWeighted(const std::vector<double>& weights, std::uint32_t seed, std::uint32_t cursor);

}  // namespace therapy
