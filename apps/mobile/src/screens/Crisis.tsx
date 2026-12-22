import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWords } from '../lang';
import { HIT, useTheme, spacing } from '../theme';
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
  const { ui, txt, dir, dirCenter, startEdge } = useWords();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={[s.bar, { paddingTop: insets.top + spacing.sm, borderColor: t.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ui('back')}
          onPress={onClose}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            s.barTap,
            startEdge,
            { borderRadius: t.radius.sm, backgroundColor: pressed ? t.pressed : 'transparent' },
          ]}
        >
          {/* The arrow is "back", not "left": `UI.backArrow` turns it round
              for an English page, because an arrow pointing out of the
              screen is the one thing a direction switch must not leave
              behind. */}
          <Text style={[t.type.callout, dir, { color: t.fgQuiet }]}>{ui('backArrow')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        <Text style={[t.type.title2, dir, { color: t.fg }]}>{txt(CRISIS_TITLE)}</Text>
        <Text style={[t.type.body, s.lead, dir, { color: t.fgQuiet }]}>{txt(CRISIS_LEAD)}</Text>

        {CRISIS_RESOURCES.map((r) => (
          // Keyed on where it sends you, not on the name: the name is a pair
          // now, and the URL is the one stable identifier a resource has.
          <Card key={r.action?.url ?? r.name.he} padding="lg">
            <Text style={[t.type.headline, dir, { color: t.fg }]}>{txt(r.name)}</Text>
            <Text style={[t.type.subheadline, dir, { color: t.fgQuiet }]}>{txt(r.detail)}</Text>
            {r.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(r.action!.url)}
                style={({ pressed }) => [
                  s.action,
                  { borderRadius: t.radius.md, borderColor: t.danger, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[t.type.bodyMedium, dirCenter, { color: t.danger }]}>
                  {txt(r.action.label)}
                </Text>
              </Pressable>
            )}
          </Card>
        ))}

        <Button label={ui('back')} onPress={onClose} variant="ghost" fullWidth />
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
    /* The edge comes from `startEdge`: the label hugs the right of its 44pt
       box in Hebrew and the left of it in English. */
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
