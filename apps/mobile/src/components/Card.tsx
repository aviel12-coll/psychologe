import type { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTheme, spacing, CARD_SHADOW } from '../theme';

type CardProps = {
  children: ReactNode;
  padding?: 'sm' | 'md' | 'lg';
  gap?: number;
  style?: ViewStyle;
};

/**
 * A card, told apart from the page the way its theme says.
 *
 * `hairline` is a one pixel border and a warmer surface: quieter than a
 * shadow, and it needs no second tuning for dark mode, where a shadow is
 * nearly invisible anyway. `shadow` is the convention the wellness design
 * came with, kept so that choosing it actually chooses something.
 *
 * The card does not know which theme it is wearing, only which of the two
 * answers that theme gave.
 */
export function Card({ children, padding = 'md', gap, style }: CardProps) {
  const t = useTheme();

  const paddingValue =
    padding === 'sm' ? spacing.md : padding === 'lg' ? spacing.lg : spacing.base;

  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: t.surface,
          borderColor: t.line,
          borderRadius: t.radius.lg,
          borderWidth: t.elevation === 'hairline' ? 1 : 0,
          padding: paddingValue,
          gap: gap ?? spacing.sm,
        },
        t.elevation === 'shadow' && CARD_SHADOW,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  // Everything here is what a card is regardless of theme; the border, the
  // radius and the lift are the theme's answer and are applied above.
  card: {},
});
