#pragma once

#include <memory>
#include <string>
#include <variant>
#include <vector>

#include "therapy/state.hpp"

// "Is this move allowed right now?" — the small condition language the
// content is written in.
//
// In TypeScript a condition is a discriminated union and the compiler sorts
// it out for free:
//
//     type Condition =
//       | { op: 'always' }
//       | { op: 'gte'; stat: StatRef; value: number }
//       | { op: 'and'; of: Condition[] }
//
// C++ has no such thing built in, so this is std::variant — a value that
// holds exactly one of a fixed set of types, and knows which. The switch
// over `cond.op` becomes std::visit, and the compiler still checks that
// every case is handled.
//
// Two decisions worth being able to defend:
//
//   1. `Not` holds a std::shared_ptr<const Condition>, not a Condition.
//      A variant has to know how big its alternatives are, and a Condition
//      that directly contained a Condition would be infinitely large. The
//      pointer breaks that cycle. `And` and `Or` need no pointer: a
//      std::vector is already just a pointer and two sizes, whatever it
//      holds.
//
//   2. shared_ptr<const> rather than unique_ptr. Conditions are authored
//      data, read many times and never modified, so sharing one is safe and
//      copying a Condition stays trivial. unique_ptr would make Condition
//      move-only and force a hand-written deep copy — real work, for an
//      ownership model this data does not need.

namespace therapy {

/* ------------------------------------------------------------ stat refs */

// Which number a condition is asking about. Also a variant: six shapes, no
// common base class, nothing virtual.
struct VitalRef {
    // Pointer-to-member: picks one field of Vitals without a switch.
    double Vitals::*key;
};
struct TopicTrustRef {
    std::string topic;
};
struct SessionIndexRef {};
struct TurnsRemainingRef {};
struct FindingRef {
    std::string item;
};
struct IdeationFindingRef {};

using StatRef = std::variant<VitalRef, TopicTrustRef, SessionIndexRef,
                             TurnsRemainingRef, FindingRef, IdeationFindingRef>;

/* ----------------------------------------------------------- conditions */

struct Condition;

struct Always {};
struct Never {};
struct Gte {
    StatRef stat;
    double value;
};
struct Lte {
    StatRef stat;
    double value;
};
struct Flag {
    std::string flag;
};
struct And {
    std::vector<Condition> of;
};
struct Or {
    std::vector<Condition> of;
};
struct Not {
    std::shared_ptr<const Condition> of;
};

struct Condition {
    std::variant<Always, Never, Gte, Lte, Flag, And, Or, Not> node;
};

/* ------------------------------------------------------------- reading */

// The number a condition is asking about.
//
// Note the -1 for a finding that was never asked about. Zero would mean
// "asked, and the answer was none", and the content needs to tell those
// apart — a domain nobody enquired about is not a domain that came back
// clean.
double readStat(const StatRef& ref, const GameState& state);

// An absent condition is true: content leaves `requires` off when a move is
// always available, and that should not have to be written out.
bool evaluate(const Condition* cond, const GameState& state);
bool evaluate(const Condition& cond, const GameState& state);

/* ------------------------------------------------------------ builders */
//
// The content reads as prose with these, exactly as it does in TypeScript:
//     atLeast(vital(&Vitals::alliance), 55)

StatRef vital(double Vitals::*key);
StatRef topic(std::string name);

Condition atLeast(StatRef stat, double value);
Condition atMost(StatRef stat, double value);
Condition hasFlag(std::string flag);
Condition noFlag(std::string flag);
Condition all(std::vector<Condition> of);
Condition any(std::vector<Condition> of);

}  // namespace therapy
