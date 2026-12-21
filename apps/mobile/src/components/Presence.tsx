import { StyleSheet, Text, View } from 'react-native';
import { rtlCenter, useTheme } from '../theme';

/**
 * A mark for a patient who has no drawing, and the small mark in a header.
 *
 * This used to be what the case list showed for everybody, and the argument
 * for it was that these people are fictional: inventing a face would be a
 * picture standing in for someone who does not exist, and a wrong claim
 * about what Yigal looks like is worse than no claim at all. Half of that
 * survived and half of it did not. What was right is that nothing here may
 * be, or be mistaken for, a photograph of a real person. What was wrong is
 * the step from there to a letter on a plate: a flat drawing with a visible
 * line and no modelling is not a likeness of anyone, and refusing to draw
 * the patient at all left a game about reading a person showing the player
 * a filing system.
 *
 * So the three authored patients are drawn, in `packages/design`, and this
 * is what is left for the two jobs the drawing cannot do. A patient with no
 * drawing gets their initial, which is the one case where the old argument
 * holds exactly: the app has been told nothing about this person, so a face
 * borrowed from somebody else would be the invention it was always warning
 * about. And the session header gets the small plate, because a header is a
 * place for a label and the figure belongs in the signals band where the
 * posture it draws is also written down.
 *
 * A rounded square rather than a circle, because a circle is the avatar
 * convention and the avatar convention is the promise of a likeness.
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
