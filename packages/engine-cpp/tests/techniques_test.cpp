#include <cstdio>
#include <string>
#include <vector>

#include "therapy/techniques.hpp"

// Generated against the TypeScript, not transcribed from reading it. A test
// written by the same eyes that wrote the code tests the eyes, not the code.
// The generator ran resolveTechnique for all eight techniques in every
// scenario below and printed each component with toPrecision(17), which
// round-trips a double exactly. Regenerate the same way if the table
// changes; editing a number here by hand defeats the purpose of the file.
//
// The scenarios fire every branch in the table: each conditional modifier,
// each `replace: true` backfire, both sides of the alliance thresholds at
// 34, 49, 55, 59, 65, 70, 75 and 80, the flag-gated one, insight resistance
// at three levels, and the fatigue rule at one, two, three and six repeats.
// Six also checks that the window truncates to four.
//
// The TypeScript delta is a Partial, so any component it omitted was read as
// zero when these were generated. Proving that is half the point of the
// file: see the note on VitalsDelta in state.hpp for why a missing key and a
// zero do the same thing downstream.

namespace {

int failures = 0;

struct Scenario {
    const char* name;
    double alliance, distress, insight, defenses;
    const char* flag;
    int repeat;
};

const Scenario SCENARIOS[] = {
    {"neutral", 50, 50, 0, 50, "", 0},
    {"high-alliance", 80, 30, 0, 30, "", 0},
    {"low-alliance", 30, 50, 0, 50, "", 0},
    {"a75-def35", 75, 50, 0, 35, "", 0},
    {"high-distress", 50, 75, 0, 50, "", 0},
    {"alliance-49", 49, 50, 0, 50, "", 0},
    {"alliance-59", 59, 50, 0, 50, "", 0},
    {"testing-limits", 50, 50, 0, 50, "testing_limits", 0},
    {"insight-80", 50, 50, 80, 50, "", 0},
    {"insight-37", 70, 40, 37, 40, "", 0},
    {"repeat-1", 50, 50, 0, 50, "", 1},
    {"repeat-2", 50, 50, 0, 50, "", 2},
    {"repeat-3", 50, 50, 0, 50, "", 3},
    {"repeat-6-window", 50, 50, 0, 50, "", 6},
    {"repeat-2-high-ins", 80, 30, 60, 30, "", 2},
};

struct Vector {
    const char* scenario;
    therapy::TechniqueId id;
    double alliance, distress, insight, defenses;
};

const Vector VECTORS[] = {
    {"neutral", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"neutral", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"neutral", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 3.0000000000000000, 3.0000000000000000, 2.0000000000000000},
    {"neutral", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"neutral", therapy::TechniqueId::Interpretation, 0.0000000000000000, 4.0000000000000000, 8.0000000000000000, 5.0000000000000000},
    {"neutral", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"neutral", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 2.0000000000000000, -2.0000000000000000},
    {"neutral", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Reflection, 1.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Validation, 2.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"high-alliance", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 1.0000000000000000, 7.0000000000000000, -2.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Interpretation, 3.0000000000000000, 4.0000000000000000, 8.0000000000000000, -1.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Confrontation, 0.0000000000000000, 8.0000000000000000, 10.000000000000000, 2.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Silence, 3.0000000000000000, 4.0000000000000000, 6.0000000000000000, -2.0000000000000000},
    {"high-alliance", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"low-alliance", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"low-alliance", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"low-alliance", therapy::TechniqueId::OpenQuestion, -4.0000000000000000, 3.0000000000000000, 3.0000000000000000, 10.000000000000000},
    {"low-alliance", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"low-alliance", therapy::TechniqueId::Interpretation, -8.0000000000000000, 8.0000000000000000, 0.0000000000000000, 14.000000000000000},
    {"low-alliance", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"low-alliance", therapy::TechniqueId::Silence, -5.0000000000000000, 4.0000000000000000, 2.0000000000000000, 4.0000000000000000},
    {"low-alliance", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Reflection, 1.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"a75-def35", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 1.0000000000000000, 7.0000000000000000, -2.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Interpretation, 3.0000000000000000, 4.0000000000000000, 8.0000000000000000, -1.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Confrontation, 0.0000000000000000, 8.0000000000000000, 10.000000000000000, 2.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Silence, 3.0000000000000000, 4.0000000000000000, 6.0000000000000000, -2.0000000000000000},
    {"a75-def35", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"high-distress", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"high-distress", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"high-distress", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 3.0000000000000000, 3.0000000000000000, 2.0000000000000000},
    {"high-distress", therapy::TechniqueId::Psychoeducation, -5.0000000000000000, 4.0000000000000000, 0.0000000000000000, 3.0000000000000000},
    {"high-distress", therapy::TechniqueId::Interpretation, 0.0000000000000000, 4.0000000000000000, 8.0000000000000000, 5.0000000000000000},
    {"high-distress", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"high-distress", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 2.0000000000000000, -2.0000000000000000},
    {"high-distress", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"alliance-49", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"alliance-49", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"alliance-49", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 3.0000000000000000, 3.0000000000000000, 2.0000000000000000},
    {"alliance-49", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"alliance-49", therapy::TechniqueId::Interpretation, -8.0000000000000000, 8.0000000000000000, 0.0000000000000000, 14.000000000000000},
    {"alliance-49", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"alliance-49", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 2.0000000000000000, -2.0000000000000000},
    {"alliance-49", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"alliance-59", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 1.0000000000000000, 7.0000000000000000, -2.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Interpretation, 0.0000000000000000, 4.0000000000000000, 8.0000000000000000, 5.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"alliance-59", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 2.0000000000000000, -2.0000000000000000},
    {"alliance-59", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 3.0000000000000000, 4.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"testing-limits", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 3.0000000000000000, 3.0000000000000000, 2.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 5.0000000000000000, -1.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Interpretation, 0.0000000000000000, 4.0000000000000000, 8.0000000000000000, 5.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"testing-limits", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 2.0000000000000000, -2.0000000000000000},
    {"testing-limits", therapy::TechniqueId::Boundary, 5.0000000000000000, 0.0000000000000000, 3.0000000000000000, -4.0000000000000000},
    {"insight-80", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"insight-80", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"insight-80", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 3.0000000000000000, 1.3200000000000001, 2.0000000000000000},
    {"insight-80", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 2.2000000000000002, -1.0000000000000000},
    {"insight-80", therapy::TechniqueId::Interpretation, 0.0000000000000000, 4.0000000000000000, 3.5200000000000000, 5.0000000000000000},
    {"insight-80", therapy::TechniqueId::Confrontation, -12.000000000000000, 12.000000000000000, 0.0000000000000000, 18.000000000000000},
    {"insight-80", therapy::TechniqueId::Silence, 0.0000000000000000, 4.0000000000000000, 0.88000000000000000, -2.0000000000000000},
    {"insight-80", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 1.3200000000000001, 4.0000000000000000},
    {"insight-37", therapy::TechniqueId::Reflection, 4.0000000000000000, -2.0000000000000000, 0.0000000000000000, -3.0000000000000000},
    {"insight-37", therapy::TechniqueId::Validation, 5.0000000000000000, -6.0000000000000000, 0.0000000000000000, -4.0000000000000000},
    {"insight-37", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 1.0000000000000000, 5.1900000000000004, -2.0000000000000000},
    {"insight-37", therapy::TechniqueId::Psychoeducation, 1.0000000000000000, -4.0000000000000000, 3.7100000000000000, -1.0000000000000000},
    {"insight-37", therapy::TechniqueId::Interpretation, 3.0000000000000000, 4.0000000000000000, 5.9299999999999997, -1.0000000000000000},
    {"insight-37", therapy::TechniqueId::Confrontation, -4.0000000000000000, 8.0000000000000000, 7.4100000000000001, 10.000000000000000},
    {"insight-37", therapy::TechniqueId::Silence, 3.0000000000000000, 4.0000000000000000, 4.4500000000000002, -2.0000000000000000},
    {"insight-37", therapy::TechniqueId::Boundary, -3.0000000000000000, 0.0000000000000000, 2.2200000000000002, 4.0000000000000000},
    {"repeat-1", therapy::TechniqueId::Reflection, 2.7999999999999998, -1.3999999999999999, 0.0000000000000000, -2.1000000000000001},
    {"repeat-1", therapy::TechniqueId::Validation, 3.2500000000000000, -3.8999999999999999, 0.0000000000000000, -2.6000000000000001},
    {"repeat-1", therapy::TechniqueId::OpenQuestion, 0.0000000000000000, 2.2500000000000000, 2.2500000000000000, 1.5000000000000000},
    {"repeat-1", therapy::TechniqueId::Psychoeducation, 0.59999999999999998, -2.3999999999999999, 3.0000000000000000, -0.59999999999999998},
    {"repeat-1", therapy::TechniqueId::Interpretation, 0.0000000000000000, 2.7999999999999998, 5.5999999999999996, 3.5000000000000000},
    {"repeat-1", therapy::TechniqueId::Confrontation, -6.0000000000000000, 6.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-1", therapy::TechniqueId::Silence, 0.0000000000000000, 2.6000000000000001, 1.3000000000000000, -1.3000000000000000},
    {"repeat-1", therapy::TechniqueId::Boundary, -2.3999999999999999, 0.0000000000000000, 2.3999999999999999, 3.2000000000000002},
    {"repeat-2", therapy::TechniqueId::Reflection, -0.40000000000000002, -0.80000000000000004, 0.0000000000000000, 1.8000000000000000},
    {"repeat-2", therapy::TechniqueId::Validation, -0.50000000000000000, -1.8000000000000000, 0.0000000000000000, 1.8000000000000000},
    {"repeat-2", therapy::TechniqueId::OpenQuestion, -2.0000000000000000, 1.5000000000000000, 1.5000000000000000, 4.0000000000000000},
    {"repeat-2", therapy::TechniqueId::Psychoeducation, -1.8000000000000000, -0.80000000000000004, 1.0000000000000000, 2.7999999999999998},
    {"repeat-2", therapy::TechniqueId::Interpretation, -2.0000000000000000, 1.6000000000000001, 3.2000000000000002, 5.0000000000000000},
    {"repeat-2", therapy::TechniqueId::Confrontation, -2.0000000000000000, 0.0000000000000000, 0.0000000000000000, 3.0000000000000000},
    {"repeat-2", therapy::TechniqueId::Silence, -2.0000000000000000, 1.2000000000000000, 0.59999999999999998, 2.3999999999999999},
    {"repeat-2", therapy::TechniqueId::Boundary, -3.7999999999999998, 0.0000000000000000, 1.8000000000000000, 5.4000000000000004},
    {"repeat-3", therapy::TechniqueId::Reflection, -3.6000000000000001, -0.20000000000000001, 0.0000000000000000, 5.7000000000000002},
    {"repeat-3", therapy::TechniqueId::Validation, -4.0000000000000000, 0.0000000000000000, 0.0000000000000000, 6.0000000000000000},
    {"repeat-3", therapy::TechniqueId::OpenQuestion, -4.0000000000000000, 0.75000000000000000, 0.75000000000000000, 6.5000000000000000},
    {"repeat-3", therapy::TechniqueId::Psychoeducation, -4.0000000000000000, 0.0000000000000000, 0.0000000000000000, 6.0000000000000000},
    {"repeat-3", therapy::TechniqueId::Interpretation, -4.0000000000000000, 0.40000000000000002, 0.80000000000000004, 6.5000000000000000},
    {"repeat-3", therapy::TechniqueId::Confrontation, -4.0000000000000000, 0.0000000000000000, 0.0000000000000000, 6.0000000000000000},
    {"repeat-3", therapy::TechniqueId::Silence, -4.0000000000000000, 0.0000000000000000, 0.0000000000000000, 6.0000000000000000},
    {"repeat-3", therapy::TechniqueId::Boundary, -5.2000000000000002, 0.0000000000000000, 1.2000000000000000, 7.5999999999999996},
    {"repeat-6-window", therapy::TechniqueId::Reflection, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Validation, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::OpenQuestion, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Psychoeducation, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Interpretation, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Confrontation, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Silence, -6.0000000000000000, 0.0000000000000000, 0.0000000000000000, 9.0000000000000000},
    {"repeat-6-window", therapy::TechniqueId::Boundary, -6.5999999999999996, 0.0000000000000000, 0.59999999999999998, 9.8000000000000007},
    {"repeat-2-high-ins", therapy::TechniqueId::Reflection, -1.6000000000000001, -0.80000000000000004, 0.0000000000000000, 1.8000000000000000},
    {"repeat-2-high-ins", therapy::TechniqueId::Validation, -1.3999999999999999, -1.8000000000000000, 0.0000000000000000, 1.8000000000000000},
    {"repeat-2-high-ins", therapy::TechniqueId::OpenQuestion, -2.0000000000000000, 0.50000000000000000, 2.0299999999999998, 2.0000000000000000},
    {"repeat-2-high-ins", therapy::TechniqueId::Psychoeducation, -1.8000000000000000, -0.80000000000000004, 0.57999999999999996, 2.7999999999999998},
    {"repeat-2-high-ins", therapy::TechniqueId::Interpretation, -0.80000000000000004, 1.6000000000000001, 1.8600000000000001, 2.6000000000000001},
    {"repeat-2-high-ins", therapy::TechniqueId::Confrontation, -2.0000000000000000, 0.0000000000000000, 0.0000000000000000, 3.0000000000000000},
    {"repeat-2-high-ins", therapy::TechniqueId::Silence, -1.1000000000000001, 1.2000000000000000, 1.0400000000000000, 2.3999999999999999},
    {"repeat-2-high-ins", therapy::TechniqueId::Boundary, -3.7999999999999998, 0.0000000000000000, 1.0400000000000000, 5.4000000000000004},
};

const Scenario* scenarioNamed(const std::string& name) {
    for (const Scenario& s : SCENARIOS) {
        if (name == s.name) return &s;
    }
    return nullptr;
}

therapy::GameState stateFor(const Scenario& s, therapy::TechniqueId id) {
    therapy::GameState state;
    state.vitals.alliance = s.alliance;
    state.vitals.distress = s.distress;
    state.vitals.insight = s.insight;
    state.vitals.defenses = s.defenses;
    if (s.flag[0] != '\0') state.flags.push_back(s.flag);
    // The fatigue rule counts this technique's own appearances, so the
    // history is built out of the technique under test.
    for (int i = 0; i < s.repeat; ++i) state.recent_techniques.push_back(id);
    return state;
}

void checkExact(double got, double want, const char* scenario, const char* field) {
    // Exact equality on doubles. Both sides came through the same two-place
    // rounding, so they are bit-identical or the port is wrong. A tolerance
    // would hide precisely the drift this file exists to find.
    if (got == want) return;
    std::printf("  FAIL  %s / %s\n          want %.17g\n          got  %.17g\n",
                scenario, field, want, got);
    ++failures;
}

}  // namespace

int main() {
    using namespace therapy;

    std::printf("resolveTechnique against the TypeScript\n");
    std::string lastScenario;
    int checked = 0;
    for (const Vector& v : VECTORS) {
        if (lastScenario != v.scenario) {
            if (!lastScenario.empty()) std::printf("  ok    %s\n", lastScenario.c_str());
            lastScenario = v.scenario;
        }
        const Scenario* s = scenarioNamed(v.scenario);
        if (!s) {
            std::printf("  FAIL  no scenario named %s\n", v.scenario);
            ++failures;
            continue;
        }
        const VitalsDelta got = resolveTechnique(v.id, stateFor(*s, v.id));
        checkExact(got.alliance, v.alliance, v.scenario, "alliance");
        checkExact(got.distress, v.distress, v.scenario, "distress");
        checkExact(got.insight, v.insight, v.scenario, "insight");
        checkExact(got.defenses, v.defenses, v.scenario, "defenses");
        ++checked;
    }
    if (!lastScenario.empty()) std::printf("  ok    %s\n", lastScenario.c_str());
    std::printf("  (%d resolutions, 4 components each)\n", checked);

    // Properties the vectors cannot state, because they are about the shape
    // of the table rather than about any number in it.
    std::printf("\ntable invariants\n");

    if (allTechniques().size() == 8) {
        std::printf("  ok    eight techniques\n");
    } else {
        std::printf("  FAIL  expected 8 techniques, found %zu\n", allTechniques().size());
        ++failures;
    }

    bool textOk = true;
    bool fatigueOk = true;
    for (const TechniqueProfile& p : allTechniques()) {
        // The labels are Hebrew. Without /utf-8 MSVC reads this source in
        // the system codepage and they come out mangled rather than empty,
        // so an empty one means something worse than a build flag; either
        // way it is worth failing on.
        if (p.label.empty() || p.blurb.empty()) textOk = false;
        if (p.fatigue <= 0 || p.fatigue > 1) fatigueOk = false;
    }
    std::printf(textOk ? "  ok    every technique has a label and a blurb\n"
                       : "  FAIL  a technique is missing its label or blurb\n");
    if (!textOk) ++failures;
    std::printf(fatigueOk ? "  ok    every fatigue value is in (0, 1]\n"
                          : "  FAIL  a fatigue value is out of range\n");
    if (!fatigueOk) ++failures;

    std::printf("\nrepeatsOf\n");
    {
        std::vector<TechniqueId> recent(9, therapy::TechniqueId::Silence);
        const int r = repeatsOf(TechniqueId::Silence, recent);
        if (r == 4) {
            std::printf("  ok    truncates a long history to the window\n");
        } else {
            std::printf("  FAIL  gave %d on nine repeats, expected 4\n", r);
            ++failures;
        }
    }
    {
        // Shorter than the window. In C++ this is where size() - WINDOW
        // wraps to an enormous unsigned value if written carelessly.
        std::vector<TechniqueId> recent{TechniqueId::Silence, therapy::TechniqueId::Reflection};
        const int r = repeatsOf(TechniqueId::Silence, recent);
        if (r == 1) {
            std::printf("  ok    handles a history shorter than the window\n");
        } else {
            std::printf("  FAIL  gave %d on a two-item history, expected 1\n", r);
            ++failures;
        }
    }
    {
        const int r = repeatsOf(TechniqueId::Silence, {});
        if (r == 0) {
            std::printf("  ok    empty history\n");
        } else {
            std::printf("  FAIL  empty history gave %d\n", r);
            ++failures;
        }
    }

    std::printf("\n%s\n", failures ? "FAILURES" : "all green");
    return failures ? 1 : 0;
}
