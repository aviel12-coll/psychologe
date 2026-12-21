import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, rtl, rtlCenter, useTheme, spacing } from '../theme';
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
      <View style={[s.bar, { paddingTop: insets.top + spacing.sm, borderColor: t.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="חזרה"
          onPress={onClose}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            s.barTap,
            { borderRadius: t.radius.sm, backgroundColor: pressed ? t.pressed : 'transparent' },
          ]}
        >
          <Text style={[t.type.callout, rtl, { color: t.fgQuiet }]}>→ חזרה</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        <Text style={[t.type.title2, rtl, { color: t.fg }]}>{CRISIS_TITLE}</Text>
        <Text style={[t.type.body, s.lead, rtl, { color: t.fgQuiet }]}>
          {CRISIS_LEAD}
        </Text>

        {CRISIS_RESOURCES.map((r) => (
          <Card key={r.name} padding="lg">
            <Text style={[t.type.headline, rtl, { color: t.fg }]}>{r.name}</Text>
            <Text style={[t.type.subheadline, rtl, { color: t.fgQuiet }]}>{r.detail}</Text>
            {r.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(r.action!.url)}
                style={({ pressed }) => [
                  s.action,
                  { borderRadius: t.radius.md, borderColor: t.danger, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[t.type.bodyMedium, rtlCenter, { color: t.danger }]}>
                  {r.action.label}
                </Text>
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
  },
  page: {
    padding: spacing.lg,
    paddingTop: spacing.base,
    gap: spacing.base,
  },
  lead: {
    marginBottom: spacing.sm,
  },
  action: {
    borderWidth: 1,
    paddingVertical: spacing.md,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
});
