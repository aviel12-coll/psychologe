import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Theme } from '../theme';
import { HIT, border, radius, rtlCenter, space, type, useTheme } from '../theme';

/**
 * The pieces every screen is built from.
 *
 * They exist for one reason: a colour or a size written inline in a screen
 * is a colour or a size that will not change when the theme does. Everything
 * below reads from `theme.ts` and nothing above it needs to know a hex code.
 */

/* ----------------------------------------------------------------- text */

type Tone = 'fg' | 'quiet' | 'muted' | 'accent' | 'danger' | 'onAccent';
type Variant = keyof typeof type;

type TextProps = {
  children: ReactNode;
  tone?: Tone;
  /** Centre the line — for a button label, where `rtl` would be wrong. */
  center?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

function useTone(tone: Tone): string {
  return toneValue(useTheme(), tone);
}

function make(variant: Variant, defaultTone: Tone) {
  return function Styled({ children, tone, center, style, numberOfLines }: TextProps) {
    const color = useTone(tone ?? defaultTone);
    return (
      <Text
        numberOfLines={numberOfLines}
        style={[type[variant], center ? rtlCenter : null, { color }, style]}
      >
        {children}
      </Text>
    );
  };
}

/** The name of a screen. */
export const Display = make('display', 'fg');
/** The name of a section. */
export const Title = make('title', 'fg');
/** A heading inside a section. */
export const Heading = make('heading', 'fg');
/** A transcript line — the longest-read text in the app. */
export const Read = make('read', 'fg');
/** Prose. */
export const Body = make('body', 'fg');
/** The sentence under a heading that says what the section is for. */
export const Lead = make('callout', 'muted');
/** A label, a domain name, a counter. */
export const Meta = make('meta', 'muted');
/** Annotation that must not compete. */
export const Micro = make('micro', 'muted');

/* ----------------------------------------------------------- containers */

/**
 * A scrolling page with the safe area already paid for.
 *
 * `top` is skipped where the screen puts its own bar above the scroller.
 */
export function ScrollPage({
  children,
  skipTopInset,
  contentStyle,
}: {
  children: ReactNode;
  skipTopInset?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        {
          paddingTop: (skipTopInset ? 0 : insets.top) + space.lg,
          paddingBottom: insets.bottom + space.huge,
        },
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[s.card, { borderColor: t.line, backgroundColor: t.surface }, style]}>
      {children}
    </View>
  );
}

/** A hairline. Used instead of a box wherever a box would be louder. */
export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ height: border.hair, backgroundColor: t.line }, style]} />;
}

/** Vertical air, in grid units, where a margin would have to be inline. */
export function Gap({ size = 'lg' }: { size?: keyof typeof space }) {
  return <View style={{ height: space[size] }} />;
}

/* --------------------------------------------------------------- action */

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `primary` fills with ink; `outline` is bordered; `quiet` is text only. */
  variant?: 'primary' | 'outline' | 'quiet';
  tone?: Tone;
  disabled?: boolean;
  children?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Buttons are ink, not accent.
 *
 * The accent means "this is yours" — a line you said, a read you committed
 * to. A button is a control, not a trace, so colouring every one of them
 * would empty the accent of the only thing it is for.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  tone,
  disabled,
  children,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const t = useTheme();
  // A disabled primary keeps its place in the layout but gives up its fill:
  // a slab of faded ink still reads as the loudest thing on the screen,
  // which is the opposite of what "not yet" should look like.
  const filled = variant === 'primary' && !disabled;
  const base = filled
    ? { backgroundColor: t.fg }
    : variant === 'quiet'
      ? null
      : { borderWidth: border.thin, borderColor: disabled ? t.line : t.lineStrong };
  // The primary button is a slab of `fg`, so its label has to be the page.
  const color = filled
    ? t.bg
    : disabled
      ? t.muted
      : toneValue(t, tone ?? (variant === 'quiet' ? 'muted' : 'fg'));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        base,
        variant === 'quiet' ? s.buttonQuiet : null,
        { opacity: pressed ? 0.7 : 1 },
        style,
      ]}
    >
      {children ?? (
        <Text style={[variant === 'quiet' ? type.buttonQuiet : type.button, rtlCenter, { color }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

function toneValue(t: Theme, tone: Tone): string {
  return {
    fg: t.fg,
    quiet: t.fgQuiet,
    muted: t.muted,
    accent: t.accent,
    danger: t.danger,
    onAccent: t.onAccent,
  }[tone];
}

const s = StyleSheet.create({
  page: { paddingHorizontal: space.gutter },
  card: {
    borderWidth: border.hair,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  button: {
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonQuiet: { paddingVertical: space.sm, paddingHorizontal: space.sm },
});
