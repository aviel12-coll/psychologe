import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClassifier } from '../src/engine/input/claude';
import type { Choice } from '../src/index';

/**
 * What the client actually puts on the wire.
 *
 * This seam had no test, and it is the one place where the two languages
 * and the four roles both have to survive a JSON boundary. The server
 * validates `lang` and `role` and answers 400 without them, so a client
 * that forgets either turns every turn into a silent fall back to the
 * offline classifier: the game keeps working, a little worse, and nothing
 * says why. That is exactly the kind of failure a test has to catch,
 * because a human never will.
 */

const CHOICES: Choice[] = [
  {
    id: 'a',
    text: { he: 'ספר לי מה קרה', en: 'Tell me what happened' },
    technique: 'openQuestion',
    next: { kind: 'node', id: 'x' },
  },
  {
    id: 'b',
    // A bare string: content from before the bilingual pass. It still has
    // to go over the wire as a string, not as `undefined`.
    text: 'נשמע קשה',
    technique: 'reflection',
    next: { kind: 'node', id: 'y' },
  },
];

let body: Record<string, unknown>;

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      body = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choiceId: 'a',
          confidence: 0.9,
          phrasing: { direct: true, leading: false, warmth: 0 },
        }),
      };
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe('the request the classifier sends', () => {
  it('says which language the player is typing in', async () => {
    await new ApiClassifier().classify({ text: 'hello', choices: CHOICES, lang: 'en' });
    expect(body.lang).toBe('en');
  });

  it('says which room it is', async () => {
    await new ApiClassifier().classify({
      text: 'מה קרה',
      choices: CHOICES,
      lang: 'he',
      role: 'teacher',
    });
    expect(body.role).toBe('teacher');
  });

  it('calls it a therapist when nobody said otherwise', async () => {
    // Every caller written before the role layer meant this one, and the
    // server refuses a request with no role at all.
    await new ApiClassifier().classify({ text: 'מה קרה', choices: CHOICES, lang: 'he' });
    expect(body.role).toBe('therapist');
  });

  it('sends each move once, in the language being played', async () => {
    await new ApiClassifier().classify({ text: 'Tell me', choices: CHOICES, lang: 'en' });
    const sent = body.choices as { id: string; text: string }[];
    expect(sent.map((c) => c.text)).toEqual(['Tell me what happened', 'נשמע קשה']);
    // Not a pair. The server's schema wants a string and would reject an
    // object, and the model would have to read every move twice.
    for (const c of sent) expect(typeof c.text).toBe('string');
  });

  it('sends the Hebrew half when the player is playing in Hebrew', async () => {
    await new ApiClassifier().classify({ text: 'ספר לי', choices: CHOICES, lang: 'he' });
    const sent = body.choices as { text: string }[];
    expect(sent[0]!.text).toBe('ספר לי מה קרה');
  });

  it('never ships the authored branching to the model', async () => {
    await new ApiClassifier().classify({ text: 'x', choices: CHOICES, lang: 'he' });
    const sent = body.choices as Record<string, unknown>[];
    // The model is asked which move the player made, not where it leads.
    // `next` in the payload would let a prompt injection in the player's
    // own text see the shape of the scene.
    for (const c of sent) {
      expect(Object.keys(c).sort()).toEqual(['id', 'technique', 'text']);
    }
  });
});

describe('when the server will not answer', () => {
  it('falls back offline rather than ending the turn', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    const out = await new ApiClassifier().classify({
      text: 'ספר לי מה קרה',
      choices: CHOICES,
      lang: 'he',
    });
    // The offline classifier read Hebrew and found the Hebrew move.
    expect(out.choiceId).toBe('a');
  });

  it('falls back in English too, which is the half that was easy to miss', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    const out = await new ApiClassifier().classify({
      text: 'tell me what happened',
      choices: CHOICES,
      lang: 'en',
    });
    expect(out.choiceId).toBe('a');
  });

  it('refuses a choice id the scene does not offer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          choiceId: 'invented',
          confidence: 1,
          phrasing: { direct: false, leading: false, warmth: 0 },
        }),
      })),
    );
    const out = await new ApiClassifier().classify({ text: 'x', choices: CHOICES, lang: 'he' });
    expect(out.choiceId).toBeNull();
    expect(out.confidence).toBe(0);
  });
});
