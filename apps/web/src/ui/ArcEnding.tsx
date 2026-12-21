import { MECHANIC_NOTE } from '@therapy-sim/engine';
import type { ArcReview, RoleDefinition } from '@therapy-sim/engine';

/**
 * The six hours, and what was played in them.
 *
 * Everything here is `reviewArc`'s, which is a selector over a save rather
 * than anything stored, so this screen can be opened on a run finished last
 * month and show the same account. The heading is the caller's, because it
 * is the one line both endings share: a case with its own authored feedback
 * gets the same heading over a different screen.
 *
 * Two things this must not do, both of them asserted in review.test.ts and
 * stated again here because the temptation is in the data:
 *
 *  - `review.sessions[i].delta` is the hidden model. It is on the object so
 *    a UI can draw the SHAPE of a relationship over six hours, which is a
 *    picture. Printing one of its four numbers would retroactively turn the
 *    arc into the dashboard the player was deliberately not shown.
 *  - `review.arrival` is four named situations, not four rungs. Sorting or
 *    scoring them would invent the judgement the engine refused to make, so
 *    it is not rendered at all here; the closing lines already say it in
 *    words.
 *
 * The tally is counts of button presses and says so beside itself, for the
 * same reason `CaseFeedback` does: a bare number on an ending screen reads
 * as a score unless something stops it.
 *
 * There is no empty state for an hour, and that is the engine's doing
 * rather than an omission: `summarize` always has at least one thing to
 * say, and for an hour that moved nothing it says so, "פגישה שקטה". A
 * fallback written here would be a second sentence for the same situation,
 * in a worse place, and review.test.ts pins the guarantee it would be
 * covering for.
 */
export function ArcEnding({
  review,
  role,
  heading,
}: {
  review: ArcReview;
  role: RoleDefinition;
  heading: string;
}) {
  return (
    <section className="card" aria-label="מהלך הקשת">
      <h2>{heading}</h2>
      {review.closing.map((line, i) => (
        <p key={i}>{line}</p>
      ))}

      {review.sessions.map((hour) => (
        <div key={hour.index}>
          <h2>{`${role.sessionNoun} ${hour.index + 1}`}</h2>
          <ul>
            {hour.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      ))}
      {review.tally.length > 0 && (
        <div>
          <h2>מה עשית</h2>
          <ul className="tally">
            {review.tally.map((t) => (
              <li key={t.id}>
                <span>{t.label}</span>
                <span className="muted">{t.count}</span>
              </li>
            ))}
          </ul>
          <p className="muted">{MECHANIC_NOTE}</p>
        </div>
      )}
    </section>
  );
}
