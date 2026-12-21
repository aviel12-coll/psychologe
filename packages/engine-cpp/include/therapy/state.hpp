#pragma once

#include <map>
#include <optional>
#include <string>
#include <vector>

// The patient's state, as much of it as the condition evaluator needs.
//
// This mirrors packages/engine/src/engine/types.ts. The two must agree
// exactly: the whole point of this port is that the same case, played with
// the same seed, produces the same output in both, so any drift here is a
// bug rather than a style choice.
//
// It is deliberately a plain value type. There is no inheritance, nothing
// virtual and no owning pointer, because the TypeScript engine is a pure
// function of (state, action) and copying a state is something the reducer
// does constantly. Making the copy cheap and obvious matters more here than
// saving a few bytes.

namespace therapy {

// The four hidden numbers. The player never sees them; they read behaviour.
struct Vitals {
    double alliance = 0;
    double distress = 0;
    double insight = 0;
    double defenses = 0;
};

/**
 * A change to the vitals.
 *
 * In TypeScript this is `Partial<Vitals>`, where a missing key and a zero
 * are different things. Here it is four plain doubles, which is a deliberate
 * narrowing, and the argument for it is worth stating because it is the kind
 * of thing a reviewer should push back on.
 *
 * The difference is unobservable. The only consumer is applyDelta, which
 * skips a missing key and otherwise writes clamp100(current + change). For a
 * change of zero that is clamp100(current), and every vital is already the
 * output of clamp100 — rounded to two places and inside [0, 100] — so it is
 * the identity. Missing and zero therefore do the same thing.
 *
 * That rests on vitals always being normalised, which is a real precondition
 * rather than an obvious truth: a case authored with alliance 33.333 would
 * break it. techniques_test.cpp checks the equivalence against deltas taken
 * from the TypeScript, and the content schema is where the precondition
 * belongs once there is a reason to enforce it.
 *
 * What the narrowing buys: no optional to unwrap at every use, a type that
 * fits in four registers, and arithmetic that reads like arithmetic.
 */
struct VitalsDelta {
    double alliance = 0;
    double distress = 0;
    double insight = 0;
    double defenses = 0;
};

/**
 * The eight interventions.
 *
 * An enum class rather than strings: the compiler then checks that a switch
 * covers every one, which is the property the TypeScript gets from its union
 * type and the thing most worth keeping across the port. Plain `enum` would
 * leak these names into the surrounding scope and convert to int on its own.
 */
enum class TechniqueId {
    Reflection,
    Validation,
    OpenQuestion,
    Psychoeducation,
    Interpretation,
    Confrontation,
    Silence,
    Boundary,
};

// What the player has learned by asking. Absent means never asked, which is
// not the same as asked and told nothing — see readStat's -1.
struct Findings {
    std::map<std::string, int> phq9;
    int ideation = 0;
};

struct GameState {
    Vitals vitals;
    std::map<std::string, double> topic_trust;
    std::vector<std::string> flags;

    // Every technique used this session, oldest first. The fatigue rule reads
    // the tail of it; nothing else does.
    std::vector<TechniqueId> recent_techniques;

    int session_index = 0;
    int turns_remaining = 0;

    // Assessment mode only. An arc case has no findings at all, and the
    // difference is load-bearing: std::optional says that in the type rather
    // than in a comment.
    std::optional<Findings> findings;
};

}  // namespace therapy
