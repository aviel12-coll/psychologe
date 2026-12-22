import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useWords } from '../lang';
import { HIT, useTheme, spacing } from '../theme';

/**
 * The way out, on every screen.
 *
 * It was a 14pt word with 8pt of hitSlop, about 30pt tall, well under the
 * 44pt minimum. This is the one control in the app that somebody may be
 * reaching for while upset, which is exactly when a small target is missed.
 */
export function HelpButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  const { ui, dirCenter } = useWords();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ui('helpA11y')}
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
      <Text style={[t.type.callout, s.text, dirCenter, { color: t.danger }]}>{ui('help')}</Text>
    </Pressable>
  );
}

/**
 * The same button at the top of a scrolling page, where the parent is a
 * column: without this wrapper the 44pt box stretches the full width and
 * swallows taps meant for the page.
 *
 * The row is start-aligned to the left in both languages, which is not an
 * oversight. In English that is the reader's start edge; in Hebrew it is
 * the far end of the line, and moving it would be a change to where this
 * app has always put its way out rather than a translation of anything. The
 * web build puts the same control in the same corner.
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
