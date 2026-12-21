import { initGame } from './reducer';
import { pickWeighted } from './rng';
import type { GameState, PatientCase } from './types';

/**
 * Walking in without being told who you are about to meet.
 *
 * The picker screen names the complaint before the patient has said a word:
 * "ירידה במצב רוח, קשיי שינה, ירידה בתפקוד" sits on the card, and a player
 * who reads it has already been handed the answer to the question the hour
 * is supposed to ask. This module is the other entry point, where the case
 * is drawn rather than chosen and the clinical clause is held back until
 * the run is over.
 *
 * ## What is withheld, and the rule that decides it
 *
 * The player may know what an intake form would tell them, and nothing a
 * clinician would otherwise have to earn.
 *
 *  - `presenting`: **withheld.** This is the whole point. It is not an
 *    administrative fact; it is somebody else's formulation, in clinical
 *    vocabulary, arrived at before this session. A real referral note often
 *    does carry a line like it, which is exactly the problem: reading it
 *    first is how a clinician stops listening and starts confirming, and
 *    the game cannot teach against that failure while committing it on the
 *    first screen.
 *
 *  - `topics`: **withheld.** The list of areas the case treats as
 *    sensitive is the map of where the pain is. Nobody hands you that.
 *    It is not rendered on today's card either, but it is on the case
 *    object, so a redaction that left it reachable would not be one.
 *
 *  - `openingLine`: **shown**, and this is the substitution, not a
 *    concession. It is something the patient says, in their own words, at
 *    a moment the player is present for. Replacing the clause with the
 *    quote is the feature: the card stops describing a diagnosis and starts
 *    reporting a person.
 *
 *  - `referral`: **shown.** "אשתו קבעה את התור" is who made the
 *    appointment. That is the front desk's knowledge, it is on the form,
 *    and it is a sentence about a marriage rather than a symptom list.
 *
 *  - `name` and `age`: **shown**, and this is the arguable one. Hiding
 *    them is tempting, because a blank card feels more blind. It would be
 *    the wrong kind of blind. You are never handed an anonymous person: the
 *    receptionist says a name, the file has a date of birth, and in Hebrew
 *    the name is also how you learn which forms of address to use, which is
 *    load-bearing here because every observational line in `signals.ts` is
 *    written twice for exactly that reason. Withholding the name would hide
 *    an administrative fact in order to simulate ignorance the clinician
 *    does not actually have, and it would cost the thing the card is for,
 *    which is meeting someone rather than opening a file.
 *
 *  - The appointment type, an assessment hour or an arc of six: **shown.**
 *    You know what you booked. It is also the player's only honest signal
 *    about how much room the hour has, and hiding the length of the session
 *    is a UI trick rather than a clinical unknown.
 *
 *  - `truth`: withheld, as it always was. Nothing here loosens that.
 *
 * The reveal is at the end, in `intakeReveal`, where the player finds out
 * what they were actually sitting with. Not mid-run: a reveal in the middle
 * would just be the old card arriving late, after it could still do damage.
 */

/* ----------------------------------------------------- the drawing */

/**
 * Pick a case from the seed.
 *
 * Through the engine's RNG, never `Math.random`, and the cursor advances,
 * which makes the choice of patient the run's first random draw and part of
 * the same replayable stream as every weighted branch after it. A save is
 * `{ seed, rngCursor }`; starting blind at cursor 0 and handing the game
 * cursor 1 means a replay of that seed meets the same person.
 *
 * Equal weights: a uniform draw over whoever is on the roster, with no
 * case more likely than another.
 *
 * Sorted by id first, and that is not tidiness. `pickWeighted` resolves by
 * index, so without a fixed order the patient a seed selects would depend
 * on the declaration order of the `CASES` literal, and reordering that
 * literal, or adding a case anywhere but the end, would silently change
 * which person an existing seed opens. Sorting by id makes the mapping a
 * function of the roster's contents rather than of its spelling. Adding a
 * case still reshuffles seeds, which is unavoidable and harmless: a save
 * stores `caseId`, so a run already in progress is loaded by name and never
 * re-drawn.
 */
export function pickCase(
  cases: PatientCase[],
  seed: number,
  cursor = 0,
): { patientCase: PatientCase; cursor: number } {
  if (cases.length === 0) throw new Error('pickCase: no cases to pick from');
  const roster = [...cases].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const picked = pickWeighted(
    roster.map(() => 1),
    seed,
    cursor,
  );
  return { patientCase: roster[picked.index]!, cursor: picked.cursor };
}

/**
 * The whole entry point: draw a patient and open the run blind.
 *
 * Returns the case alongside the state because the caller needs it for
 * every subsequent `reducer(state, action, patientCase)` call and has no
 * other way to learn which one it got. `state.caseId` names it, so a save
 * is complete on its own and a reload resolves the case through
 * `loadCase`, as the picker route already does.
 *
 * The seed is the caller's: the app is where entropy is allowed to live,
 * and one `Math.random()` at that boundary is what the web build already
 * does to seed a chosen run. Everything downstream of the seed, the
 * patient included, is deterministic.
 *
 * ## Why `blind` is a predicate and not a flag
 *
 * Drawing somebody and withholding their formulation are two different
 * things, and only one of them is always right. The withheld first
 * briefing is a clinician's formulation in a therapy case; in a teacher's
 * case the same paragraph is the classroom, which lesson and who sits
 * where, and hiding that hides the room rather than a diagnosis. Both apps
 * already make that call per case through `roleForCase`.
 *
 * The rule therefore cannot live here: roles are content, content imports
 * the engine, and the engine reaching back is the cycle that keeps the
 * reducer portable. It cannot be a boolean argument either, because the
 * caller does not know which case the draw will land on until after the
 * draw. A predicate over the drawn case is what is left, and it keeps the
 * one invariant worth encapsulating, that the game starts at the cursor
 * after the draw, in one place.
 *
 * The default is still a fully blind run, which is what the phone asks for
 * and what the name says.
 */
export function startBlindRun(
  cases: PatientCase[],
  seed: number,
  options: { blind?: (c: PatientCase) => boolean } = {},
): { state: GameState; patientCase: PatientCase } {
  const { patientCase, cursor } = pickCase(cases, seed);
  return {
    patientCase,
    state: initGame(patientCase, seed, {
      blind: options.blind ? options.blind(patientCase) : true,
      rngCursor: cursor,
    }),
  };
}

/* ------------------------------------------------------ redaction */

/**
 * Everything the briefing screen is allowed to know about a blind run.
 *
 * A positive list rather than a `delete`: the UI gets exactly the fields it
 * may render, so there is nothing to remember not to reach for. The type is
 * the contract. If a later field on `PatientCase` belongs on the card,
 * adding it here is a deliberate line of code and the argument above is
 * sitting directly over it.
 */
export type BlindIntake = {
  caseId: string;
  name: string;
  age: number;
  referral: string;
  /** Their first line, if the scene opens on speech rather than narration. */
  openingLine: string | null;
  /**
   * One hour or an arc, how long the arc is, and how many turns the first
   * hour has.
   *
   * The turn budget is here because the briefing it normally arrives in is
   * withheld on a blind run, and it is not a secret: it is how much room
   * the session has, which the player must know in order to spend it. See
   * `briefingFor` below for why the prose around it could not come too.
   */
  appointment: { mode: 'arc' | 'assessment'; sessions: number; turnBudget: number };
};

/**
 * `openingLine` duplicated from `content/picker.ts` rather than imported,
 * because the import would point the wrong way: `content` depends on
 * `engine`, and the engine reaching back into content is the cycle that
 * keeps the reducer portable. It is four lines and the reason it returns
 * null for a narration opener is the same one stated there, that a stage
 * direction in quotation marks is a lie about who spoke.
 */
function firstSpokenLine(c: PatientCase): string | null {
  const node = c.nodes[c.sessions[0]?.entryNode ?? ''];
  return node?.speaker === 'patient' ? node.text : null;
}

export function blindIntake(c: PatientCase): BlindIntake {
  return {
    caseId: c.id,
    name: c.name,
    age: c.age,
    referral: c.referral,
    openingLine: firstSpokenLine(c),
    appointment: {
      mode: c.mode === 'assessment' ? 'assessment' : 'arc',
      sessions: c.sessions.length,
      turnBudget: c.sessions[0]?.turnBudget ?? 0,
    },
  };
}

/**
 * The pre-session note, or nothing if this run is not entitled to it yet.
 *
 * The first session's briefing is the leak nobody would look for. Every
 * shipped case opens with the therapist's own summary of the referral, and
 * two of the three state the complaint in it outright: Itay's says he came
 * after a panic attack at work, Yigal's says three visits in six months for
 * exhaustion and back pain. Those are the formulation, arriving a screen
 * later than the card and doing the same damage. A blind entry point that
 * redacted the card and then printed the briefing underneath it would be
 * theatre.
 *
 * So on a blind run the first briefing is withheld entirely, rather than
 * edited. Editing it is the obvious alternative and it is worse: the
 * briefings are authored prose doing several jobs in one paragraph, and
 * there is no way to split the complaint out of "הגיע אחרי התקף חרדה
 * בעבודה" that leaves a sentence worth reading. The one thing in them the
 * player genuinely needs, the turn budget, is on `BlindIntake` instead.
 *
 * Only the first. Later briefings in an arc are the therapist's notes on
 * someone they have now met for an hour, which is exactly what they should
 * be, and by session four the player knows more about his father than the
 * note does.
 */
export function briefingFor(state: GameState, c: PatientCase): string | null {
  if (state.blind && state.sessionIndex === 0) return null;
  return c.sessions[state.sessionIndex]?.briefing ?? null;
}

/** What was held back, for the end of the run. */
export type IntakeReveal = {
  /** The clause the card did not show. */
  presenting: string;
  /** The areas the case treats as sensitive. */
  topics: string[];
};

export function intakeReveal(c: PatientCase): IntakeReveal {
  return { presenting: c.presenting, topics: [...c.topics] };
}

/**
 * Whether a blind run has reached the point where the reveal is honest.
 *
 * Both endings count, and `case_closed` counts whether the patient
 * completed the arc or walked out: a player who lost the alliance in
 * session two still gets to find out who they were sitting with. Holding
 * the reveal back from them would make it a reward for playing well, and it
 * is not a reward. It is the answer to the question the run was asking.
 */
export function intakeRevealed(state: GameState): boolean {
  return !state.blind || state.phase === 'debrief' || state.phase === 'case_closed';
}
