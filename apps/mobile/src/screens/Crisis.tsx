import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Button, Card, Display, Gap, Lead, Meta, ScrollPage, Title } from '../components/ui';
import { HIT, border, space, useTheme } from '../theme';

/**
 * Real help, one tap from anywhere in the app.
 *
 * This is not a formality for App Review. The app simulates a conversation
 * about wanting to die, and some of the people playing it will not be at a
 * comfortable distance from that subject. A game about noticing distress
 * that gives you nowhere to go is the wrong shape.
 *
 * So it is reachable from every screen, never behind a menu, and the numbers
 * are live links. It is also the one screen that does not whisper: the names
 * are set at heading size and the call is a filled button, because this is
 * not something to be scanned past.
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
      <View
        style={[s.bar, { paddingTop: insets.top + space.sm, borderColor: t.line }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="חזרה"
          onPress={onClose}
          hitSlop={8}
          style={s.barTap}
        >
          <Meta>→ חזרה</Meta>
        </Pressable>
      </View>

      <ScrollPage skipTopInset>
        <Display>אם קשה לך עכשיו</Display>
        <Gap size="xs" />
        <Lead>המשחק הזה הוא בדיה. השורות האלה לא.</Lead>
        <Gap size="lg" />

        {RESOURCES.map((r) => (
          <Card key={r.name} style={{ marginBottom: space.md }}>
            <Title>{r.name}</Title>
            <Body tone="quiet">{r.detail}</Body>
            {r.action && (
              <Button
                label={r.action.label}
                onPress={() => void Linking.openURL(r.action!.url)}
                style={{ marginTop: space.sm }}
              />
            )}
          </Card>
        ))}

        <Button
          label="חזרה"
          variant="quiet"
          onPress={onClose}
          style={{ marginTop: space.lg, alignSelf: 'center' }}
        />
      </ScrollPage>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { paddingHorizontal: space.gutter, paddingBottom: space.sm, borderBottomWidth: border.hair },
  barTap: { minHeight: HIT, minWidth: HIT, justifyContent: 'center', alignItems: 'flex-end' },
});
