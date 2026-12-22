import { t } from '../../i18n/lang';
import type { Lang, Text } from '../../i18n/lang';
import { apiHeaders, apiUrl, reportQuotaRefusal } from './config';
import type { GameState, Role, TranscriptEntry } from '../types';

/**
 * Client half of the rephraser.
 *
 * Same shape as the classifier: no key here, and any failure falls back to
 * the authored line, which is always a correct answer, just a stiffer one.
 *
 * A 429 falls back the same way, because there is nothing else to return:
 * the signature is a string. It is still reported: `reportQuotaRefusal`
 * notifies whoever subscribed with `onQuotaExceeded`, so the UI can explain
 * the stiffness rather than let the player read it as the game being bad at
 * its job.
 */
export type Rephraser = (args: {
  authored: string;
  playerLine: string;
  history: TranscriptEntry[];
  voice?: 'm' | 'f';
  /** The language to rewrite in. The server refuses a request without it. */
  lang: Lang;
  /** Which room, so the server names the two speakers correctly. */
  role?: Role;
}) => Promise<string>;

export const apiRephrase: Rephraser = async ({
  authored,
  playerLine,
  history,
  voice,
  lang,
  role,
}) => {
  try {
    const res = await fetch(apiUrl('/api/respond'), {
      method: 'POST',
      headers: apiHeaders(),
      /*
       * One language on the wire, as with the classifier: the transcript
       * is authored as `{ he, en }` pairs and the model is being asked to
       * rewrite one line, not to translate.
       */
      body: JSON.stringify({
        authored,
        playerLine,
        voice,
        lang,
        role: role ?? 'therapist',
        history: history.slice(-6).map((e) => ({ who: e.who, text: t(e.text, lang) })),
      }),
    });
    if (res.status === 429) {
      await reportQuotaRefusal(res);
      return authored;
    }
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { text?: string };
    return data.text?.trim() || authored;
  } catch {
    return authored;
  }
};

/**
 * The last thing the patient said, and the line the player said before it.
 *
 * Both come back as authored `Text`, because the transcript holds authored
 * text and not sentences. Whoever sends this to be rephrased resolves it in
 * the language the player is reading, which is also the language the
 * rewrite has to come back in.
 */
export function lastExchange(
  state: GameState,
): { index: number; authored: Text; playerLine: Text } | null {
  for (let i = state.transcript.length - 1; i >= 0; i--) {
    const entry = state.transcript[i];
    if (!entry || entry.who !== 'person') continue;
    for (let j = i - 1; j >= 0; j--) {
      const prior = state.transcript[j];
      if (!prior) continue;
      if (prior.who === 'player') {
        return { index: i, authored: entry.text, playerLine: prior.text };
      }
      // A patient line with no therapist line before it is the opening beat,
      // which answers nothing and needs no fitting.
      if (prior.who === 'person') return null;
    }
    return null;
  }
  return null;
}
