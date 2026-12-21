import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, rtl, rtlCenter, useTheme, spacing, radius, typography } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
// The list itself lives in the engine, so the phone and the web build
// cannot drift apart on a phone number. See content/crisis.ts.
import { CRISIS_LEAD, CRISIS_RESOURCES, CRISIS_TITLE } from '@therapy-sim/engine';

/**
 * Real help, one tap from anywhere in the app.
 *
 * This is not a formality for App Review. The app simulates a conversation
 * about wanting to die, and some of the people playing it will not be at a
 * comfortable distance from that subject. A game about noticing distress
 * that gives you nowhere to go is the wrong shape.
 *
 * So it is reachable from every screen, never behind a menu, and the numbers
 * are live links.
 */

export function Crisis({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={[s.bar, { paddingTop: insets.top + spacing.sm, borderColor: t.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="חזרה"
          onPress={onClose}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            s.barTap,
            { backgroundColor: pressed ? t.ripple : 'transparent' },
          ]}
        >
          <Text style={[s.barText, rtl, { color: t.fgSecondary }]}>→ חזרה</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        <Text style={[s.title, rtl, { color: t.fg }]}>{CRISIS_TITLE}</Text>
        <Text style={[s.lead, rtl, { color: t.fgSecondary }]}>
          {CRISIS_LEAD}
        </Text>

        {CRISIS_RESOURCES.map((r) => (
          <Card key={r.name} padding="lg">
            <Text style={[s.name, rtl, { color: t.fg }]}>{r.name}</Text>
            <Text style={[s.detail, rtl, { color: t.fgSecondary }]}>{r.detail}</Text>
            {r.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(r.action!.url)}
                style={({ pressed }) => [
                  s.action,
                  { borderColor: t.primary, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[s.actionText, rtlCenter, { color: t.primary }]}>{r.action.label}</Text>
              </Pressable>
            )}
          </Card>
        ))}

        <Button label="חזרה" onPress={onClose} variant="ghost" fullWidth />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  barTap: {
    minHeight: HIT,
    minWidth: HIT,
    justifyContent: 'center',
    alignItems: 'flex-end',
    borderRadius: radius.sm,
  },
  barText: {
    ...typography.callout,
  },
  page: {
    padding: spacing.lg,
    paddingTop: spacing.base,
    gap: spacing.base,
  },
  title: {
    ...typography.title2,
  },
  lead: {
    ...typography.body,
    marginBottom: spacing.sm,
  },
  name: {
    ...typography.headline,
  },
  detail: {
    ...typography.subheadline,
  },
  action: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  actionText: {
    ...typography.bodyMedium,
  },
});
