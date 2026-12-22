import { t } from '../../i18n/lang';
import { apiHeaders, apiUrl, reportQuotaRefusal, type QuotaRefusal } from './config';
import { LocalClassifier } from './local';
import type { Classification, Classifier, ClassifierInput } from './types';

/**
 * Client half of the API classifier.
 *
 * It holds no key and knows no model: it posts to the app's own endpoint,
 * which does both on the server. If that endpoint is missing or the call
 * fails, it falls back to the offline classifier rather than ending the
 * player's turn with an error.
 *
 * One failure is not like the others. A 429 means the server understood us
 * perfectly and declined: the day's quota is spent. The turn still resolves
 * offline (refusing to let someone play would be a worse answer than a
 * dumber classification), but the result carries `quota`, and
 * `onQuotaExceeded` fires, so the UI can say what happened instead of
 * leaving the player wondering why the patient went wooden.
 */
export class ApiClassifier implements Classifier {
  readonly name = 'api';
  private readonly fallback = new LocalClassifier();

  constructor(private readonly path = '/api/classify') {}

  async classify(input: ClassifierInput): Promise<Classification> {
    let refusal: QuotaRefusal | undefined;
    try {
      const res = await fetch(apiUrl(this.path), {
        method: 'POST',
        headers: apiHeaders(),
        /*
         * One language goes over the wire, not both.
         *
         * The authored line is a `{ he, en }` pair in the content, but the
         * model is being asked "which of these moves is the player making",
         * and handing it each move twice in two languages would be noise at
         * best. `lang` says which half to send, and the same `lang` tells
         * the server which language to answer in.
         */
        body: JSON.stringify({
          text: input.text,
          lastPatientLine: input.lastPatientLine,
          lang: input.lang,
          role: input.role ?? 'therapist',
          choices: input.choices.map((c) => ({
            id: c.id,
            text: t(c.text, input.lang),
            technique: c.technique,
          })),
        }),
      });

      if (res.status === 429) {
        // Read it before falling back: the body says how much and until when.
        refusal = await reportQuotaRefusal(res);
      } else {
        if (!res.ok) throw new Error(`classifier responded ${res.status}`);
        const data = (await res.json()) as Classification;

        // Trust nothing: a hallucinated id would silently play a move the
        // scene does not offer.
        if (data.choiceId !== null && !input.choices.some((c) => c.id === data.choiceId)) {
          return { ...data, choiceId: null, confidence: 0, reason: 'unknown choice id' };
        }
        return data;
      }
    } catch {
      // Network, parse, bad key: all the same from here. Play on.
    }

    const local = await this.fallback.classify(input);
    return refusal ? { ...local, quota: refusal } : local;
  }
}
