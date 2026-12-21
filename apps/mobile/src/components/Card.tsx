import type { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTheme, spacing, radius } from '../theme';

type CardProps = {
  children: ReactNode;
  padding?: 'sm' | 'md' | 'lg';
  gap?: number;
  style?: ViewStyle;
};

/**
 * A card: a hairline and a warmer surface, with no drop shadow.
 *
 * The shadow it used to carry was invisible in dark mode and read as a
 * product surface in light mode. A hairline is quieter, needs no second
 * tuning for dark, and is the separator the rest of this design already
 * uses.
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
          padding: paddingValue,
          gap: gap ?? spacing.sm,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
