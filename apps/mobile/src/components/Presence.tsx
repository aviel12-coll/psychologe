import { StyleSheet, Text, View } from 'react-native';
import { rtlCenter, useTheme } from '../theme';

/**
 * A mark for a patient, and a deliberately plain one.
 *
 * The problem it solves: in the case list a patient was one line of text, so
 * three very different people read as three rows of the same queue. A mark
 * gives the row an anchor and tells the three apart at a glance before any
 * of the words are read.
 *
 * The problem it must not create: these people are fictional. There are no
 * photographs, and inventing a face - illustrated, generated, or a stock
 * portrait - would be a picture of a real human being used to stand for
 * someone who does not exist. So the mark is the first letter of the name on
 * a quiet plate, and nothing more. The plainness is the point: anything more
 * figurative starts making claims about a person, and a wrong claim about
 * what Yigal looks like is worse than no claim at all.
 *
 * A rounded square rather than a circle, because a circle is the avatar
 * convention and the avatar convention is exactly the promise of a likeness
 * this is refusing to make.
 *
 * It appears in two places and they are the same mark on purpose: the person
 * you chose in the list is the person sitting in front of you in the header.
 */
export function Presence({ name, size = 'lg' }: { name: string; size?: 'lg' | 'sm' }) {
  const t = useTheme();
  const box = size === 'lg' ? 44 : 36;

  return (
    <View
      // Decorative: the name itself is the next thing a screen reader
      // reaches, so announcing its first letter would only stutter.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        s.plate,
        {
          width: box,
          height: box,
          borderRadius: size === 'lg' ? t.radius.plate : t.radius.plate - 3,
          backgroundColor: t.sunken,
          borderColor: t.line,
        },
      ]}
    >
      <Text
        style={[
          size === 'lg' ? t.type.title3 : t.type.headline,
          s.letter,
          rtlCenter,
          { color: t.muted },
        ]}
      >
        {initialOf(name)}
      </Text>
    </View>
  );
}

/**
 * The first letter, by code point rather than by index.
 *
 * `name[0]` is a UTF-16 unit, and a name that begins outside the basic plane
 * would give half a character. No case to fold: Hebrew has none.
 */
function initialOf(name: string): string {
  return [...name.trim()][0] ?? '';
}

const s = StyleSheet.create({
  plate: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The scale's heading weights are for headings. A single letter on a
  // plate is not one, and at 600 it starts to look like a badge.
  letter: {
    fontWeight: '400',
  },
});
