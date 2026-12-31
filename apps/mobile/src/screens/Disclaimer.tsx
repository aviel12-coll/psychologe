import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, useTheme, spacing } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

/**
 * The first screen, every launch, with no way past it but through.
 *
 * Two reasons, and the second is the one that actually matters. App Review
 * will look hard at an app that simulates suicide-risk assessment, and this
 * is what tells them what it is. But a precise numeric system reads as
 * authoritative whether or not it has earned it: that is the same concern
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
      <Text style={[t.type.title1, s.title, rtl, { color: t.fg }]}>לפני שמתחילים</Text>

      <Card padding="lg">
        {/*
          This sentence used to end "והשיחות איתם כתובות מראש", which was true
          when it was written and stopped being true when free text arrived.
          `packages/server/respond.ts` rewords the authored line to fit what the
          player actually asked; the engine still decides every fact, every
          disclosure and what each costs, and the model is forbidden to add
          any. So the content is written in advance and the wording is not, and
          a screen whose entire job is to be believed cannot round that off.
        */}
        <Text style={[t.type.body, rtl, { color: t.fg }]}>
          זהו משחק. המטופלים בו הם דמויות בדיוניות. מה שהם מספרים כתוב מראש,
          והניסוח בלבד מותאם למה שאמרת.
        </Text>
      </Card>

      <View style={s.section}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>מה זה לא</Text>
        <Text style={[t.type.body, rtl, { color: t.fgQuiet }]}>
          לא כלי הדרכה קליני, לא תחליף להכשרה או להדרכה, ולא כלי סינון. אין
          להשתמש בו כדי להעריך אדם אמיתי — לא אחר, ולא את עצמך.
        </Text>
      </View>

      <View style={s.section}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>על המספרים</Text>
        <Text style={[t.type.body, rtl, { color: t.fgQuiet }]}>
          המשחק מציג מצבים קליניים במונחים מדויקים, וזה עלול להיראות סמכותי
          יותר ממה שהוא. חלק מהמושגים מבוססים על כלים אמיתיים ומתועדים — PHQ-9,
          סולם קולומביה. כל המספרים שמניעים את המשחק עצמו הומצאו לצורך עיצוב
          המשחק, ואין להם תוקף קליני.
        </Text>
      </View>

      {/*
        Where this sits is an argument, not a layout accident. The three
        sections above are about the game; this one and the next are about the
        person holding the phone, and that is the order a reader needs: what am
        I looking at, then what does it do with me.

        It is also the section App Review will want and the one most likely to
        be written as a lie by omission, because every claim in it is checkable
        and none of it is flattering. Each sentence below was verified against
        the code rather than assumed: `classify.ts` and `respond.ts` are what is
        sent, `worker.ts` persists a single day counter and nothing else, and
        `usage.ts` carries a banner forbidding content in the logs. If any of
        those three change, this paragraph is wrong and must change with them.
      */}
      <View style={s.section}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>מה עוזב את הטלפון</Text>
        <Text style={[t.type.body, rtl, { color: t.fgQuiet }]}>
          כדי להבין מה כתבת ולנסח את תשובת המטופל, מה שכתבת ושורות אחרונות
          מהשיחה נשלחים לשרת של המשחק, ומשם למודל שפה של Anthropic. אין כאן
          חשבון, שם או כתובת מייל. השרת שומר מספר אחד, כמה פניות נעשו מהמכשיר
          הזה היום, ולא את השיחה עצמה.
        </Text>
      </View>

      <View style={s.section}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>תוכן</Text>
        <Text style={[t.type.body, rtl, { color: t.fgQuiet }]}>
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
    marginBottom: spacing.sm,
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  buttonGroup: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
