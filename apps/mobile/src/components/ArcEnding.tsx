import { Text } from 'react-native';
import { MECHANIC_NOTE } from '@therapy-sim/engine';
import type { ArcReview } from '@therapy-sim/engine';
import { Card } from './Card';
import { rtl, useTheme } from '../theme';

/**
 * The arc's ending on a phone: what happened, hour by hour, and what was
 * played.
 *
 * Everything here is `reviewArc`'s, a selector over the save rather than
 * anything stored, so this renders the same on a run finished last month.
 * The closing prose comes first because its first line is the outcome and
 * its cause, correctly gendered and naming the hour.
 *
 * Two rules, the same two the web build states, because the temptation is
 * in the data rather than in the design. `review.sessions[i].delta` is the
 * hidden model and exists so a UI can draw the shape of six hours, not so
 * it can print one of the four numbers the player was deliberately never
 * shown. `review.arrival` is four named situations and not four rungs, so
 * it is not rendered: the closing lines already say it in words, and a
 * phone screen is exactly where someone would be tempted to turn it into a
 * badge.
 *
 * No empty state for an hour: `summarize` always says something, and for an
 * hour that moved nothing it says "פגישה שקטה". review.test.ts holds it to
 * that, so a fallback here would be a second sentence for the same
 * situation.
 */
export function ArcEnding({ review, sessionNoun }: { review: ArcReview; sessionNoun: string }) {
  const t = useTheme();
  return (
    <>
      <Card padding="lg">
        {review.closing.map((line, i) => (
          <Text key={i} style={[t.type.body, rtl, { color: t.fg }]}>
            {line}
          </Text>
        ))}
      </Card>

      {review.sessions.map((hour) => (
        <Card key={hour.index} padding="lg">
          <Text style={[t.type.label, rtl, { color: t.muted }]}>
            {`${sessionNoun} ${hour.index + 1}`}
          </Text>
          {hour.notes.map((n, i) => (
            <Text key={i} style={[t.type.body, rtl, { color: t.fg }]}>
              • {n}
            </Text>
          ))}
        </Card>
      ))}

      {review.tally.length > 0 && (
        <Card padding="lg">
          <Text style={[t.type.label, rtl, { color: t.muted }]}>מה עשית</Text>
          {review.tally.map((item) => (
            <Text key={item.id} style={[t.type.body, rtl, { color: t.fg }]}>
              {`${item.label} · ${item.count}`}
            </Text>
          ))}
          <Text style={[t.type.micro, rtl, { color: t.muted }]}>{MECHANIC_NOTE}</Text>
        </Card>
      )}
    </>
  );
}
