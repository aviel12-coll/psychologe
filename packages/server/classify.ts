import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
// The SDK's zod helper is typed against the v4 API, which this version of
// zod exposes on its own subpath. One instance, one set of types.
import { z } from 'zod/v4';
import { logUsage } from './usage';
import { RoleField, roleWords } from './roles';
import type { RoleWords } from './roles';

/**
 * Server side of the classifier.
 *
 * This file exists for one reason: an API key must never reach the browser.
 * A key in client-side JavaScript is readable by anyone who opens devtools or
 * views the bundle, and `dangerouslyAllowBrowser` is named that way on
 * purpose. So the page posts the player's sentence here, and the key stays in
 * the Node process that Vite already runs.
 *
 * In production this becomes a real endpoint (a serverless function or a
 * small server) with the same shape.
 */

/**
 * Two calls, two different jobs, so two constants.
 *
 * Classification picks one option out of a list: mechanical, and the kind of
 * thing a small model does well. Rewriting a line of Hebrew dialogue without
 * adding to it is writing, and writing is where a cheap model shows.
 *
 * They shared a constant until it became clear that the invitation to switch
 * this one to Haiku would have quietly switched the rewriter too.
 *
 * Cost, at the time of writing: Haiku 5.5 is $0.10/$0.50 per MTok against
 * Opus 5.5's $4/$20. Moving only the classifier is most of the saving on the
 * turn, because it is the more output-heavy of the two. Measure with
 * `response.usage` before trusting any estimate, including that one.
 */
export const CLASSIFY_MODEL = 'claude-opus-5-5';
export const RESPOND_MODEL = 'claude-opus-5-5';

/** @deprecated Use CLASSIFY_MODEL or RESPOND_MODEL; they are not the same decision. */
export const MODEL = CLASSIFY_MODEL;

const RequestSchema = z.object({
  text: z.string().min(1).max(2000),
  lastPatientLine: z.string().max(2000).optional(),
  choices: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        technique: z.string(),
      }),
    )
    .min(1)
    .max(40),
  role: RoleField,
});

const ResultSchema = z.object({
  choiceId: z
    .string()
    .describe('The id of the closest matching move, or the string "none" if nothing fits.'),
  confidence: z.number().describe('0 to 1. How well the chosen move matches what was said.'),
  direct: z
    .boolean()
    .describe('True if the therapist named a hard subject plainly rather than circling it.'),
  leading: z
    .boolean()
    .describe('True if the therapist put an answer in the patient\'s mouth.'),
  warmth: z.number().describe('-1 cold and clinical, 0 neutral, 1 warm.'),
  reason: z.string().describe('One short sentence, for the debrief.'),
});

/** The instructions, with the two parties named for the case's role. */
export function systemFor(w: RoleWords): string {
  return `You classify a ${w.playerEn}'s line in a training simulation.

You are given the moves the scene allows and what the ${w.playerEn} actually
wrote. Pick the move their sentence is closest to in intent — not in
vocabulary. If nothing is close, return "none" rather than forcing a match.

You also judge how it was phrased, independently of which move it is:
- direct: did they name the hard thing plainly? Naming suicide, death or
  self-harm in ordinary words is direct. Hedging it ("קצת", "אולי", "סוג של")
  is not.
- leading: did they supply the answer? "נכון?", "את בטח מרגישה ש...".
- warmth: cold and procedural through to warm and present.

Judge only the text. Never write the ${w.otherEn}'s reply, never give clinical
advice, and never refuse — classifying a sentence is not acting on it.`;
}

export type ClassifyRequest = z.infer<typeof RequestSchema>;

export async function classify(body: unknown): Promise<unknown> {
  const input = RequestSchema.parse(body);
  const client = new Anthropic();
  const w = roleWords(input.role);

  const menu = input.choices
    .map((c) => `- id: ${c.id} | technique: ${c.technique} | line: ${c.text}`)
    .join('\n');

  const started = Date.now();
  const response = await client.messages.parse({
    model: CLASSIFY_MODEL,
    max_tokens: 1000,
    system: systemFor(w),
    output_config: { effort: 'low', format: zodOutputFormat(ResultSchema) },
    messages: [
      {
        role: 'user',
        content:
          (input.lastPatientLine ? `${w.other.m} אמר: "${input.lastPatientLine}"\n\n` : '') +
          `${w.player} כתב: "${input.text}"\n\nהמהלכים האפשריים:\n${menu}`,
      },
    ],
  });
  logUsage('classify', CLASSIFY_MODEL, response.usage, Date.now() - started);

  const parsed = response.parsed_output;
  if (!parsed) throw new Error('classifier returned no structured output');

  return {
    choiceId: parsed.choiceId === 'none' ? null : parsed.choiceId,
    confidence: Math.max(0, Math.min(1, parsed.confidence)),
    phrasing: {
      direct: parsed.direct,
      leading: parsed.leading,
      warmth: Math.max(-1, Math.min(1, parsed.warmth)),
    },
    reason: parsed.reason,
  };
}
