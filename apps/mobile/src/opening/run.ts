import {
  CASES,
  THERAPIST_ROLE,
  casesForRole,
  initGame,
  loadCase,
  reducer,
  roleForCase,
  startBlindRun,
} from '@therapy-sim/engine';
import type { GameState, PatientCase, RoleDefinition } from '@therapy-sim/engine';

/**
 * Who is behind the door, and what happens when the player walks through it.
 *
 * Three pure functions, out of the component on purpose. This repository's
 * position is that a rule living in a component cannot be tested, and the
 * opening has exactly three rules worth testing: who gets drawn, that the
 * draw happens before anything animates, and that walking through the door
 * leads into an hour that is already running and still blind. None of those
 * needs a renderer to check, and on this platform a renderer is not cheaply
 * available anyway - the repository holds two React majors at once, React 18
 * for the web app and React 19 for Expo, so there is no single `vitest`
 * environment that can mount a React Native tree beside the web app's tests.
 * Putting the rules here is what keeps them inside the one test command.
 *
 * The web's equivalents live inside `App.tsx` as `drawStranger` and
 * `pickCase`, and are tested through the rendered app. The behaviour is the
 * same and is deliberately the same; what is different is where the seam is.
 */

/**
 * The cases the phone's door is for.
 *
 * The therapist's, and only the therapist's. That is not a phone-specific
 * rule: the web's `playsBlind` says the same thing and for the same reason,
 * which is that withholding a clinician's first briefing is a formulation
 * withheld, while withholding a teacher's briefing would hide the classroom.
 * The difference is that the phone has no role screen to reach another role
 * from, which `App.tsx` already explains, so here it is a filter rather than
 * a branch. The day the phone gets a role list, this is the line to widen,
 * and the shape to widen it into is `playsBlind` in `apps/web/src/ui/App.tsx`.
 */
export const DOOR_CASES: PatientCase[] = casesForRole(CASES, THERAPIST_ROLE);

/**
 * A run the door has been opened on.
 *
 * `key` is a React key and it is here rather than in the component because of
 * what it protects: a reducer's initial state is computed once per mount, so
 * two blind draws that happened to land on the same patient would otherwise
 * reuse the first mount and silently replay the first run. The seed is in the
 * key because the seed is what makes two draws of one patient two different
 * runs. `App.tsx` on the web carries the same field for the same reason.
 */
export type Run = {
  patientCase: PatientCase;
  role: RoleDefinition;
  /** The hour the door opens onto, blind. */
  state: GameState;
  key: string;
};

/**
 * Draw a stranger.
 *
 * `startBlindRun` is a pure function, so the patient is in hand before the
 * first frame of the door: there is no spinner, no skeleton and no "preparing
 * your session" anywhere in this opening, and that is not an optimisation, it
 * is what lets the door be a door. An opening with no loading state in it is
 * itself a quality signal and it is free here.
 */
export function drawStranger(seed: number): Run {
  const { state, patientCase } = startBlindRun(DOOR_CASES, seed);
  return { patientCase, role: roleForCase(patientCase), state, key: `${patientCase.id}:${seed}` };
}

/**
 * Open the door on somebody the player chose from the roster.
 *
 * The same door, with the names showing. Choosing how much you want to know
 * should not also be choosing a different screen, so this returns the same
 * shape the draw does and the frame cannot tell them apart.
 */
export function openOn(caseId: string, seed: number): Run {
  const patientCase = loadCase(caseId);
  return {
    patientCase,
    role: roleForCase(patientCase),
    state: initGame(patientCase, seed, { blind: true }),
    key: `${caseId}:${seed}`,
  };
}

/**
 * Walk in.
 *
 * The door *was* the briefing, so the action that says the briefing is over
 * is dispatched here, where the player pressed it, rather than one screen
 * later. `Session` opens a blind first session on its doorway card, which is
 * the same three facts this frame has just shown at four times the size - the
 * person, the referral, how long the appointment is - and drawing them twice
 * would make the door a step on the way to a screen instead of the arrival it
 * is. `reducer` is pure and `Play` uses a handed-in state verbatim, so this
 * is the same state the phone would have reached from the same press on the
 * doorway card.
 *
 * The doorway card stays in `Session` and is still reached, by a resumed
 * blind save that stopped before its first session. That is the only route
 * left to it, on both builds.
 */
export function enterTheRoom(run: Run): GameState {
  return reducer(run.state, { type: 'START_SESSION' }, run.patientCase);
}
