import { CASES } from '@therapy-sim/engine';
import type { GameState, Phase } from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { Button, Card, Display, Gap, Lead, Meta, ScrollPage, Title } from '../components/ui';
import { space } from '../theme';

/**
 * What happens when you come back.
 *
 * On a phone, leaving mid-session is ordinary — a call arrives, the screen
 * locks, iOS reclaims the memory. So the save is read at launch and the
 * choice is put in front of the player, because neither default is safe:
 * resuming silently drops someone back into a conversation they may have
 * walked away from on purpose, and starting fresh silently throws away a
 * session they were in the middle of.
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
  onCrisis,
}: {
  state: GameState;
  onContinue: () => void;
  onFresh: () => void;
  onCrisis: () => void;
}) {
  const c = CASES[state.caseId];
  const spoken = state.transcript.filter((e) => e.who !== 'narration').length;

  return (
    <ScrollPage>
      <HelpRow onPress={onCrisis} />
      <Display>עצרת באמצע</Display>
      <Gap size="lg" />

      <Card>
        <Title>{c ? `${c.name}, ${c.age}` : state.caseId}</Title>
        <Meta>
          {WHERE[state.phase]}
          {spoken > 0 ? ` · ${spoken} שורות בתמלול` : ''}
        </Meta>
      </Card>

      <Gap size="lg" />
      <Lead>
        אפשר להמשיך בדיוק מהמקום שבו עצרת. התחלה מחדש מוחקת את מה שנשמר, ואין
        דרך לשחזר אותו.
      </Lead>

      <Button label="להמשיך משם" onPress={onContinue} style={{ marginTop: space.xl }} />
      <Button
        label="להתחיל מחדש"
        variant="outline"
        tone="muted"
        onPress={onFresh}
        style={{ marginTop: space.md }}
      />
    </ScrollPage>
  );
}
