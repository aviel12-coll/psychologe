import { useState } from 'react';
import { TextInput, StyleSheet } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useWords } from '../lang';
import { useTheme, spacing } from '../theme';

type InputProps = TextInputProps & {
  value: string;
  onChangeText: (text: string) => void;
};

/**
 * The one field in the app, and the one place the player writes.
 *
 * It takes the accent on focus, because what goes in here becomes the
 * player's own turn in the transcript, and the accent is reserved for the
 * player's trace. Unfocused it is a hairline like everything else.
 *
 * The placeholder is `faint` rather than `muted`: it is the only text in the
 * app that is deliberately below AA, because it is not a sentence to read,
 * it is a label that has to disappear the moment anything is typed over it.
 */
export function Input({ value, onChangeText, style, ...props }: InputProps) {
  const t = useTheme();
  const { dir } = useWords();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        s.input,
        t.type.body,
        dir,
        {
          borderRadius: t.radius.md,
          color: t.fg,
          backgroundColor: t.surface,
          borderColor: focused ? t.accent : t.line,
        },
        style,
      ]}
      placeholderTextColor={t.faint}
      {...props}
    />
  );
}

const s = StyleSheet.create({
  input: {
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    minHeight: 88,
    maxHeight: 160,
  },
});
