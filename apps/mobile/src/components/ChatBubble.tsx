import type { ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { rtl, useTheme, spacing, radius, typography } from '../theme';

type ChatBubbleProps = {
  who: 'patient' | 'therapist' | 'narration';
  children: ReactNode;
  tag?: string;
};

export function ChatBubble({ who, children, tag }: ChatBubbleProps) {
  const t = useTheme();

  if (who === 'narration') {
    return (
      <View style={s.narrationContainer}>
        <Text style={[s.narration, rtl, { color: t.fgTertiary }]}>{children}</Text>
      </View>
    );
  }

  if (who === 'therapist') {
    return (
      <View style={s.therapistContainer}>
        {tag && (
          <View style={[s.tag, { backgroundColor: t.primary, borderColor: t.primary }]}>
            <Text style={[s.tagText, rtl, { color: '#FFFFFF' }]}>{tag}</Text>
          </View>
        )}
        <View style={[s.bubble, { backgroundColor: t.therapistBubble }]}>
          <Text style={[s.therapistText, rtl, { color: t.therapistBubbleText }]}>
            {children}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.patientContainer}>
      <View style={[s.bubble, { backgroundColor: t.patientBubble }]}>
        <Text style={[s.patientText, rtl, { color: t.patientBubbleText }]}>{children}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  narrationContainer: {
    marginBottom: spacing.base,
    paddingHorizontal: spacing.xs,
  },
  narration: {
    ...typography.subheadline,
    fontStyle: 'italic',
  },
  therapistContainer: {
    alignItems: 'flex-end',
    marginBottom: spacing.base,
    paddingRight: spacing.lg,
  },
  patientContainer: {
    alignItems: 'flex-start',
    marginBottom: spacing.base,
  },
  bubble: {
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    maxWidth: '85%',
  },
  tag: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  therapistText: {
    ...typography.callout,
  },
  patientText: {
    ...typography.body,
    fontWeight: '500',
  },
});
