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
    int session_index = 0;
    int turns_remaining = 0;

    // Assessment mode only. An arc case has no findings at all, and the
    // difference is load-bearing: std::optional says that in the type rather
    // than in a comment.
    std::optional<Findings> findings;
};

}  // namespace therapy
