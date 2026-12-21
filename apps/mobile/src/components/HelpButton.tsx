import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HIT, rtlCenter, useTheme, spacing } from '../theme';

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
      hitSlop={spacing.sm}
      style={({ pressed }) => [
        s.button,
        {
          borderRadius: t.radius.sm,
          backgroundColor: pressed ? t.danger + '15' : 'transparent',
        },
      ]}
    >
      <Text style={[t.type.callout, s.text, rtlCenter, { color: t.danger }]}>עזרה</Text>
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
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  // Weight only: the size comes from the theme's `callout`, and the bold is
  // this one control's own, because it is the one somebody reaches for
  // while upset.
  text: {
    fontWeight: '700',
  },
});
