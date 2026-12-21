/**
 * Everything an app needs, so the same engine runs the web build, the phone
 * build and the balance scripts without a line of difference.
 *
 * The simulation core is pure: no React, no DOM, no storage, no network, no
 * clock and no `Math.random` anywhere in the reducer, the conditions, the
 * effects, the techniques, the signals or the content. That is a property its
 * tests assert by running in plain node, and the reason a balance script and a
 * phone can trust the same numbers.
 *
 * The exception is `./engine/input`, exported below, which is the free-text
 * classifier: it holds the one `fetch`, the one device id and the one
 * `localStorage` probe in the package, each feature-detected and documented
 * where it sits. It is deliberately on the other side of the reducer, which
 * takes an already-computed `Classification` on the action rather than going
 * to the network itself. This docstring used to claim the whole package had no
 * storage and no network transport while exporting both, which is the kind of
 * promise that stops a reviewer from looking.
 */
export * from './engine/types';
export * from './engine/rng';
export * from './engine/conditions';
export * from './engine/effects';
export * from './engine/techniques';
export * from './engine/signals';
export * from './engine/reducer';
export * from './engine/intake';
export * from './engine/review';
export * from './engine/presentation';
export * from './engine/save';
export * from './engine/assessment/types';
export * from './engine/assessment/disclosure';
export * from './engine/assessment/scoring';
export * from './engine/input';
export * from './engine/input/respond';
export * from './content';
