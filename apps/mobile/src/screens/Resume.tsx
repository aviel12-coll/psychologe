import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CASES } from '@therapy-sim/engine';
import type { GameState, Phase } from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { HIT, rtl, rtlCenter, useTheme } from '../theme';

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
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <HelpRow onPress={onCrisis} />

      <Text style={[s.title, rtl, { color: t.fg }]}>עצרת באמצע</Text>

      <View style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
        <Text style={[s.name, rtl, { color: t.fg }]}>
          {c ? `${c.name}, ${c.age}` : state.caseId}
        </Text>
        <Text style={[s.detail, rtl, { color: t.muted }]}>
          {WHERE[state.phase]}
          {spoken > 0 ? ` · ${spoken} שורות בתמלול` : ''}
        </Text>
      </View>

      <Text style={[s.lead, rtl, { color: t.muted }]}>
        אפשר להמשיך בדיוק מהמקום שבו עצרת. התחלה מחדש מוחקת את מה שנשמר, ואין
        דרך לשחזר אותו.
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={onContinue}
        style={[s.primary, { backgroundColor: t.fg }]}
      >
        <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>להמשיך משם</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={onFresh}
        style={[s.secondary, { borderColor: t.line }]}
      >
        <Text style={[s.secondaryText, rtlCenter, { color: t.muted }]}>להתחיל מחדש</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: '600', marginBottom: 4 },
  card: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 4 },
  name: { fontSize: 18, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20 },
  lead: { fontSize: 15, lineHeight: 23, marginTop: 4 },
  primary: {
    borderRadius: 8,
    paddingVertical: 15,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  primaryText: { fontSize: 16, fontWeight: '600' },
  secondary: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 13,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 15, fontWeight: '500' },
});
