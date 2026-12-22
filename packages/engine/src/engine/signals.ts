import type { Lang, Localized } from '../i18n/lang';
import { t } from '../i18n/lang';
import { roleOf } from './roles';
import { BANDS, HOUR_LINES, SUMMARY_LINES, TURNS_LEFT } from './signals.strings';
import type { BandText } from './signals.strings';
import type { GameState, Case, Vitals } from './types';

/**
 * The fog of war.
 *
 * The player must never see the vitals. They see behaviour and infer state:
 * learning to read a person is the actual skill the game teaches. Every
 * number in `Vitals` must have an observable channel here, or it is invisible
 * and therefore unfair to balance around.
 *
 * The sentences moved to `signals.strings.ts` when the second language
 * arrived. The thresholds stayed, because they are balance and not prose.
 */
export type Signal = {
  channel: 'body' | 'voice' | 'content' | 'frame';
  text: string;
};

/**
 * Hebrew has no neutral third person, so every observation has to be written
 * twice. Cheaper than the alternative, which is a patient the game keeps
 * misgendering.
 */
export type Voice = 'm' | 'f';

/** Pick a gendered, translated line. The one place that does both at once. */
function line(pair: BandText, voice: Voice, lang: Lang): string {
  return t(pair[voice], lang);
}

export function readSignals(state: GameState, voice: Voice, lang: Lang): Signal[] {
  return BANDS.filter((b) => b.when(state.vitals)).map((b) => ({
    channel: b.channel,
    text: line(b.text, voice, lang),
  }));
}

/**
 * One-line gist for the session summary.
 *
 * Takes `voice` for the same reason readSignals above it does, and it is
 * worth saying why this was wrong rather than just fixing it. Every line
 * here was written in the masculine and the function never asked which
 * patient it was describing, so Noa's summaries called her הוא. The signals
 * directly above had carried both forms since they were written; the summary
 * simply never got the argument.
 *
 * It is the second instance of the same mistake in this codebase: the web
 * app's composer asked "מה אתה אומר לה?" about every patient. Hebrew
 * inflects far more than English does, so a string written once is a string
 * that is wrong for half the cases, and the default being masculine is what
 * lets it go unnoticed.
 *
 * It returns the pair rather than a sentence, and that is the language rule
 * for the whole engine: **state never holds a rendered string**. These notes
 * are written into `GameState.sessionNotes` by the reducer, and a player who
 * switches language halfway through an arc must see the earlier hours in the
 * new language, not a trail of the old one. Nothing resolves until a screen
 * asks for it.
 */
export function summarize(before: Vitals, after: Vitals, voice: Voice): Localized[] {
  const notes: Localized[] = [];
  const d = (k: keyof Vitals) => after[k] - before[k];
  const say = (pair: BandText) => notes.push(pair[voice]);

  if (d('alliance') >= 8) say(SUMMARY_LINES.warmed);
  if (d('alliance') <= -8) say(SUMMARY_LINES.cracked);
  if (d('insight') >= 10) say(SUMMARY_LINES.landed);
  // Not inflected: it describes the hour, not the patient.
  if (d('insight') <= 0 && d('alliance') > 0) notes.push(HOUR_LINES.pleasantAndEmpty);
  if (d('defenses') >= 12) say(SUMMARY_LINES.guarded);
  if (after.distress >= 75) say(SUMMARY_LINES.flooded);

  return notes.length ? notes : [HOUR_LINES.quiet];
}

/**
 * The turn counter, as a sentence with something at stake in it.
 *
 * It used to be "נותרו 4 פניות", which is a number on a screen and says
 * nothing about why anyone should care. A player who has not yet worked out
 * what the game is about reads it as a budget, spends it like one, and
 * learns what it was for after the hour is over.
 *
 * Two sentences, and the second one is the point: the hour ends either way,
 * but whether they come back is the thing the count is actually measuring.
 * It is said on the first session only. By the second the player knows what
 * running out costs, and a warning repeated every hour is wallpaper.
 *
 * Not said at all in an assessment hour, because it would be false: that
 * mode ends in a formulation and a disposition, and nobody walks out of it.
 *
 * The fallback past twenty keeps the digit rather than inventing grammar: a
 * wrong Hebrew numeral reads worse than a figure, and a session longer than
 * twenty turns is a content change that should come back through here.
 */
export function turnsLine(state: GameState, c: Case, lang: Lang): string[] {
  const written = TURNS_LEFT[state.turnsRemaining];
  const count = written
    ? t(written, lang)
    : lang === 'en'
      ? `${state.turnsRemaining} turns left.`
      : `נותרו ${state.turnsRemaining} פניות.`;

  const arc = c.mode !== 'assessment';
  if (!arc || state.sessionIndex > 0) return [count];

  /* What running out costs is not the same sentence in four rooms. A
     patient who does not come back, a student who stops trying and a
     participant who stops speaking are three different losses, and the
     counter is only worth reading if it names the right one. */
  const stake = roleOf(c.role).stake;
  return [count, t(c.voice === 'f' ? stake.f : stake.m, lang)];
}
