import type { Lang, Localized } from '../i18n/lang';
import { t } from '../i18n/lang';

/**
 * What the areas of a person's life are called, on screen.
 *
 * `Case.topics` and `Choice.topic` are machine keys: the coverage logic
 * matches one against the other, and they are written in English because
 * ids in this codebase are. The reveal card then printed them straight,
 * which meant a Hebrew player read `work · family · body · meaning` in
 * English, and still would have in an English run that drew a case whose
 * author had written the slugs in Hebrew.
 *
 * So the id stays an id and this table says it out loud. The alternative
 * was making `topics` a `Text[]`, which would have made the one value that
 * has to be comparable also the one value that is two sentences.
 *
 * Deliberately not exhaustive over a union: topics are free-form per case,
 * and a case may want one nobody anticipated. `topicLabel` falls back to
 * the id, and `i18n.test.ts` fails if any *shipped* case uses a topic with
 * no label, so an unlabelled one cannot reach a player without being
 * noticed.
 */
export const TOPIC_LABEL: Record<string, Localized> = {
  /* the therapy cases */
  work: { he: 'עבודה', en: 'work' },
  family: { he: 'משפחה', en: 'family' },
  father: { he: 'אבא', en: 'his father' },
  daughter: { he: 'הבת', en: 'her daughter' },
  divorce: { he: 'גירושים', en: 'the divorce' },
  body: { he: 'הגוף', en: 'the body' },
  meaning: { he: 'משמעות', en: 'meaning' },
  shame: { he: 'בושה', en: 'shame' },
  avoidance: { he: 'הימנעות', en: 'avoidance' },

  /* the classroom */
  exponents: { he: 'חזקות', en: 'exponents' },
  rules: { he: 'כללים', en: 'the rules' },

  /* the coaching room */
  theJob: { he: 'התפקיד', en: 'the job' },
  time: { he: 'זמן', en: 'time' },
  beingFound: { he: 'להיחשף', en: 'being found out' },

  /* the group */
  theLaunch: { he: 'ההשקה', en: 'the launch' },
  theWarning: { he: 'האזהרה', en: 'the warning' },
  theRoom: { he: 'החדר', en: 'the room' },
};

/** The topic's name in this language, or the id when nobody named it. */
export function topicLabel(id: string, lang: Lang): string {
  const label = TOPIC_LABEL[id];
  return label ? t(label, lang) : id;
}

/** Every topic a case holds, said out loud, in order. */
export function topicLine(topics: readonly string[], lang: Lang): string {
  return topics.map((id) => topicLabel(id, lang)).join(' · ');
}
