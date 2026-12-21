#pragma once

#include <cstddef>
#include <string>
#include <vector>

#include "therapy/conditions.hpp"
#include "therapy/state.hpp"

/**
 * The design pillar, ported from packages/engine/src/engine/techniques.ts.
 *
 * An intervention is not a fixed number of points. It is a function of the
 * patient's current state: the same interpretation that produces insight at
 * a high alliance produces a rupture at a low one. That conditionality is
 * the whole game — the player is learning timing, not a lookup table.
 *
 * Which is why this file is mostly data and why the data is built out of the
 * condition language rather than out of `if`. A technique is a row in a
 * table; adding one should not mean writing any logic.
 */

namespace therapy {

/**
 * A state-dependent adjustment to a technique's effect.
 *
 * `replace` is the one that matters. A modifier that merely adds makes a
 * badly-timed move weaker; a modifier that replaces makes it a different
 * move. Confrontation at a low alliance does not give less insight, it gives
 * none and costs twelve points of alliance. Backfires, not penalties.
 */
struct Modifier {
    Condition when;
    VitalsDelta delta;
    bool replace = false;
};

struct TechniqueProfile {
    TechniqueId id;
    std::string label;
    std::string blurb;
    VitalsDelta base;
    std::vector<Modifier> modifiers;
    /** 0..1 — how fast repeated use within the window loses value. */
    double fatigue = 0;
};

/** How many recent turns the fatigue rule looks back over. */
constexpr std::size_t FATIGUE_WINDOW = 4;

/**
 * How much harder the last realization is than the first.
 *
 * Over a six-session arc every technique grants a little insight, and across
 * forty turns that compounds until insight is free and the only constraint
 * left is the alliance — which collapses the game to one dimension. Later
 * insight costs more, both because it is true and because it keeps both axes
 * live to the end of the arc. Gains only: losing ground is never discounted.
 */
constexpr double INSIGHT_RESISTANCE = 0.7;

/** The table. Built once, on first use, and never mutated. */
const std::vector<TechniqueProfile>& allTechniques();

/** Throws std::out_of_range on an id outside the enum. */
const TechniqueProfile& techniqueProfile(TechniqueId id);

const std::string& techniqueLabel(TechniqueId id);

/** How many times this technique appears in the recent window. */
int repeatsOf(TechniqueId id, const std::vector<TechniqueId>& recent);

/**
 * Resolve an intervention against the live state.
 * Pure: same state in, same delta out.
 */
VitalsDelta resolveTechnique(TechniqueId id, const GameState& state);

}  // namespace therapy
