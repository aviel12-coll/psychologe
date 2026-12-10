#include <cstdio>
#include <string>

#include "therapy/conditions.hpp"

// These are the same cases as packages/engine/tests/conditions.test.ts, in
// the same order and with the same numbers. That is the point: when the
// whole engine is ported, the two implementations get the same inputs and
// must produce the same outputs, so the tests have to line up too.
//
// No test framework yet, on purpose. The first thing to get working on a new
// toolchain is a build that compiles, links and runs — adding a dependency
// that downloads at configure time only puts another thing between you and
// a green run. Catch2 goes in once this works.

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

therapy::GameState stateWith(double alliance, double defenses = 0) {
    therapy::GameState s;
    s.vitals.alliance = alliance;
    s.vitals.defenses = defenses;
    return s;
}

}  // namespace

int main() {
    using namespace therapy;

    std::printf("conditions\n");

    {
        const auto s = stateWith(72);
        check(readStat(vital(&Vitals::alliance), s) == 72, "reads a vital");
    }

    {
        GameState s;
        check(readStat(topic("nope"), s) == 50,
              "defaults unknown topic trust to 50 rather than 0");
    }

    {
        GameState s;
        check(evaluate(nullptr, s), "treats a missing condition as always true");
    }

    {
        const auto s = stateWith(50);
        check(evaluate(atLeast(vital(&Vitals::alliance), 50), s),
              "gte is inclusive at the boundary");
        check(evaluate(atMost(vital(&Vitals::alliance), 50), s),
              "lte is inclusive at the boundary");
        check(!evaluate(atLeast(vital(&Vitals::alliance), 51), s),
              "gte is false just above");
    }

    {
        auto s = stateWith(60, 30);
        s.flags.push_back("ruptured");

        check(evaluate(all({atLeast(vital(&Vitals::alliance), 55),
                            atMost(vital(&Vitals::defenses), 40)}),
                       s),
              "and: both true");
        check(!evaluate(all({atLeast(vital(&Vitals::alliance), 80),
                             atMost(vital(&Vitals::defenses), 40)}),
                        s),
              "and: one false");
        check(evaluate(any({atLeast(vital(&Vitals::alliance), 80),
                            hasFlag("ruptured")}),
                       s),
              "or: one true");
        check(!evaluate(noFlag("ruptured"), s), "not: flag present");
        check(evaluate(noFlag("saw_pattern"), s), "not: flag absent");
    }

    {
        // The distinction the comment in readStat is about: a domain nobody
        // asked about reads -1, while one asked and answered "not at all"
        // reads 0. Content branches on it, so it has to survive the port.
        GameState unasked;
        check(readStat(FindingRef{"mood"}, unasked) == -1,
              "a finding never asked about is -1");

        GameState asked;
        asked.findings = Findings{};
        asked.findings->phq9["mood"] = 0;
        check(readStat(FindingRef{"mood"}, asked) == 0,
              "a finding answered 'not at all' is 0");
    }

    std::printf("\n%s\n", failures == 0 ? "all green" : "FAILURES");
    return failures == 0 ? 0 : 1;
}
