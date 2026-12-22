import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CASES } from '@therapy-sim/engine';
import type { GameState, Lang, Localized, Phase, UiKey } from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { useWords } from '../lang';
import { useTheme, spacing } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Presence } from '../components/Presence';

/**
 * What happens when you come back.
 *
 * On a phone, leaving mid-session is ordinary: a call arrives, the screen
 * locks, iOS reclaims the memory. So the save is read at launch and the
 * choice is put in front of the player, because neither default is safe:
 * resuming silently drops someone back into a conversation they may have
 * walked away from on purpose, and starting fresh silently throws away a
 * session they were in the middle of.
 */

/**
 * Where the save was left, one phase at a time.
 *
 * Keys into the shared chrome table rather than sentences, so the phrase a
 * returning player reads is the same phrase in both apps and in both
 * languages, and so a new phase breaks this map at compile time instead of
 * printing an undefined.
 */
const WHERE: Record<Phase, UiKey> = {
  briefing: 'atBeforeSession',
  in_session: 'atMidSession',
  session_summary: 'atSessionReview',
  case_closed: 'atArcEnd',
  formulation: 'atAssessing',
  disposition: 'atDeciding',
  debrief: 'atSummary',
};

/*
 * Two sentences this screen says that `UI` has no key for, because the web
 * build has no resume screen to have said them. Local pairs until
 * `ui.strings.ts` can take them.
 */

/** "4 lines in the transcript", the one number on this screen. */
function spokenLine(count: number, lang: Lang): string {
  return lang === 'he' ? `${count} שורות בתמלול` : `${count} lines in the transcript`;
}

const RESUME_LEAD: Localized = {
  he:
    'אפשר להמשיך בדיוק מהמקום שבו עצרת. התחלה מחדש מוחקת את מה שנשמר, ואין ' +
    'דרך לשחזר אותו.',
  en:
    'You can pick up exactly where you stopped. Starting fresh deletes what ' +
    'was saved, and there is no way to get it back.',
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
  const t = useTheme();
  const { lang, ui, txt, dir, row } = useWords();
  const insets = useSafeAreaInsets();
  const c = CASES[state.caseId];
  const spoken = state.transcript.filter((e) => e.who !== 'narration').length;

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      <HelpRow onPress={onCrisis} />

      <Text style={[t.type.title1, s.title, dir, { color: t.fg }]}>{ui('pausedMidway')}</Text>

      {/* The same mark as the case list and the session header. Coming back
          to a saved game should be coming back to somebody, not to a row in
          a save slot - and the mark is what makes the three screens read as
          one person rather than three mentions of a name. */}
      <Card padding="lg" gap={0}>
        <View style={[s.who, row]}>
          {c && <Presence name={txt(c.name)} size="sm" />}
          <View style={s.whoText}>
            <Text style={[t.type.headline, dir, { color: t.fg }]}>
              {c ? `${txt(c.name)}, ${c.age}` : state.caseId}
            </Text>
            <Text style={[t.type.caption, dir, { color: t.muted }]}>
              {ui(WHERE[state.phase])}
              {spoken > 0 ? ` · ${spokenLine(spoken, lang)}` : ''}
            </Text>
          </View>
        </View>
      </Card>

      <Text style={[t.type.body, s.lead, dir, { color: t.fgQuiet }]}>{txt(RESUME_LEAD)}</Text>

      <View style={s.buttonGroup}>
        <Button label={ui('resume')} onPress={onContinue} variant="primary" fullWidth />
        <Button label={ui('startOver')} onPress={onFresh} variant="ghost" fullWidth />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  who: {
    /* `flexDirection` comes from `useWords().row`: the mark leads the name
       in both languages, which means opposite sides of the card. */
    alignItems: 'center',
    gap: spacing.md,
  },
  whoText: {
    flex: 1,
    minWidth: 0,
  },
  page: {
    padding: spacing.lg,
    gap: spacing.base,
  },
  title: {
    marginBottom: spacing.sm,
  },
  lead: {
    marginTop: spacing.sm,
  },
  buttonGroup: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
