import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CASES } from '@therapy-sim/engine';
import type { GameState, Phase } from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { rtl, useTheme, spacing, typography } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Presence } from '../components/Presence';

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
  const t = useTheme();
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

      <Text style={[s.title, rtl, { color: t.fg }]}>עצרת באמצע</Text>

      {/* The same mark as the case list and the session header. Coming back
          to a saved game should be coming back to somebody, not to a row in
          a save slot - and the mark is what makes the three screens read as
          one person rather than three mentions of a name. */}
      <Card padding="lg" gap={0}>
        <View style={s.who}>
          {c && <Presence name={c.name} size="sm" />}
          <View style={s.whoText}>
            <Text style={[s.name, rtl, { color: t.fg }]}>
              {c ? `${c.name}, ${c.age}` : state.caseId}
            </Text>
            <Text style={[s.detail, rtl, { color: t.muted }]}>
              {WHERE[state.phase]}
              {spoken > 0 ? ` · ${spoken} שורות בתמלול` : ''}
            </Text>
          </View>
        </View>
      </Card>

      <Text style={[s.lead, rtl, { color: t.fgQuiet }]}>
        אפשר להמשיך בדיוק מהמקום שבו עצרת. התחלה מחדש מוחקת את מה שנשמר, ואין
        דרך לשחזר אותו.
      </Text>

      <View style={s.buttonGroup}>
        <Button label="להמשיך משם" onPress={onContinue} variant="primary" fullWidth />
        <Button label="להתחיל מחדש" onPress={onFresh} variant="ghost" fullWidth />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  who: {
    flexDirection: 'row-reverse',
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
    ...typography.title1,
    marginBottom: spacing.sm,
  },
  name: {
    ...typography.headline,
  },
  detail: {
    ...typography.caption,
  },
  lead: {
    ...typography.body,
    marginTop: spacing.sm,
  },
  buttonGroup: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
