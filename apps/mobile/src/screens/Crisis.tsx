import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, rtl, rtlCenter, useTheme } from '../theme';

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

type Resource = {
  name: string;
  detail: string;
  action?: { label: string; url: string };
};

const RESOURCES: Resource[] = [
  {
    name: 'מד"א — 101',
    detail: 'בסכנה מיידית לחיים. חירום רפואי, מסביב לשעון.',
    action: { label: 'חיוג 101', url: 'tel:101' },
  },
  {
    name: 'ער"ן — 1201',
    detail: 'עזרה ראשונה נפשית בטלפון, בהתנדבות, מסביב לשעון וללא תשלום.',
    action: { label: 'חיוג 1201', url: 'tel:1201' },
  },
  {
    name: 'סה"ר — סיוע והקשבה ברשת',
    detail: 'שיחה בכתב עם מתנדב, בלי לדבר בטלפון.',
    action: { label: 'פתיחת האתר', url: 'https://sahar.org.il' },
  },
  {
    name: 'נט"ל — 1-800-363-363',
    detail: 'תמיכה בנפגעי טראומה על רקע לאומי ומלחמה.',
    action: { label: 'חיוג', url: 'tel:1800363363' },
  },
];

export function Crisis({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {/* A way back at the top as well as the bottom: on a short phone the
          list scrolls, and the only exit should not be below the fold. */}
      <View style={[s.bar, { paddingTop: insets.top + 8, borderColor: t.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="חזרה"
          onPress={onClose}
          hitSlop={8}
          style={s.barTap}
        >
          <Text style={[s.barText, rtl, { color: t.muted }]}>→ חזרה</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={[s.title, rtl, { color: t.fg }]}>אם קשה לך עכשיו</Text>
        <Text style={[s.lead, rtl, { color: t.muted }]}>
          המשחק הזה הוא בדיה. השורות האלה לא.
        </Text>

        {RESOURCES.map((r) => (
          <View key={r.name} style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
            <Text style={[s.name, rtl, { color: t.fg }]}>{r.name}</Text>
            <Text style={[s.detail, rtl, { color: t.muted }]}>{r.detail}</Text>
            {r.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(r.action!.url)}
                style={[s.action, { borderColor: t.fg }]}
              >
                <Text style={[s.actionText, rtlCenter, { color: t.fg }]}>{r.action.label}</Text>
              </Pressable>
            )}
          </View>
        ))}

        <Pressable accessibilityRole="button" onPress={onClose} style={s.close}>
          <Text style={[s.closeText, rtlCenter, { color: t.muted }]}>חזרה</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { paddingHorizontal: 20, paddingBottom: 8, borderBottomWidth: 1 },
  barTap: { minHeight: HIT, minWidth: HIT, justifyContent: 'center', alignItems: 'flex-end' },
  barText: { fontSize: 15 },
  page: { padding: 20, paddingTop: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: '600' },
  lead: { fontSize: 15, marginBottom: 8 },
  card: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 6 },
  name: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20 },
  action: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  actionText: { fontSize: 15, fontWeight: '500' },
  close: { minHeight: HIT, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  closeText: { fontSize: 15 },
});
