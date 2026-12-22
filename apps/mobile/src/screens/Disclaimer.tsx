import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Localized } from '@therapy-sim/engine';
import { useWords } from '../lang';
import { useTheme, spacing } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LanguageChoice } from '../components/LanguageChoice';

/**
 * The first screen, every launch, with no way past it but through.
 *
 * Two reasons, and the second is the one that actually matters. App Review
 * will look hard at an app that simulates suicide-risk assessment, and this
 * is what tells them what it is. But a precise numeric system reads as
 * authoritative whether or not it has earned it: that is the same concern
 * SOURCES.md exists for, and on a phone, with no repository to read, this
 * screen is the only place it can be said.
 *
 * The web build has no screen like it, which is why the four paragraphs
 * below are the only substantial prose in either app that `UI` has no key
 * for: it has the four headings and not the bodies. They are here as local
 * pairs so the screen compiles in both languages, and they want keys in
 * `ui.strings.ts` the moment that file is free to take them.
 */

/** "This is a game", which is the sentence the whole screen is built around. */
const FICTION: Localized = {
  he: 'זהו משחק. המטופלים בו הם דמויות בדיוניות, והשיחות איתם כתובות מראש.',
  en:
    'This is a game. The patients in it are fictional characters, and the ' +
    'conversations with them are written in advance.',
};

const NOT_THIS: Localized = {
  he:
    'לא כלי הדרכה קליני, לא תחליף להכשרה או להדרכה, ולא כלי סינון. אין להשתמש ' +
    'בו כדי להעריך אדם אמיתי, לא אחר ולא את עצמך.',
  en:
    'Not a clinical training tool, not a substitute for training or ' +
    'supervision, and not a screening instrument. It must not be used to ' +
    'assess a real person, whether someone else or yourself.',
};

/**
 * The numbers, and one deliberate omission.
 *
 * The Hebrew used to name the five-point suicidality scale this app's
 * structure is modelled on. SPEC.md forbids that name outright, in any
 * language and as App Store metadata, and translating the sentence would
 * have put the forbidden form of it on screen in English. The claim the
 * paragraph is actually making ("some of this comes from documented
 * instruments, every number in the game does not") survives naming only the
 * instrument that is public domain, so that is what both sides say now.
 */
const THE_NUMBERS: Localized = {
  he:
    'המשחק מציג מצבים קליניים במונחים מדויקים, וזה עלול להיראות סמכותי יותר ' +
    'ממה שהוא. חלק מהמושגים מבוססים על כלים אמיתיים ומתועדים, ובהם PHQ-9. כל ' +
    'המספרים שמניעים את המשחק עצמו הומצאו לצורך עיצוב המשחק, ואין להם תוקף קליני.',
  en:
    'The game states clinical situations in precise terms, which can make it ' +
    'look more authoritative than it is. Some of the concepts come from real, ' +
    'documented instruments, the PHQ-9 among them. Every number that drives ' +
    'the game itself was invented for game design and has no clinical validity.',
};

const THE_CONTENT: Localized = {
  he:
    'המשחק עוסק בדיכאון ובמחשבות אובדניות. אם הנושא קרוב אליך עכשיו, יש כאן ' +
    'מספרים של עזרה אמיתית, והם זמינים מכל מסך.',
  en:
    'The game is about depression and suicidal thinking. If that is close to ' +
    'you right now, there are real help lines in here, and they are reachable ' +
    'from every screen.',
};

export function Disclaimer({ onAccept, onCrisis }: { onAccept: () => void; onCrisis: () => void }) {
  const t = useTheme();
  const { ui, txt, dir } = useWords();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      {/*
        The switch is at the foot of the case list, beside the theme picker,
        which is where this app keeps its preferences. It is also here, and
        the reason is the launch order rather than a second opinion about
        preferences: this screen is the gate on every launch, and from it the
        player goes straight into a session, so the case list is not reachable
        until they have left one. Without this, the first screen of the app
        could only be read in Hebrew, which is the one screen that says what
        the app is and is not.
      */}
      <LanguageChoice compact />

      <Text style={[t.type.title1, s.title, dir, { color: t.fg }]}>{ui('beforeWeStart')}</Text>

      <Card padding="lg">
        <Text style={[t.type.body, dir, { color: t.fg }]}>{txt(FICTION)}</Text>
      </Card>

      <View style={s.section}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('whatThisIsNot')}</Text>
        <Text style={[t.type.body, dir, { color: t.fgQuiet }]}>{txt(NOT_THIS)}</Text>
      </View>

      <View style={s.section}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('aboutTheNumbers')}</Text>
        <Text style={[t.type.body, dir, { color: t.fgQuiet }]}>{txt(THE_NUMBERS)}</Text>
      </View>

      <View style={s.section}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('contentNote')}</Text>
        <Text style={[t.type.body, dir, { color: t.fgQuiet }]}>{txt(THE_CONTENT)}</Text>
      </View>

      <View style={s.buttonGroup}>
        <Button label={ui('helpNumbers')} onPress={onCrisis} variant="danger" fullWidth />
        <Button label={ui('understood')} onPress={onAccept} variant="primary" fullWidth />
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
