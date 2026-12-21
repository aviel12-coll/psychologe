# Blind intake and the arc ending

Two engine entry and exit points, and what a UI has to do with them. The
companion to `assessment-mode.md`, which documents the other ending.

Everything here is exported from `@therapy-sim/engine`. Every function is
pure. The engine knows nothing about roles, routes or storage.

## Why these exist

The case picker names the complaint before the patient has said a word.
A player who reads "ירידה במצב רוח, קשיי שינה, ירידה בתפקוד" off the card has
been handed the answer to the question the hour is supposed to ask. Blind
intake is the other entry point: the case is drawn from the seed, and the
clinical clause is held back until the run is over.

The arc ending exists because an assessment is graded against an authored
truth and an arc has none. There is no formulation to be right about, so the
review reports what happened and why instead of scoring it.

## The interface

```ts
// Drawing the patient. The roster is the CALLER'S choice.
pickCase(cases: PatientCase[], seed: number, cursor?: number)
  : { patientCase: PatientCase; cursor: number }

startBlindRun(
  cases: PatientCase[],
  seed: number,
  options?: { blind?: (c: PatientCase) => boolean },  // default: always blind
): { state: GameState; patientCase: PatientCase }

// What the briefing screen may show on a blind run.
blindIntake(c: PatientCase): BlindIntake
type BlindIntake = {
  caseId: string;
  name: string;
  age: number;
  referral: string;
  openingLine: string | null;   // null when the scene opens on narration
  appointment: { mode: 'arc' | 'assessment'; sessions: number; turnBudget: number };
};

// The pre-session note, or null when this run is not entitled to it yet.
briefingFor(state: GameState, c: PatientCase): string | null

// What was held back, and whether the run has earned it.
intakeReveal(c: PatientCase): { presenting: string; topics: string[] }
intakeRevealed(state: GameState): boolean

// The arc's ending. Null for an assessment case, which has its own debrief.
reviewArc(state: GameState, c: PatientCase): ArcReview | null
```

`GameState.blind` is a required boolean, persisted, schema version 3.

## The order of calls

1. `startBlindRun(roster, seed)`. Keep the returned `patientCase`: every later
   `reducer(state, action, patientCase)` call needs it, and nothing else tells
   you which one you got. `state.caseId` names it, so a save is complete on its
   own and a resume resolves it through `loadCase`.
2. Briefing screen: render `blindIntake(patientCase)`, and render
   `briefingFor(state, patientCase)` only if it is not null.
3. Play the session with the normal actions. Nothing in the loop changes.
4. At `case_closed` or `debrief`, if `intakeRevealed(state)`, show
   `intakeReveal(patientCase)`.
5. For an arc, `reviewArc(state, patientCase)`. Null means assessment: use the
   existing grade debrief and do not draw a second, weaker ending next to it.

## What the UI must not do

The engine cannot enforce any of this, because the UI holds the whole
`PatientCase` object. These are the ways to defeat the feature:

- **Do not read `patientCase.presenting` or `patientCase.topics`** while
  `state.blind && !intakeRevealed(state)`. Those two fields are the entire
  point. `blindIntake` is a positive allowlist so that there is nothing to
  remember not to reach for, but reaching past it works.
- **Do not read `patientCase.sessions[i].briefing` directly.** Always go
  through `briefingFor`. On a blind run the first briefing is withheld
  entirely, because two of the three shipped cases state the complaint in it
  outright: Itay's says he came after a panic attack at work, Yigal's says
  three visits in six months for exhaustion and back pain. A card that is
  redacted and a briefing underneath it that is not would be theatre.
  `briefingFor` returning null means render nothing, not an empty panel and
  not the string "null".
- **Do not render the vitals, ever.** `ArcReview.sessions[].delta` is there so
  a UI can draw the SHAPE of a relationship over six hours. It is a picture,
  not a score. No figure from it belongs in text.
- **Do not add a score.** `ArcReview` has no score, no percentage and nothing
  out of ten, deliberately. Every number on it is a count of moves or turns,
  which is a game mechanic; `MECHANIC_NOTE` is the sentence that says so, and
  it should appear wherever a count does.
- **Do not hold the reveal back from a player who dropped out.** Both endings
  earn it. It is the answer to the question the run was asking, not a reward
  for playing well.

## Dropout

Dropout is an outcome with a cause, not a loss condition. `ArcReview.closing`
opens with the outcome and its cause, and for a dropout it names the session
the patient stopped after and whether the relationship broke in one hour or
wore through. It gets the same structure and the same amount of text as an arc
that finished. Nothing in it calls the player a failure, and the UI should not
add a frame that does.

## Rendering the arc ending

As of `9ac7c4d` neither app calls `reviewArc`. The arc ending is built,
tested and exported, and nothing shows it: `apps/web/src/ui/App.tsx` renders
the last session's notes at `case_closed` and `apps/mobile` renders the same.
Whoever picks that up should know there is no design work left in it.
`ArcReview` is already the view model. Every string on it is finished Hebrew
in the patient's own gender, every count carries its own label, and the file
that builds it is the only place allowed to decide what an ending says.

The whole of it:

```tsx
const review = reviewArc(state, patientCase);
if (!review) return null; // an assessment case, or an arc still running

return (
  <section>
    {review.closing.map((line, i) => (
      <p key={i}>{line}</p>
    ))}

    {review.sessions.map((s) => (
      <article key={s.index}>
        <h3>{`פגישה ${s.index + 1}`}</h3>
        {s.notes.map((n, i) => (
          <p key={i}>{n}</p>
        ))}
      </article>
    ))}

    <ul>
      {review.tally.map((t) => (
        <li key={t.id}>{`${t.label}: ${t.count}`}</li>
      ))}
    </ul>
    <small>{MECHANIC_NOTE}</small>
  </section>
);
```

For a case whose role is not the therapist's, the wording comes from the
case. `reviewArc` reads `presentation.techniqueLabels` for the tally and
`presentation.summaryLines` for the per-session notes, the same two the
authored debrief already used, and `presentation.reviewLines` replaces any
sentence in `closing`. A line may use `{session}`, `{held}` and `{planned}`,
but only where the branch provides it, and `{session}` requires
`presentation.sessionOrdinals`: Hebrew ordinals agree with the noun, so a
case that renames a פגישה to a מפגש and keeps the default feminine ordinals
would say "המפגש השלישית". `validateCase` refuses both mistakes, so neither
can reach a screen.

Three rules about it, all of them already asserted in `review.test.ts`:

- `closing` is prose and its first line is the outcome and its cause. Render it
  as sentences, in order, and do not reorder or summarize it. On a dropout it
  already says which session the patient stopped after, correctly gendered, so
  a UI that writes its own dropout line is writing a second, worse one. The
  hardcoded `'הוא הפסיק להגיע'` at `App.tsx:450` is exactly that, and it is
  masculine for every patient.
- `delta` on each session is there so a UI can draw the *shape* of the six
  hours. It is the hidden model and it is never a figure on screen. Draw it as
  a line or draw nothing.
- `arrival` is four named situations, not four rungs. `insightHeld` is the
  hardest to reach, but `allianceOnly` and `insightAtCost` are not ranked
  against each other and a UI that sorts or scores them is inventing a
  judgement the engine refused to make.

## Roles

The engine has no concept of a role. `pickCase` and `startBlindRun` take the
roster as a parameter, so filtering by role is the caller's job and needs no
engine change:

```ts
startBlindRun(casesForRole('therapist'), seed)
```

One consequence worth knowing: `pickCase` sorts by id and draws uniformly over
whatever it is handed, so a seed is only reproducible against the same roster.
Filtering changes which seed maps to which person. That is harmless for saves,
which store `caseId` and are reloaded by name rather than re-drawn.

Drawing and withholding are separate decisions, and only the first is right in
every room. The withheld first briefing is a clinician's formulation in a
therapy case; in a teacher's case the same paragraph is the classroom, which
lesson and who sits where, and hiding it hides the room rather than a
diagnosis. So `blind` is a predicate over the case that was drawn, which is
the only shape that works: the rule lives in `content/roles.ts`, which the
engine must not import, and the caller cannot know which case it drew until
after the draw.

```ts
startBlindRun(casesForRole(CASES, role.id), seed, {
  blind: () => role.id === THERAPIST_ROLE,
})
```

Both apps ship this behind one button. `roleDrawLabel(role)` is its label and
`role.drawNote` is the sentence under it: who is in the room differs per role,
so the wording is in the role registry with everything else the player reads
that is not dialogue.

Adding fields to `PatientCase` is safe by construction: `blindIntake` builds a
fresh object from named fields, so a new field is withheld from a blind card
by default. If one ever belongs on the card, adding it to `BlindIntake` is a
deliberate edit, and `packages/engine/tests/intake.test.ts` asserts the exact
key set, so the test fails until someone states the intent.

## Determinism

The draw goes through the seeded RNG, never `Math.random`, and the cursor
advances: the patient is the run's first random draw and part of the same
replayable stream as every weighted branch after it. `startBlindRun` hands the
game the cursor AFTER the draw. Starting the session at zero instead would
replay the patient draw as the session's first weighted branch and land
somewhere else; `intake.test.ts` pins the two apart on a seed where they
resolve differently.

## Tests a UI should have

The engine's own guards are in `packages/engine/tests/intake.test.ts` and
`review.test.ts`. These are the ones only a UI can make:

1. A blind briefing screen renders no text containing `patientCase.presenting`.
2. A blind briefing screen renders no topic from `patientCase.topics`.
3. Where the briefing would go, a blind first session renders nothing: no empty
   panel, no "null", no "undefined".
4. A blind run restored from a save still withholds both. This is the one that
   matters most, and the reason `blind` is in state rather than in the view.
5. The draw button opens the run the engine drew, not a fresh game built from
   the same case: assert the saved `seed` and `rngCursor`, not just the name on
   the screen. A rebuilt run would look identical and would replay the draw as
   the session's first weighted branch. `apps/web/tests/draw.test.tsx`.
5. A run started from the picker is unchanged: the briefing and the complaint
   both render as before.
6. The reveal appears at `case_closed` after a completed arc AND after a
   dropout.
7. An assessment case shows the grade debrief and no arc review.
8. No rendered string anywhere contains a vitals figure.
9. If roles are filtered, a blind draw yields only cases for the chosen role.
