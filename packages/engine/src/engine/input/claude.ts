import { apiUrl } from './config';
import { LocalClassifier } from './local';
import type { Classification, Classifier, ClassifierInput } from './types';

/**
 * Client half of the API classifier.
 *
 * It holds no key and knows no model — it posts to the app's own endpoint,
 * which does both on the server. If that endpoint is missing or the call
 * fails, it falls back to the offline classifier rather than ending the
 * player's turn with an error.
 */
export class ApiClassifier implements Classifier {
  readonly name = 'api';
  private readonly fallback = new LocalClassifier();

  constructor(private readonly path = '/api/classify') {}

  async classify(input: ClassifierInput): Promise<Classification> {
    try {
      const res = await fetch(apiUrl(this.path), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text: input.text,
          lastPatientLine: input.lastPatientLine,
          choices: input.choices.map((c) => ({
            id: c.id,
            text: c.text,
            technique: c.technique,
          })),
        }),
      });
      if (!res.ok) throw new Error(`classifier responded ${res.status}`);
      const data = (await res.json()) as Classification;

      // Trust nothing: a hallucinated id would silently play a move the scene
      // does not offer.
      if (data.choiceId !== null && !input.choices.some((c) => c.id === data.choiceId)) {
        return { ...data, choiceId: null, confidence: 0, reason: 'unknown choice id' };
      }
      return data;
    } catch {
      return this.fallback.classify(input);
    }
  }
}
