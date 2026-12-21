#include "therapy/techniques.hpp"

#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace therapy {
namespace {

const auto ALLIANCE = vital(&Vitals::alliance);
const auto DISTRESS = vital(&Vitals::distress);
const auto DEFENSES = vital(&Vitals::defenses);

/**
 * Two decimal places, rounded the way JavaScript rounds.
 *
 * This is not std::round. JavaScript's Math.round breaks ties toward
 * positive infinity — Math.round(-2.5) is -2 — while std::round breaks them
 * away from zero and gives -3. Most of the numbers in this file are negative
 * at some point, and fatigue scaling lands on exact halves often enough that
 * the difference is not theoretical. Using std::round here would produce a
 * delta that is off by 0.01, which then clamps into a vital, which then
 * changes which conditions fire on a later turn.
 *
 * floor(n * 100 + 0.5) is what Math.round does, for the range of numbers
 * this engine deals in.
 */
double round2(double n) {
    return std::floor(n * 100.0 + 0.5) / 100.0;
}

// The four fields, as pointers-to-member, so add() and scale() are loops
// rather than four copies of the same line. Adding a fifth vital means
// adding it here and nowhere else in this file.
constexpr double VitalsDelta::*DELTA_KEYS[] = {
    &VitalsDelta::alliance,
    &VitalsDelta::distress,
    &VitalsDelta::insight,
    &VitalsDelta::defenses,
};

VitalsDelta add(VitalsDelta a, const VitalsDelta& b) {
    for (auto key : DELTA_KEYS) {
        a.*key += b.*key;
    }
    return a;
}

VitalsDelta scale(VitalsDelta d, double factor) {
    for (auto key : DELTA_KEYS) {
        d.*key = round2(d.*key * factor);
    }
    return d;
}

double insightScale(double current) {
    return 1.0 - (current / 100.0) * INSIGHT_RESISTANCE;
}

// Named so the table below reads as a table. Field order is alliance,
// distress, insight, defenses; C++17 has no designated initialisers, so the
// order is the only thing naming these, which is a good reason to keep the
// struct small and never reorder it.
constexpr VitalsDelta delta(double alliance, double distress, double insight, double defenses) {
    return VitalsDelta{alliance, distress, insight, defenses};
}

std::vector<TechniqueProfile> buildTechniques() {
    std::vector<TechniqueProfile> out;

    out.push_back(TechniqueProfile{
        TechniqueId::Reflection, "שיקוף", "להחזיר למטופל את מה שאמר, במילים שלו.",
        delta(4, -2, 0, -3),
        {
            // Safe, but it buys nothing once rapport is already there: the
            // cost of the safe move is that the hour goes nowhere.
            {atLeast(ALLIANCE, 75), delta(-3, 0, 0, 0), false},
        },
        0.3});

    out.push_back(TechniqueProfile{
        TechniqueId::Validation, "תיקוף", "להכיר ברגש כלגיטימי ומובן.",
        delta(5, -6, 0, -4),
        {
            {atLeast(ALLIANCE, 80), delta(-3, 0, 0, 0), false},
        },
        0.35});

    out.push_back(TechniqueProfile{
        TechniqueId::OpenQuestion, "שאלה פתוחה", "להזמין את המטופל להרחיב.",
        delta(0, 3, 3, 2),
        {
            {atLeast(ALLIANCE, 55), delta(0, -2, 4, -4), false},
            {atMost(ALLIANCE, 34), delta(-4, 0, 0, 8), false},
        },
        0.25});

    out.push_back(TechniqueProfile{
        TechniqueId::Psychoeducation, "פסיכואדוקציה", "להסביר מה קורה לו, במונחים מקצועיים נגישים.",
        delta(1, -4, 5, -1),
        {
            // Explaining the nervous system to someone mid-panic reads as
            // not being heard.
            {atLeast(DISTRESS, 70), delta(-5, 4, 0, 3), true},
        },
        0.4});

    out.push_back(TechniqueProfile{
        TechniqueId::Interpretation, "פרשנות", "להציע קשר שהמטופל עוד לא עשה בעצמו.",
        delta(0, 4, 8, 5),
        {
            {atMost(ALLIANCE, 49), delta(-8, 8, 0, 14), true},
            {atLeast(ALLIANCE, 70), delta(3, 0, 0, -6), false},
        },
        0.3});

    out.push_back(TechniqueProfile{
        TechniqueId::Confrontation, "עימות", "להצביע על סתירה בין מה שהוא אומר למה שהוא עושה.",
        delta(-4, 8, 10, 10),
        {
            {atMost(ALLIANCE, 59), delta(-12, 12, 0, 18), true},
            {all({atLeast(ALLIANCE, 75), atMost(DEFENSES, 40)}), delta(4, 0, 0, -8), false},
        },
        0.5});

    out.push_back(TechniqueProfile{
        TechniqueId::Silence, "שתיקה", "לא למלא את החלל. לתת לו לעבוד.",
        delta(0, 4, 2, -2),
        {
            {atLeast(ALLIANCE, 65), delta(3, 0, 4, 0), false},
            {atMost(ALLIANCE, 39), delta(-5, 0, 0, 6), false},
        },
        0.35});

    out.push_back(TechniqueProfile{
        TechniqueId::Boundary, "הצבת גבול", "להגיד בבירור מה אפשר ומה לא, בלי להתנצל.",
        delta(-3, 0, 3, 4),
        {
            // When the patient is testing the frame, holding it is the
            // alliance move, not the cold one.
            {hasFlag("testing_limits"), delta(8, 0, 0, -8), false},
        },
        0.2});

    return out;
}

}  // namespace

const std::vector<TechniqueProfile>& allTechniques() {
    // Built on first call rather than at static-initialisation time. The
    // profiles hold Conditions, which hold std::string and std::shared_ptr,
    // and a namespace-scope object of that shape would be at the mercy of
    // initialisation order across translation units.
    static const std::vector<TechniqueProfile> table = buildTechniques();
    return table;
}

const TechniqueProfile& techniqueProfile(TechniqueId id) {
    for (const TechniqueProfile& p : allTechniques()) {
        if (p.id == id) return p;
    }
    throw std::out_of_range("unknown technique id");
}

const std::string& techniqueLabel(TechniqueId id) {
    return techniqueProfile(id).label;
}

int repeatsOf(TechniqueId id, const std::vector<TechniqueId>& recent) {
    // The TypeScript writes recent.slice(-FATIGUE_WINDOW), which quietly
    // yields the whole array when it is shorter than the window. Spelled out
    // here, because `size() - FATIGUE_WINDOW` on a shorter vector wraps to an
    // enormous unsigned value rather than going negative.
    const std::size_t start =
        recent.size() > FATIGUE_WINDOW ? recent.size() - FATIGUE_WINDOW : std::size_t{0};

    int count = 0;
    for (std::size_t i = start; i < recent.size(); ++i) {
        if (recent[i] == id) ++count;
    }
    return count;
}

VitalsDelta resolveTechnique(TechniqueId id, const GameState& state) {
    const TechniqueProfile& profile = techniqueProfile(id);
    VitalsDelta result = profile.base;

    for (const Modifier& mod : profile.modifiers) {
        if (!evaluate(mod.when, state)) continue;
        result = mod.replace ? mod.delta : add(result, mod.delta);
    }

    const int repeats = repeatsOf(id, state.recent_techniques);
    if (repeats > 0) {
        result = scale(result, std::max(0.0, 1.0 - profile.fatigue * repeats));
    }
    // Beyond diminishing returns: hammering one move actively costs you.
    if (repeats >= 2) {
        const double n = repeats - 1;
        result = add(result, delta(-2.0 * n, 0, 0, 3.0 * n));
    }

    // Gains only. The TypeScript guards on `!== undefined && > 0`; with a
    // struct a missing field is already zero, and zero is not greater than
    // zero, so the guard collapses to this.
    if (result.insight > 0) {
        result.insight = result.insight * insightScale(state.vitals.insight);
    }

    // Normalise the rounding: insightScale above is the one step that does
    // not round, and the fatigue branch may not have run at all.
    return scale(result, 1.0);
}

}  // namespace therapy
