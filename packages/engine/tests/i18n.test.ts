import { describe, expect, it } from 'vitest';
import { DEBRIEF_LINES, forVoice } from '../src/engine/assessment/scoring.strings';
import {
  CASES,
  CRISIS_LEAD,
  CRISIS_RESOURCES,
  CRISIS_TITLE,
  LANGS,
  LANG_LABEL,
  ROLES,
  ROLE_NAMES,
  TECHNIQUES,
  TOPIC_LABEL,
  UI,
  availableChoices,
  initGame,
  isLocalized,
  nodeText,
  reducer,
  reviewArc,
  t,
  turnsLine,
} from '../src/index';
import type { Case, Lang, Localized, Text, TechniqueId } from '../src/index';

/**
 * The shipping gate for the second language.
 *
 * Two jobs, and the first one is the whole reason this file exists rather
 * than a convention in a comment: **find the Hebrew that nobody
 * translated**. A half-translated product is not obviously broken. The
 * Hebrew side still reads perfectly, every test that was written in Hebrew
 * still passes, and the only person who sees the problem is the one reading
 * the English, which is nobody on this team. So it has to be a sweep over
 * everything shipped, not a list of the strings somebody remembered.
 *
 * The second job is the invariant underneath the feature: the language is
 * not part of the game. Same seed, same ids, same vitals, same branch, in
 * both. If a run diverges because of a dropdown, the simulation stopped
 * being one simulation.
 */

/** Every authored string on a case, with a path for the failure message. */
function* authored(c: Case): Generator<[string, Text]> {
  yield [`${c.id}.name`, c.name];
  yield [`${c.id}.presenting`, c.presenting];
  yield [`${c.id}.referral`, c.referral];
  for (const [i, s] of c.sessions.entries()) yield [`${c.id}.sessions[${i}].briefing`, s.briefing];
  for (const ch of c.alwaysAvailable ?? []) yield [`${c.id}.always.${ch.id}`, ch.text];
  for (const node of Object.values(c.nodes)) {
    yield [`${c.id}.${node.id}.text`, node.text];
    for (const [i, v] of (node.variants ?? []).entries()) {
      yield [`${c.id}.${node.id}.variants[${i}]`, v.text];
    }
    for (const ch of node.choices) yield [`${c.id}.${node.id}.${ch.id}`, ch.text];
  }
}

describe('nothing ships half-translated', () => {
  it('has both languages on every authored line of every case', () => {
    const missing: string[] = [];
    for (const c of Object.values(CASES)) {
      for (const [path, value] of authored(c)) {
        if (!isLocalized(value)) missing.push(path);
      }
    }
    expect(missing, `untranslated: ${missing.slice(0, 20).join(', ')}`).toEqual([]);
  });

  it('never leaves Hebrew sitting in an English field, or the reverse', () => {
    const wrong: string[] = [];
    for (const c of Object.values(CASES)) {
      for (const [path, value] of authored(c)) {
        if (!isLocalized(value)) continue;
        // A pasted Hebrew string in the `en` slot is the commonest way a
        // translation pass "finishes" without finishing.
        if (/[א-ת]/.test(value.en)) wrong.push(`${path}: Hebrew in en`);
        if (!/[א-ת]/.test(value.he)) wrong.push(`${path}: no Hebrew in he`);
      }
    }
    expect(wrong, wrong.slice(0, 20).join(', ')).toEqual([]);
  });

  it('translates every word of chrome', () => {
    for (const [key, value] of Object.entries(UI)) {
      expect(isLocalized(value), `UI.${key}`).toBe(true);
    }
  });

  it('translates every move, name and blurb', () => {
    for (const id of Object.keys(TECHNIQUES) as TechniqueId[]) {
      expect(isLocalized(TECHNIQUES[id].label), `${id}.label`).toBe(true);
      expect(isLocalized(TECHNIQUES[id].blurb), `${id}.blurb`).toBe(true);
    }
  });

  it('translates the crisis card, and leaves its numbers alone', () => {
    expect(isLocalized(CRISIS_TITLE)).toBe(true);
    expect(isLocalized(CRISIS_LEAD)).toBe(true);
    for (const r of CRISIS_RESOURCES) {
      expect(isLocalized(r.name), 'crisis name').toBe(true);
      expect(isLocalized(r.detail), 'crisis detail').toBe(true);
      if (r.action) expect(isLocalized(r.action.label), 'crisis action').toBe(true);
      // The one thing a translation must never touch. A wrong emergency
      // number is the worst bug this product could ship, and it would look
      // exactly like a correct one.
      const digits = (s: string) => s.replace(/\D/g, '');
      expect(digits(r.name.en), 'the number changed in translation').toBe(digits(r.name.he));
    }
  });

  /**
   * The reveal card prints a case's `topics`, which are machine keys.
   *
   * They are English because ids here are English, and they went to the
   * screen raw, so a Hebrew player read "work · family · body". The ids
   * stay ids; `TOPIC_LABEL` says them out loud. This fails if a case ships
   * a topic nobody named, which is the only way that regresses.
   */
  it('names every topic any shipped case uses', () => {
    const unnamed = new Set<string>();
    for (const c of Object.values(CASES)) {
      for (const id of c.topics) if (!TOPIC_LABEL[id]) unnamed.add(id);
    }
    expect([...unnamed], 'topics with no label').toEqual([]);
  });

  it('points its arrows out of the page in both directions', () => {
    // "Back" and "leave" both go out, and out is a different way in each
    // language. These two disagreed: one pointed into an English page.
    expect(UI.backArrow.he).toContain('→');
    expect(UI.backArrow.en).toContain('←');
    expect(UI.exitShort.he).toContain('→');
    expect(UI.exitShort.en).toContain('←');
  });

  it('calls each language by its own name, untranslated', () => {
    expect(LANG_LABEL.he).toBe('עברית');
    expect(LANG_LABEL.en).toBe('English');
  });
});

describe('the language is not part of the game', () => {
  /** Walk a case the same way in each language and keep what happened. */
  function walk(c: Case, lang: Lang, seed: number) {
    let state = reducer(initGame(c, seed), { type: 'START_SESSION' }, c);
    const trail: string[] = [];
    const said: string[] = [];

    for (let turn = 0; turn < 12; turn++) {
      const choices = availableChoices(state, c);
      if (choices.length === 0) break;
      // Always the first available move, so the two runs make the same
      // decisions and any divergence is the language's fault.
      const choice = choices[0]!;
      trail.push(`${state.nodeId}/${choice.id}`);
      said.push(t(nodeText(c.nodes[state.nodeId ?? '']!, state), lang));
      const next = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, c);
      if (next === state) break;
      state = next;
    }
    return { trail, said, state };
  }

  it('takes the same path and ends on the same numbers in either language', () => {
    for (const c of Object.values(CASES)) {
      const he = walk(c, 'he', 7);
      const en = walk(c, 'en', 7);
      expect(en.trail, `${c.id} took a different path`).toEqual(he.trail);
      expect(en.state.vitals, `${c.id} ended on different vitals`).toEqual(he.state.vitals);
      expect(en.state.rngCursor, `${c.id} drew differently`).toBe(he.state.rngCursor);
      expect(en.state.turnsRemaining).toBe(he.state.turnsRemaining);
      // And it really did say something different, or the test proves nothing.
      expect(en.said).not.toEqual(he.said);
    }
  });

  /**
   * The requirement, stated as a test.
   *
   * There is no "switch language" action and that is the design: the
   * language is an attribute on the document, the state is a reducer over
   * ids and `Text`, and the two never meet. So switching is the same state
   * read twice, and this is what that looks like from the engine's side.
   */
  it('reads one run in both languages without touching the run', () => {
    const c = CASES.itay!;
    let state = reducer(initGame(c, 3), { type: 'START_SESSION' }, c);
    for (let i = 0; i < 4; i++) {
      const choice = availableChoices(state, c)[0];
      if (!choice) break;
      state = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, c);
    }

    const before = JSON.stringify(state);
    const he = turnsLine(state, c, 'he');
    const en = turnsLine(state, c, 'en');
    expect(JSON.stringify(state), 'reading the state changed it').toBe(before);
    expect(en).not.toEqual(he);
    expect(en).toHaveLength(he.length);
  });

  it('keeps nothing rendered in the state itself', () => {
    const c = CASES.itay!;
    let state = reducer(initGame(c, 11), { type: 'START_SESSION' }, c);
    for (let i = 0; i < 6; i++) {
      const choice = availableChoices(state, c)[0];
      if (!choice) break;
      state = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, c);
    }
    state = reducer(state, { type: 'END_SESSION' }, c);

    /* Every transcript line and every session note came from authored
       content, so each has to still be a pair. A plain string here means
       the reducer resolved something, and a player switching language
       would be left with a trail of the old one. */
    for (const entry of state.transcript) {
      expect(isLocalized(entry.text), `transcript: ${JSON.stringify(entry.text)}`).toBe(true);
    }
    for (const note of state.sessionNotes) {
      expect(isLocalized(note), `note: ${JSON.stringify(note)}`).toBe(true);
    }
  });

  /**
   * A rephrase is the server's better version of one authored line, in one
   * language. It used to overwrite the pair with that sentence, so a player
   * who switched afterwards read the old language for the rest of the run,
   * and carried it into their save.
   */
  it('keeps a rephrase to the language it was written in', () => {
    const c = CASES.itay!;
    let state = reducer(initGame(c, 2), { type: 'START_SESSION' }, c);
    const choice = availableChoices(state, c)[0]!;
    state = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, c);

    const index = state.transcript.map((e) => e.who).lastIndexOf('person');
    const authored = state.transcript[index]!.text;
    const fitted = 'שורה שהשרת התאים.';
    const after = reducer(state, { type: 'REPHRASE', index, text: fitted, lang: 'he' }, c);

    expect(t(after.transcript[index]!.text, 'he')).toBe(fitted);
    expect(t(after.transcript[index]!.text, 'en')).toBe(t(authored, 'en'));
    expect(isLocalized(after.transcript[index]!.text)).toBe(true);
  });

  it('writes the whole arc review in either language, with the same shape', () => {
    const c = CASES.itay!;
    const state = reducer(initGame(c, 5), { type: 'START_SESSION' }, c);
    for (const lang of LANGS) {
      const review = reviewArc(state, c, lang);
      expect(review).not.toBeNull();
      expect(review!.closing.length).toBeGreaterThan(0);
      for (const line of review!.closing) {
        if (lang === 'en') expect(line, line).not.toMatch(/[א-ת]/);
        else expect(line, line).toMatch(/[א-ת]/);
      }
      // The counting footnote too, which was hard-coded Hebrew in the web
      // build and so was never anyone's job to translate.
      if (lang === 'en') expect(review!.spent).not.toMatch(/[א-ת]/);
      expect(review!.spent).toMatch(/\d/);
    }
  });

  it('gives every role a full profile in both languages', () => {
    for (const id of ROLE_NAMES) {
      const r = ROLES[id];
      const fields: Localized[] = [r.you, r.them, r.meeting, r.meetings, r.blurb, r.ended];
      for (const f of fields) {
        for (const lang of LANGS) expect(t(f, lang).length, `${id}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('the debrief talks about the right person', () => {
  /**
   * The bug this catches was shipped and invisible: three of the debrief
   * lines talk about the person rather than to the player, Hebrew cannot
   * say that without choosing a gender, and they were written when the only
   * assessment case was a woman. Yigal's debrief called him "she" in
   * Hebrew. Nothing failed; it just read as somebody else's notes.
   */
  it('inflects for the person who was actually in the room', () => {
    const he = forVoice(DEBRIEF_LINES.neverAskedAboutMeans, 'm');
    const she = forVoice(DEBRIEF_LINES.neverAskedAboutMeans, 'f');
    expect(he.he).toContain('לו');
    expect(she.he).toContain('לה');
    expect(he.en).toContain('He');
    expect(she.en).toContain('She');
  });

  it('grades the two assessment cases in their own gender', () => {
    const assessments = Object.values(CASES).filter((c) => c.truth);
    // Two of them, and they are not the same gender: that is the whole
    // reason this has to be a parameter.
    expect(assessments.length).toBeGreaterThanOrEqual(2);
    expect(new Set(assessments.map((c) => c.voice ?? 'm')).size).toBe(2);
  });

  it('leaves every line that names nobody ungendered', () => {
    // A `{ m, f }` where the two halves are identical is a line somebody
    // split without needing to, and the next person will copy the pattern.
    for (const [key, line] of Object.entries(DEBRIEF_LINES)) {
      if ('he' in line) continue;
      expect(line.m.he, `${key} is gendered but identical`).not.toBe(line.f.he);
    }
  });
});
