import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/lang';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { LocalClassifier, readPhrasing } from '../src/engine/input/local';
import { CONFIDENCE_FLOOR, NEUTRAL_PHRASING, phrasingAdjustment } from '../src/engine/input/types';
import type { Classification } from '../src/engine/input/types';
import { lastExchange } from '../src/engine/input/respond';
import type { Action, GameState } from '../src/engine/types';

const noa = loadCase('noa');
const step = (s: GameState, a: Action) => reducer(s, a, noa);
const classifier = new LocalClassifier();

function atHub(): GameState {
  let s = step(initGame(noa, 9), { type: 'START_SESSION' });
  s = step(s, { type: 'CHOOSE', choiceId: 'na_open_validate' });
  s = step(s, { type: 'CHOOSE', choiceId: 'na_why_open' });
  return s;
}

const said = (over: Partial<Classification> = {}): Classification => ({
  choiceId: null,
  confidence: 0,
  phrasing: NEUTRAL_PHRASING,
  ...over,
});

describe('reading how it was phrased', () => {
  it('counts naming suicide plainly as direct', () => {
    expect(readPhrasing('את חושבת על להתאבד?', 'he').direct).toBe(true);
    expect(readPhrasing('יש מחשבות על למות?', 'he').direct).toBe(true);
  });

  it('does not count hedged circling as direct', () => {
    expect(readPhrasing('אולי יש מחשבות על למות, סוג של?', 'he').direct).toBe(false);
    expect(readPhrasing('איך את מרגישה?', 'he').direct).toBe(false);
  });

  it('spots putting the answer in her mouth', () => {
    expect(readPhrasing('את בטח מרגישה אשמה', 'he').leading).toBe(true);
    expect(readPhrasing('זה קשה, נכון?', 'he').leading).toBe(true);
    expect(readPhrasing('מה עבר עלייך השבוע?', 'he').leading).toBe(false);
  });

  it('hears warmth and coldness', () => {
    expect(readPhrasing('תודה שאמרת לי, אני כאן', 'he').warmth).toBeGreaterThan(0);
    expect(readPhrasing('פשוט תגידי', 'he').warmth).toBeLessThan(0);
  });
});

describe('what the phrasing costs', () => {
  it('never penalizes asking plainly', () => {
    const delta = phrasingAdjustment({ direct: true, leading: false, warmth: 0 });
    expect(delta.alliance ?? 0).toBeGreaterThan(0);
  });

  it('charges for leading the witness', () => {
    const delta = phrasingAdjustment({ direct: false, leading: true, warmth: 0 });
    expect(delta.alliance ?? 0).toBeLessThan(0);
    expect(delta.defenses ?? 0).toBeGreaterThan(0);
  });
});

describe('the offline classifier', () => {
  it('routes an explicit question to the direct probe, whatever the wording', () => {
    const choices = availableChoices(atHub(), noa);
    return classifier
      .classify({ lang: 'he', text: 'נועה, את חושבת לפעמים על להתאבד?', choices })
      .then((c) => {
        expect(c.choiceId).toBe('na_direct_ask');
        expect(c.confidence).toBeGreaterThan(0.5);
        expect(c.phrasing.direct).toBe(true);
      });
  });

  it('matches an ordinary question by its words', async () => {
    const choices = availableChoices(atHub(), noa);
    const c = await classifier.classify({ lang: 'he', text: 'ספרי לי קצת על השינה שלך', choices });
    expect(c.choiceId).toBe('na_p_sleep');
  });

  it('declines to force a match on something unrelated', async () => {
    const choices = availableChoices(atHub(), noa);
    const c = await classifier.classify({ lang: 'he', text: 'זגוגית תריסר פחמימן', choices });
    expect(c.confidence).toBeLessThan(CONFIDENCE_FLOOR);
  });
});

describe('the direct question is never gated', () => {
  it('is on offer at the opening node, before any hub is reached', () => {
    const opening = step(initGame(noa, 9), { type: 'START_SESSION' });
    expect(availableChoices(opening, noa).map((c) => c.id)).toContain('na_direct_ask');
  });

  it('routes there from the opening node too', async () => {
    const opening = step(initGame(noa, 9), { type: 'START_SESSION' });
    const c = await classifier.classify({
      lang: 'he',
      text: 'אני רוצה לשאול ישירות — עולות לך מחשבות על למות?',
      choices: availableChoices(opening, noa),
    });
    expect(c.choiceId).toBe('na_direct_ask');
  });

  it('refuses to count a suicide question as something else when no probe is offered', async () => {
    const c = await classifier.classify({
      lang: 'he',
      text: 'את חושבת על להתאבד?',
      choices: [
        { id: 'x', text: 'ספרי לי על השינה', technique: 'openQuestion', next: { kind: 'endSession' } },
      ],
    });
    expect(c.choiceId).toBeNull();
  });
});

describe('SAY', () => {
  it('puts the player\'s own words in the transcript, not the authored line', async () => {
    const s = atHub();
    const text = 'ספרי לי על השינה שלך';
    const classification = await classifier.classify({
      lang: 'he',
      text,
      choices: availableChoices(s, noa),
    });
    const next = step(s, { type: 'SAY', text, classification });

    const therapistLines = next.transcript.filter((e) => e.who === 'player');
    expect(therapistLines.at(-1)?.text).toBe(text);
    expect(next.findings?.phq9.sleep).toBeDefined();
  });

  it('applies the phrasing on top of the technique', () => {
    const s = atHub();
    const plain = step(s, {
      type: 'SAY',
      text: 'מה שלום השינה',
      classification: said({ choiceId: 'na_p_sleep', confidence: 0.9 }),
    });
    const leading = step(s, {
      type: 'SAY',
      text: 'את בטח לא ישנה, נכון?',
      classification: said({
        choiceId: 'na_p_sleep',
        confidence: 0.9,
        phrasing: { direct: false, leading: true, warmth: 0 },
      }),
    });
    expect(leading.vitals.alliance).toBeLessThan(plain.vitals.alliance);
    expect(leading.vitals.defenses).toBeGreaterThan(plain.vitals.defenses);
  });

  it('spends the turn but holds the scene when she does not follow', () => {
    const s = atHub();
    const next = step(s, { type: 'SAY', text: '???', classification: said() });

    expect(next.nodeId).toBe(s.nodeId);
    expect(next.turnsRemaining).toBe(s.turnsRemaining - 1);
    expect(next.vitals.defenses).toBeGreaterThan(s.vitals.defenses);
    expect(next.transcript.at(-1)?.text).toContain('לא בטוחה שהבנתי');
  });

  it('names no technique on a turn that matched nothing', () => {
    // It used to say 'openQuestion' here, which put the label שאלה פתוחה
    // directly above a patient saying she did not understand the question.
    // The transcript should not assert a technique in the one case whose
    // entire meaning is that nobody could name one.
    const s = atHub();
    const next = step(s, { type: 'SAY', text: 'היי', classification: said() });

    const mine = next.transcript.at(-2);
    expect(mine?.who).toBe('player');
    expect(mine?.who === 'player' && mine.technique).toBeNull();
  });

  it('still names the technique on a turn that did match', () => {
    const s = atHub();
    const choice = availableChoices(s, noa)[0];
    if (!choice) throw new Error('the hub offers nothing to match against');
    const next = step(s, {
      type: 'SAY',
      text: 'משהו שמתאים',
      classification: said({ choiceId: choice.id, confidence: 0.99 }),
    });

    const mine = next.transcript.find((e) => e.who === 'player' && e.text === 'משהו שמתאים');
    expect(mine?.who === 'player' && mine.technique).toBe(choice.technique);
  });

  it('treats a confident match on a move that is not on offer as no match', () => {
    const s = atHub();
    const next = step(s, {
      type: 'SAY',
      text: 'חשבת על איך?',
      // The ladder is closed: she has acknowledged nothing yet.
      classification: said({ choiceId: 'na_hub_means', confidence: 0.99 }),
    });
    expect(next.transcript.at(-1)?.text).toContain('לא בטוחה שהבנתי');
  });
});

describe('rephrasing the authored line', () => {
  it('finds the patient line and the player line that prompted it', () => {
    const s = step(atHub(), {
      type: 'SAY',
      text: 'ספרי לי על השינה שלך',
      classification: said({ choiceId: 'na_p_sleep', confidence: 0.9 }),
    });
    const exchange = lastExchange(s);
    expect(exchange?.playerLine).toBe('ספרי לי על השינה שלך');
    expect(s.transcript[exchange!.index]?.who).toBe('person');
  });

  it('leaves the opening beat alone: it answers nothing', () => {
    const opening = step(initGame(noa, 9), { type: 'START_SESSION' });
    expect(lastExchange(opening)).toBeNull();
  });

  it('replaces only the wording of the targeted patient line', () => {
    const s = step(atHub(), {
      type: 'SAY',
      text: 'ספרי לי על השינה שלך',
      classification: said({ choiceId: 'na_p_sleep', confidence: 0.9 }),
    });
    const { index } = lastExchange(s)!;
    const authored = s.transcript[index]!.text;
    const fitted = 'שאלת על שינה. אני מתעוררת בשלוש וחצי.';
    const after = step(s, { type: 'REPHRASE', index, text: fitted, lang: 'he' });

    // The Hebrew is the fitted line; the English is still the authored one,
    // because the server rewrote one language and said nothing about the
    // other. A player who switches reads the stiffer authored line there,
    // which is the same fallback a failed rephrase already gives them.
    expect(t(after.transcript[index]!.text, 'he')).toBe(fitted);
    expect(t(after.transcript[index]!.text, 'en')).toBe(t(authored, 'en'));
    expect(after.transcript.length).toBe(s.transcript.length);
    expect(after.vitals).toEqual(s.vitals);
    expect(after.findings).toEqual(s.findings);
  });

  it('refuses to rewrite anything that is not a patient line', () => {
    const s = step(atHub(), {
      type: 'SAY',
      text: 'ספרי לי על השינה שלך',
      classification: said({ choiceId: 'na_p_sleep', confidence: 0.9 }),
    });
    const therapistIndex = s.transcript.map((e) => e.who).lastIndexOf('player');
    expect(step(s, { type: 'REPHRASE', index: therapistIndex, text: 'משהו אחר', lang: 'he' })).toBe(s);
    expect(step(s, { type: 'REPHRASE', index: 999, text: 'משהו', lang: 'he' })).toBe(s);
    expect(step(s, { type: 'REPHRASE', index: 0, text: '   ', lang: 'he' })).toBe(s);
  });
});
