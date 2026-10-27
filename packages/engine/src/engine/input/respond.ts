import { apiUrl } from './config';
import type { GameState, TranscriptEntry } from '../types';

/**
 * Client half of the rephraser.
 *
 * Same shape as the classifier: no key here, and any failure falls back to
 * the authored line, which is always a correct answer — just a stiffer one.
 */
export type Rephraser = (args: {
  authored: string;
  playerLine: string;
  history: TranscriptEntry[];
  voice?: 'm' | 'f';
}) => Promise<string>;

export const apiRephrase: Rephraser = async ({ authored, playerLine, history, voice }) => {
  try {
    const res = await fetch(apiUrl('/api/respond'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        authored,
        playerLine,
        voice,
        history: history.slice(-6).map((e) => ({ who: e.who, text: e.text })),
      }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { text?: string };
    return data.text?.trim() || authored;
  } catch {
    return authored;
  }
};

/** The last thing the patient said, and the line the player said before it. */
export function lastExchange(
  state: GameState,
): { index: number; authored: string; playerLine: string } | null {
  for (let i = state.transcript.length - 1; i >= 0; i--) {
    const entry = state.transcript[i];
    if (!entry || entry.who !== 'patient') continue;
    for (let j = i - 1; j >= 0; j--) {
      const prior = state.transcript[j];
      if (!prior) continue;
      if (prior.who === 'therapist') {
        return { index: i, authored: entry.text, playerLine: prior.text };
      }
      // A patient line with no therapist line before it is the opening beat,
      // which answers nothing and needs no fitting.
      if (prior.who === 'patient') return null;
    }
    return null;
  }
  return null;
}
