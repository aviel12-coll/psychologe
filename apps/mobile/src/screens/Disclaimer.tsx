import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, useTheme, spacing, typography } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

/**
 * The first screen, every launch, with no way past it but through.
 *
 * Two reasons, and the second is the one that actually matters. App Review
 * will look hard at an app that simulates suicide-risk assessment, and this
 * is what tells them what it is. But a precise numeric system reads as
 * authoritative whether or not it has earned it — that is the same concern
 * SOURCES.md exists for, and on a phone, with no repository to read, this
 * screen is the only place it can be said.
 */
export function Disclaimer({ onAccept, onCrisis }: { onAccept: () => void; onCrisis: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      <Text style={[s.title, rtl, { color: t.fg }]}>לפני שמתחילים</Text>

      <Card padding="lg">
        <Text style={[s.body, rtl, { color: t.fg }]}>
          זהו משחק. המטופלים בו הם דמויות בדיוניות, והשיחות איתם כתובות מראש.
        </Text>
      </Card>

      <View style={s.section}>
        <Text style={[s.heading, rtl, { color: t.fg }]}>מה זה לא</Text>
        <Text style={[s.body, rtl, { color: t.fgSecondary }]}>
          לא כלי הדרכה קליני, לא תחליף להכשרה או להדרכה, ולא כלי סינון. אין
          להשתמש בו כדי להעריך אדם אמיתי — לא אחר, ולא את עצמך.
        </Text>
      </View>

      <View style={s.section}>
        <Text style={[s.heading, rtl, { color: t.fg }]}>על המספרים</Text>
        <Text style={[s.body, rtl, { color: t.fgSecondary }]}>
          המשחק מציג מצבים קליניים במונחים מדויקים, וזה עלול להיראות סמכותי
          יותר ממה שהוא. חלק מהמושגים מבוססים על כלים אמיתיים ומתועדים — PHQ-9,
          סולם קולומביה. כל המספרים שמניעים את המשחק עצמו הומצאו לצורך עיצוב
          המשחק, ואין להם תוקף קליני.
        </Text>
      </View>

      <View style={s.section}>
        <Text style={[s.heading, rtl, { color: t.fg }]}>תוכן</Text>
        <Text style={[s.body, rtl, { color: t.fgSecondary }]}>
          המשחק עוסק בדיכאון ובמחשבות אובדניות. אם הנושא קרוב אליך עכשיו, יש כאן
          מספרים של עזרה אמיתית — והם זמינים מכל מסך.
        </Text>
      </View>

      <View style={s.buttonGroup}>
        <Button label="מספרים לעזרה מיידית" onPress={onCrisis} variant="danger" fullWidth />
        <Button label="הבנתי, להתחיל" onPress={onAccept} variant="primary" fullWidth />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    padding: spacing.lg,
    gap: spacing.base,
  },
  title: {
    ...typography.title1,
    marginBottom: spacing.sm,
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  heading: {
    ...typography.label,
    color: 'inherit',
  },
  body: {
    ...typography.body,
  },
  buttonGroup: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
