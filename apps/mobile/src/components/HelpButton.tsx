import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HIT, rtlCenter, useTheme } from '../theme';

/**
 * The way out, on every screen.
 *
 * It was a 14pt word with 8pt of hitSlop — about 30pt tall, well under the
 * 44pt minimum. This is the one control in the app that somebody may be
 * reaching for while upset, which is exactly when a small target is missed.
 */
export function HelpButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="עזרה — מספרים לעזרה מיידית"
      onPress={onPress}
      hitSlop={8}
      style={s.button}
    >
      <Text style={[s.text, rtlCenter, { color: t.danger }]}>עזרה</Text>
    </Pressable>
  );
}

/**
 * The same button at the top of a scrolling page, where the parent is a
 * column: without this wrapper the 44pt box stretches the full width and
 * swallows taps meant for the page.
 */
export function HelpRow({ onPress }: { onPress: () => void }) {
  return (
    <View style={s.row}>
      <HelpButton onPress={onPress} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { alignItems: 'flex-start' },
  button: {
    minHeight: HIT,
    minWidth: HIT,
    // Left-aligned content in a 44pt box, so the word still lines up with
    // whatever is under it while the target stays full size. No alignSelf:
    // in a row that would mean "top", so placement is the caller's job —
    // see `HelpRow` for the column case.
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  text: { fontSize: 15, fontWeight: '600' },
});
