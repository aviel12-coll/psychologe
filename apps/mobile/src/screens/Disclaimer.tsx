import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, rtl, rtlCenter, useTheme } from '../theme';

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
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <Text style={[s.title, rtl, { color: t.fg }]}>לפני שמתחילים</Text>

      <View style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
        <Text style={[s.body, rtl, { color: t.fg }]}>
          זהו משחק. המטופלים בו הם דמויות בדיוניות, והשיחות איתם כתובות מראש.
        </Text>
      </View>

      <Text style={[s.heading, rtl, { color: t.fg }]}>מה זה לא</Text>
      <Text style={[s.body, rtl, { color: t.muted }]}>
        לא כלי הדרכה קליני, לא תחליף להכשרה או להדרכה, ולא כלי סינון. אין
        להשתמש בו כדי להעריך אדם אמיתי — לא אחר, ולא את עצמך.
      </Text>

      <Text style={[s.heading, rtl, { color: t.fg }]}>על המספרים</Text>
      <Text style={[s.body, rtl, { color: t.muted }]}>
        המשחק מציג מצבים קליניים במונחים מדויקים, וזה עלול להיראות סמכותי
        יותר ממה שהוא. חלק מהמושגים מבוססים על כלים אמיתיים ומתועדים — PHQ-9,
        סולם קולומביה. כל המספרים שמניעים את המשחק עצמו הומצאו לצורך עיצוב
        המשחק, ואין להם תוקף קליני.
      </Text>

      <Text style={[s.heading, rtl, { color: t.fg }]}>תוכן</Text>
      <Text style={[s.body, rtl, { color: t.muted }]}>
        המשחק עוסק בדיכאון ובמחשבות אובדניות. אם הנושא קרוב אליך עכשיו, יש כאן
        מספרים של עזרה אמיתית — והם זמינים מכל מסך.
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={onCrisis}
        style={[s.secondary, { borderColor: t.line }]}
      >
        <Text style={[s.secondaryText, rtlCenter, { color: t.danger }]}>
          מספרים לעזרה מיידית
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={onAccept}
        style={[s.primary, { backgroundColor: t.fg }]}
      >
        <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>הבנתי, להתחיל</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: '600', marginBottom: 4 },
  heading: { fontSize: 13, fontWeight: '600', letterSpacing: 0.5, marginTop: 14 },
  body: { fontSize: 15, lineHeight: 23 },
  card: { borderWidth: 1, borderRadius: 10, padding: 14 },
  secondary: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 13,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  secondaryText: { fontSize: 15, fontWeight: '500' },
  primary: {
    borderRadius: 8,
    paddingVertical: 15,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { fontSize: 16, fontWeight: '600' },
});
