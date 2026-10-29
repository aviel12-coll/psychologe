import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HIT, rtlCenter, space, type, useTheme } from '../theme';

/**
 * The way out, on every screen.
 *
 * It was a 14pt word with 8pt of hitSlop — about 30pt tall, well under the
 * 44pt minimum. This is the one control in the app that somebody may be
 * reaching for while upset, which is exactly when a small target is missed.
 *
 * It is also the only control in the app that is coloured. That is the
 * point: in a near-monochrome screen, one warm word is findable without
 * being loud, and nothing else is competing for the same glance.
 */
export function HelpButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="עזרה — מספרים לעזרה מיידית"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [s.button, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={[type.buttonQuiet, rtlCenter, { color: t.danger }]}>עזרה</Text>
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
  row: { alignItems: 'flex-start', marginBottom: space.sm },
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
});
