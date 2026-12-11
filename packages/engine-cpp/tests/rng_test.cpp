#include <cstdio>
#include <string>
#include <vector>

#include "therapy/rng.hpp"

// Reference vectors emitted by the TypeScript implementation itself
// (packages/engine/src/engine/rng.ts), not retyped from reading it. The
// generator ran the real module under vitest and printed every value with
// toPrecision(17), which round-trips a double exactly â€” so the literals
// below are the same bit patterns JavaScript produced.
//
// There were no RNG tests on the TypeScript side at all. These vectors are
// the first, and they now pin both implementations to the same numbers.
//
// The comparison is exact `==` on doubles. That is normally a smell; here it
// is the requirement. A save stores only { seed, cursor }, so one differing
// bit on one draw makes every later draw differ and replays the save as a
// different game. There is no tolerance to allow.

namespace {

int failures = 0;

void check(bool ok, const std::string& what) {
    if (ok) {
        std::printf("  ok    %s\n", what.c_str());
    } else {
        std::printf("  FAIL  %s\n", what.c_str());
        ++failures;
    }
}

void checkValue(double got, double want, const std::string& what) {
    if (got == want) {
        std::printf("  ok    %s\n", what.c_str());
    } else {
        std::printf("  FAIL  %s\n          want %.17g\n          got  %.17g\n",
                    what.c_str(), want, got);
        ++failures;
    }
}

}  // namespace

int main() {
    using namespace therapy;

    std::printf("mulberry32 against the TypeScript\n");
    checkValue(mulberry32(0),          0.26642920868471265,    "a = 0");
    checkValue(mulberry32(1),          0.62707394058816135,    "a = 1");
    checkValue(mulberry32(2),          0.73425094434060156,    "a = 2");
    checkValue(mulberry32(42),         0.60110375192016363,    "a = 42");
    checkValue(mulberry32(1337),       0.18441183259710670,    "a = 1337");
    // The two boundaries of the 32-bit range, where a signed/unsigned mixup
    // would show up: 2^31 - 1 is the largest positive int32, and 2^32 - 1
    // reads as -1 if anything treats it as signed.
    checkValue(mulberry32(2147483647u), 0.42909808852709830,   "a = 2^31 - 1");
    checkValue(mulberry32(4294967295u), 0.89642261411063373,   "a = 2^32 - 1");
    // The constant mulberry32 adds, so the first addition wraps to 0 and the
    // whole function runs on a zeroed accumulator.
    checkValue(mulberry32(1831565813u), 0.00032974570058286190, "a = the increment itself");

    std::printf("\ndraw returns the value and the next cursor\n");
    struct DrawCase { std::uint32_t seed, cursor; double value; std::uint32_t next; };
    const DrawCase draws[] = {
        {0,          0,  0.26642920868471265, 1},
        {0,          1,  0.54645607573911548, 2},
        {0,          2,  0.85543114948086441, 3},
        {42,         0,  0.60110375192016363, 1},
        {42,         1,  0.50625396938994527, 2},
        {42,         7,  0.25225326349027455, 8},
        {1337,       99, 0.27862965851090848, 100},
        {4294967295u, 0, 0.89642261411063373, 1},
    };
    for (const DrawCase& c : draws) {
        const Draw d = draw(c.seed, c.cursor);
        const std::string what = "seed " + std::to_string(c.seed) +
                                 ", cursor " + std::to_string(c.cursor);
        checkValue(d.value, c.value, what);
        check(d.cursor == c.next, what + " advances the cursor");
    }

    std::printf("\ndraw(seed, 0) is mulberry32(seed)\n");
    // cursor 0 kills the multiply, so this must hold for every seed. A
    // property rather than a vector: it would catch a stray offset that the
    // fixed cases above could sit on top of.
    for (std::uint32_t seed : {0u, 1u, 42u, 1337u, 65535u, 2147483647u, 4294967295u}) {
        check(draw(seed, 0).value == mulberry32(seed),
              "seed " + std::to_string(seed));
    }

    std::printf("\npickWeighted\n");
    struct PickCase { std::vector<double> weights; std::uint32_t cursor; std::size_t index; std::uint32_t next; };
    const PickCase picks[] = {
        {{1, 1, 1, 1},    1, 2, 2},
        {{1, 1, 1, 1},    2, 2, 3},
        {{1, 1, 1, 1},    3, 0, 4},
        {{10, 1},         0, 0, 1},
        {{1, 10},         0, 1, 1},
        {{1, 10},         3, 1, 4},
        // A zero weight must never be chosen, whatever the draw.
        {{0, 0, 1},       0, 2, 1},
        {{0, 0, 1},       3, 2, 4},
        {{5},             0, 0, 1},
        {{1, 2, 3, 4, 5}, 0, 3, 1},
        {{1, 2, 3, 4, 5}, 2, 4, 3},
        {{1, 2, 3, 4, 5}, 3, 1, 4},
        // Nothing to pick from: index 0, and the cursor must NOT move,
        // because no draw was taken. Advancing it here would shift every
        // later draw in the run.
        {{},              1, 0, 1},
        {{0, 0, 0},       1, 0, 1},
        {{},              3, 0, 3},
        {{0, 0, 0},       3, 0, 3},
    };
    for (const PickCase& c : picks) {
        const Pick p = pickWeighted(c.weights, 42, c.cursor);
        std::string what = "[";
        for (std::size_t i = 0; i < c.weights.size(); ++i) {
            if (i) what += ",";
            what += std::to_string(static_cast<long long>(c.weights[i]));
        }
        what += "] at cursor " + std::to_string(c.cursor);
        check(p.index == c.index && p.cursor == c.next, what);
        if (p.index != c.index || p.cursor != c.next) {
            std::printf("          want index %zu cursor %u\n          got  index %zu cursor %u\n",
                        c.index, c.next, p.index, p.cursor);
        }
    }

    // Below the bound in rng.hpp, JavaScript and exact 32-bit arithmetic
    // agree, so these two vectors were produced twice over — once by running
    // the TypeScript, once by integer arithmetic in Python — and came out
    // identical. That is the strongest form the vectors take.
    std::printf("\njust below the double-precision bound, the two agree\n");
    checkValue(draw(42, 3393263).value, 0.52342151524499059, "cursor 3,393,263");
    checkValue(draw(42, 3393264).value, 0.75527285365387797, "cursor 3,393,264");

    // Above it they do not, and these vectors are deliberately NOT the
    // TypeScript's. They are what 32-bit arithmetic says, which is what this
    // implementation computes and what the TypeScript fails to. Running the
    // TypeScript here gives 0.69818488811142743 for the first case; the
    // difference is one lost bit in the multiply, amplified by the mixing.
    //
    // Pinning the correct values rather than the TypeScript's means this test
    // keeps saying what is true. If the two engines ever have to agree up
    // here, the fix belongs in rng.ts.
    std::printf("\nabove the bound, pinned to exact 32-bit arithmetic\n");
    checkValue(draw(42, 3393915).value, 0.65320834470912814, "cursor 3,393,915");
    checkValue(draw(42, 3393916).value, 0.65298013156279922, "cursor 3,393,916");
    // This one the TypeScript happens to get right: its lost bit made no
    // difference to the argument. A reminder that the divergence above the
    // bound is per-cursor, not a clean cliff.
    checkValue(draw(42, 3393917).value, 0.34410095214843750, "cursor 3,393,917 (agrees by luck)");
    checkValue(draw(42, 4000000).value, 0.82147468207404017, "cursor 4,000,000");

    std::printf("\n%s\n", failures ? "FAILURES" : "all green");
    return failures ? 1 : 0;
}
