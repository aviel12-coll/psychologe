import type { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTheme, spacing, radius, shadows } from '../theme';

type CardProps = {
  children: ReactNode;
  padding?: 'sm' | 'md' | 'lg';
  gap?: number;
  style?: ViewStyle;
};

export function Card({ children, padding = 'md', gap, style }: CardProps) {
  const t = useTheme();

  const paddingValue =
    padding === 'sm' ? spacing.md : padding === 'lg' ? spacing.lg : spacing.base;

  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: t.card,
          borderColor: t.border,
          padding: paddingValue,
          gap: gap ?? spacing.sm,
        },
        shadows.sm,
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
