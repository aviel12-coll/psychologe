#include "therapy/conditions.hpp"

#include <algorithm>

namespace therapy {
namespace {

// The overload trick: builds a callable from a set of lambdas, so std::visit
// can dispatch on the alternative's type the way a switch dispatches on a
// tag. This is the idiom for visiting a variant; it is three lines, and
// worth recognising on sight because it appears in every codebase that uses
// std::variant.
template <typename... Ts>
struct overloaded : Ts... {
    using Ts::operator()...;
};
template <typename... Ts>
overloaded(Ts...) -> overloaded<Ts...>;

}  // namespace

double readStat(const StatRef& ref, const GameState& state) {
    return std::visit(
        overloaded{
            [&](const VitalRef& r) { return state.vitals.*r.key; },
            [&](const TopicTrustRef& r) {
                // Unknown topic means neutral, not zero: trust starts in the
                // middle, and a topic nobody has touched is not distrusted.
                const auto it = state.topic_trust.find(r.topic);
                return it == state.topic_trust.end() ? 50.0 : it->second;
            },
            [&](const SessionIndexRef&) {
                return static_cast<double>(state.session_index);
            },
            [&](const TurnsRemainingRef&) {
                return static_cast<double>(state.turns_remaining);
            },
            [&](const FindingRef& r) {
                if (!state.findings) return -1.0;
                const auto it = state.findings->phq9.find(r.item);
                return it == state.findings->phq9.end()
                           ? -1.0
                           : static_cast<double>(it->second);
            },
            [&](const IdeationFindingRef&) {
                return state.findings ? static_cast<double>(state.findings->ideation)
                                      : 0.0;
            },
        },
        ref);
}

bool evaluate(const Condition& cond, const GameState& state) {
    return std::visit(
        overloaded{
            [](const Always&) { return true; },
            [](const Never&) { return false; },
            [&](const Gte& c) { return readStat(c.stat, state) >= c.value; },
            [&](const Lte& c) { return readStat(c.stat, state) <= c.value; },
            [&](const Flag& c) {
                return std::find(state.flags.begin(), state.flags.end(), c.flag) !=
                       state.flags.end();
            },
            [&](const And& c) {
                return std::all_of(c.of.begin(), c.of.end(), [&](const Condition& k) {
                    return evaluate(k, state);
                });
            },
            [&](const Or& c) {
                return std::any_of(c.of.begin(), c.of.end(), [&](const Condition& k) {
                    return evaluate(k, state);
                });
            },
            // An empty `Not` is a content bug, not a runtime one, so it is
            // treated as the identity rather than crashing a player's
            // session. The content validator is where this gets caught.
            [&](const Not& c) { return c.of ? !evaluate(*c.of, state) : true; },
        },
        cond.node);
}

bool evaluate(const Condition* cond, const GameState& state) {
    return cond == nullptr ? true : evaluate(*cond, state);
}

/* ------------------------------------------------------------ builders */

StatRef vital(double Vitals::*key) { return VitalRef{key}; }
StatRef topic(std::string name) { return TopicTrustRef{std::move(name)}; }

Condition atLeast(StatRef stat, double value) {
    return Condition{Gte{std::move(stat), value}};
}
Condition atMost(StatRef stat, double value) {
    return Condition{Lte{std::move(stat), value}};
}
Condition hasFlag(std::string flag) { return Condition{Flag{std::move(flag)}}; }

Condition noFlag(std::string flag) {
    return Condition{
        Not{std::make_shared<const Condition>(Condition{Flag{std::move(flag)}})}};
}

Condition all(std::vector<Condition> of) { return Condition{And{std::move(of)}}; }
Condition any(std::vector<Condition> of) { return Condition{Or{std::move(of)}}; }

}  // namespace therapy
