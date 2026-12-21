import { CASES } from '@therapy-sim/engine';
import type { GameState, Phase } from '@therapy-sim/engine';
import { Button } from './Button';

/**
 * What happens when you come back.
 *
 * The browser half of saving has existed in `src/app/save.ts` since the save
 * format did, with nothing importing it. So the web build had no save and no
 * resume at all: closing the tab ended the run, while the same run on the
 * phone survived the screen locking. Everything underneath was already
 * there and tested, the format, the migration chain, the adapter; only this
 * was missing.
 *
 * The choice is put in front of the player rather than taken for them, which
 * is the argument the phone's version of this screen makes and it holds here
 * too: neither default is safe. Resuming silently drops someone back into a
 * conversation they may have walked away from on purpose, and starting fresh
 * silently throws away a session they were in the middle of. A browser tab
 * is if anything the better case for asking, because a tab gets closed by
 * accident in a way a phone app does not.
 *
 * What it must not do is say who the patient is. A blind run is blind after
 * a reload, which is why `blind` lives in state, and a resume screen that
 * helpfully summarized the case would hand over the withheld complaint on
 * the way back in. So this shows a name, an age and where in the run they
 * stopped, and nothing clinical: no presenting complaint, no topics, no
 * vitals.
 */

const WHERE: Record<Phase, string> = {
  briefing: 'לפני תחילת הפגישה',
  in_session: 'באמצע הפגישה',
  session_summary: 'בסיכום הפגישה',
  case_closed: 'בסוף התיק',
  formulation: 'בשלב ההערכה',
  disposition: 'בשלב ההחלטה',
  debrief: 'בסיכום',
};

export function Resume({
  state,
  onContinue,
  onFresh,
}: {
  state: GameState;
  onContinue: () => void;
  onFresh: () => void;
}) {
  const c = CASES[state.caseId];
  const spoken = state.transcript.filter((e) => e.who !== 'narration').length;

  return (
    <main>
      <header>
        <h1>עצרת באמצע</h1>
      </header>

      <section className="card">
        <h2>{c ? `${c.name}, ${c.age}` : state.caseId}</h2>
        <p className="muted">
          {WHERE[state.phase]}
          {spoken > 0 ? ` · ${spoken} שורות בתמלול` : ''}
        </p>
      </section>

      <p className="muted">
        אפשר להמשיך בדיוק מהמקום שבו עצרת. התחלה מחדש מוחקת את מה שנשמר, ואין דרך לשחזר
        אותו.
      </p>

      <section className="choices">
        <Button onClick={onContinue}>להמשיך משם</Button>
        <Button variant="ghost" onClick={onFresh}>
          להתחיל מחדש
        </Button>
      </section>
    </main>
  );
}
