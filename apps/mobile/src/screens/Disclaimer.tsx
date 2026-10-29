import { View } from 'react-native';
import { Body, Button, Card, Display, Gap, Heading, Read, ScrollPage } from '../components/ui';
import { space } from '../theme';

/**
 * The first screen, every launch, with no way past it but through.
 *
 * Two reasons, and the second is the one that actually matters. App Review
 * will look hard at an app that simulates suicide-risk assessment, and this
 * is what tells them what it is. But a precise numeric system reads as
 * authoritative whether or not it has earned it — that is the same concern
 * SOURCES.md exists for, and on a phone, with no repository to read, this
 * screen is the only place it can be said.
 */
export function Disclaimer({ onAccept, onCrisis }: { onAccept: () => void; onCrisis: () => void }) {
  return (
    <ScrollPage>
      <Display>לפני שמתחילים</Display>
      <Gap size="lg" />

      {/* The one sentence somebody who reads nothing else should still
          come away with, so it is the only thing on a surface of its own. */}
      <Card>
        <Read>זהו משחק. המטופלים בו הם דמויות בדיוניות, והשיחות איתם כתובות מראש.</Read>
      </Card>

      <Section title="מה זה לא">
        לא כלי הדרכה קליני, לא תחליף להכשרה או להדרכה, ולא כלי סינון. אין
        להשתמש בו כדי להעריך אדם אמיתי — לא אחר, ולא את עצמך.
      </Section>

      <Section title="על המספרים">
        המשחק מציג מצבים קליניים במונחים מדויקים, וזה עלול להיראות סמכותי יותר
        ממה שהוא. חלק מהמושגים מבוססים על כלים אמיתיים ומתועדים — PHQ-9, סולם
        קולומביה. כל המספרים שמניעים את המשחק עצמו הומצאו לצורך עיצוב המשחק,
        ואין להם תוקף קליני.
      </Section>

      <Section title="תוכן">
        המשחק עוסק בדיכאון ובמחשבות אובדניות. אם הנושא קרוב אליך עכשיו, יש כאן
        מספרים של עזרה אמיתית — והם זמינים מכל מסך.
      </Section>

      <Button
        label="מספרים לעזרה מיידית"
        variant="outline"
        tone="danger"
        onPress={onCrisis}
        style={{ marginTop: space.xxl }}
      />
      <Button label="הבנתי, להתחיל" onPress={onAccept} style={{ marginTop: space.md }} />
    </ScrollPage>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Heading>{title}</Heading>
      <Gap size="xs" />
      <Body tone="quiet">{children}</Body>
    </View>
  );
}
