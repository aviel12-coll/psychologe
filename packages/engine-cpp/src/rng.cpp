#include "therapy/rng.hpp"

namespace therapy {
namespace {

// Math.imul: the low 32 bits of the product. JavaScript hands those bits back
// as a signed int32; C++ keeps them unsigned. The bit pattern is identical,
// and every later use here is a shift or an xor, which read bits rather than
// magnitude — so the difference never surfaces.
inline std::uint32_t imul(std::uint32_t a, std::uint32_t b) {
    return a * b;
}

}  // namespace

double mulberry32(std::uint32_t a) {
    std::uint32_t t = a + 0x6D2B79F5u;
    t = imul(t ^ (t >> 15), t | 1u);
    t ^= t + imul(t ^ (t >> 7), t | 61u);
    // 4294967296.0 is 2^32, so the result lands in [0, 1): the largest
    // possible numerator is 2^32 - 1.
    return static_cast<double>(t ^ (t >> 14)) / 4294967296.0;
}

Draw draw(std::uint32_t seed, std::uint32_t cursor) {
    return Draw{mulberry32(seed + cursor * 0x9E3779B1u), cursor + 1};
}

Pick pickWeighted(const std::vector<double>& weights, std::uint32_t seed, std::uint32_t cursor) {
    double total = 0;
    for (double w : weights) {
        total += w;
    }
    // Also the guard that keeps the final `weights.size() - 1` below from
    // underflowing on an empty vector: an empty vector totals zero and
    // leaves here.
    if (total <= 0) {
        return Pick{0, cursor};
    }

    const Draw d = draw(seed, cursor);
    double acc = d.value * total;
    for (std::size_t i = 0; i < weights.size(); ++i) {
        acc -= weights[i];
        if (acc <= 0) {
            return Pick{i, d.cursor};
        }
    }
    // Reachable only through floating-point drift: acc should have crossed
    // zero on the last weight. Falling back to the last index keeps the
    // return in range instead of relying on that.
    return Pick{weights.size() - 1, d.cursor};
}

}  // namespace therapy
