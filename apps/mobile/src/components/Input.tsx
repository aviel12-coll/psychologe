import { TextInput, StyleSheet } from 'react-native';
import type { TextInputProps } from 'react-native';
import { rtl, useTheme, spacing, radius, typography } from '../theme';

type InputProps = TextInputProps & {
  value: string;
  onChangeText: (text: string) => void;
};

export function Input({ value, onChangeText, style, ...props }: InputProps) {
  const t = useTheme();

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      style={[
        s.input,
        rtl,
        {
          color: t.fg,
          backgroundColor: t.bgElevated,
          borderColor: t.border,
        },
        style,
      ]}
      placeholderTextColor={t.fgTertiary}
      {...props}
    />
  );
}

const s = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    ...typography.body,
    minHeight: 88,
    maxHeight: 160,
  },
});
