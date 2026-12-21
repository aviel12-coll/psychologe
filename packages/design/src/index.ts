/**
 * The design registry, shared by the phone app and the web app.
 *
 * WHY THIS IS ITS OWN PACKAGE, AND NOT PART OF `packages/engine`
 *
 * The engine is the game: a pure reducer over a save, with no React, no
 * DOM, no storage and no network, and its tests assert that emptiness
 * rather than merely enjoying it. `packages/engine-cpp` mirrors parts of it
 * and is checked against the same fixtures.
 *
 * Putting a palette there would break both of those. The C++ port would
 * either have to carry colours it will never render, or the mirror would
 * become partial by design and stop being a thing you can check. And a
 * presentation value living in the reducer is an invitation: the next
 * person with a UI concern finds a UI-shaped file in the game-logic package
 * and adds the second one there, and then a `react-native` import, and the
 * one guarantee the engine makes is gone.
 *
 * So: a separate package, which both apps depend on and neither owns. It
 * imports nothing, which is what lets it be read by Metro, by Vite, and by
 * vitest in plain node, and it is also why the contrast tests can walk it.
 */
export * from './themes';
export * from './css';
export * from './figure';
