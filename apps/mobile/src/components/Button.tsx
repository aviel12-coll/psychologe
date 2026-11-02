import { Pressable, StyleSheet, Text, ActivityIndicator } from 'react-native';
import type { ViewStyle, TextStyle } from 'react-native';
import { HIT, rtlCenter, useTheme, spacing, radius, typography, duration } from '../theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
}: ButtonProps) {
  const t = useTheme();

  const containerStyle: ViewStyle = {
    ...s.base,
    ...(fullWidth && { width: '100%' }),
    ...(size === 'sm' && s.sizeSm),
    ...(size === 'md' && s.sizeMd),
    ...(size === 'lg' && s.sizeLg),
  };

  const textBaseStyle: TextStyle = {
    ...rtlCenter,
    ...(size === 'sm' && typography.callout),
    ...(size === 'md' && typography.bodyMedium),
    ...(size === 'lg' && typography.headline),
    fontWeight: '600',
  };

  let bgColor = 'transparent';
  let textColor = t.fg;
  let borderColor = 'transparent';

  switch (variant) {
    case 'primary':
      bgColor = t.primary;
      textColor = '#FFFFFF';
      break;
    case 'secondary':
      bgColor = t.bgElevated;
      textColor = t.fg;
      borderColor = t.border;
      break;
    case 'outline':
      bgColor = 'transparent';
      textColor = t.primary;
      borderColor = t.primary;
      break;
    case 'ghost':
      bgColor = 'transparent';
      textColor = t.fgSecondary;
      break;
    case 'danger':
      bgColor = 'transparent';
      textColor = t.danger;
      borderColor = t.danger;
      break;
  }

  const opacity = disabled || loading ? 0.5 : 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        containerStyle,
        {
          backgroundColor: bgColor,
          borderColor,
          opacity: pressed ? 0.8 : opacity,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text style={[textBaseStyle, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: HIT,
  },
  sizeSm: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  sizeMd: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sizeLg: {
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.xl,
  },
});
