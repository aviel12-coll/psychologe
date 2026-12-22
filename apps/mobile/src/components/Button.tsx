import { Pressable, StyleSheet, Text, ActivityIndicator } from 'react-native';
import type { ViewStyle, TextStyle } from 'react-native';
import { useWords } from '../lang';
import { HIT, useTheme, spacing } from '../theme';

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
  // The label is centred, so nothing here aligns; the direction is still
  // carried, because a label like "Session 2" or "פגישה 2" with no
  // direction set is reordered by the device locale rather than by the
  // language the player chose.
  const { dirCenter } = useWords();

  const containerStyle: ViewStyle = {
    ...s.base,
    borderRadius: t.radius.md,
    ...(fullWidth && { width: '100%' }),
    ...(size === 'sm' && s.sizeSm),
    ...(size === 'md' && s.sizeMd),
    ...(size === 'lg' && s.sizeLg),
  };

  const textBaseStyle: TextStyle = {
    ...dirCenter,
    ...(size === 'sm' && t.type.callout),
    ...(size === 'md' && t.type.bodyMedium),
    ...(size === 'lg' && t.type.headline),
    fontWeight: '600',
  };

  /*
   * Buttons are ink, not accent.
   *
   * A button is a control, not a trace of anything the player did, and the
   * accent in this design means exactly one thing: the player's own mark on
   * the session. Colouring every button with it empties it of that meaning,
   * which is how an accent stops being readable as one.
   *
   * `danger` is the exception and stays reserved: it is on the way to real
   * help and nowhere else.
   */
  let bgColor = 'transparent';
  let textColor = t.fg;
  let borderColor = 'transparent';

  switch (variant) {
    case 'primary':
      bgColor = t.fg;
      textColor = t.bg;
      borderColor = t.fg;
      break;
    case 'secondary':
      bgColor = t.surface;
      textColor = t.fg;
      borderColor = t.line;
      break;
    case 'outline':
      bgColor = 'transparent';
      textColor = t.fg;
      borderColor = t.lineStrong;
      break;
    case 'ghost':
      bgColor = 'transparent';
      textColor = t.muted;
      break;
    case 'danger':
      bgColor = 'transparent';
      textColor = t.danger;
      borderColor = t.danger;
      break;
  }

  /*
   * A disabled ink button cannot just be the ink button at half opacity:
   * that is a mid-grey slab, which reads as a button someone chose to make
   * grey rather than as one that is off. Off is a sunken surface with a
   * hairline, which is what an empty, inactive thing looks like everywhere
   * else here. Loading keeps the ink, because the button is still working.
   */
  const off = disabled && !loading;
  if (off && variant === 'primary') {
    bgColor = t.sunken;
    textColor = t.faint;
    borderColor = t.line;
  }

  const opacity = off && variant !== 'primary' ? 0.5 : 1;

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
