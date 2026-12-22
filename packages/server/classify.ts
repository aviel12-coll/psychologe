import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
// The SDK's zod helper is typed against the v4 API, which this version of
// zod exposes on its own subpath. One instance, one set of types.
import { z } from 'zod/v4';
import { ROLES, t } from '@therapy-sim/engine';
import type { Lang, Role, RoleProfile } from '@therapy-sim/engine';
import { ROLE_ENUM } from './roles';
import { logUsage } from './usage';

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
  /** The other person's last line. Named for the one role there used to be. */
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
  /**
   * The language the player typed in, and the one `reason` comes back in.
   *
   * Required, not defaulted. The classifier reads hedging and leading, and
   * both are vocabulary: a prompt looking for "קצת" in an English sentence
   * finds nothing and reports a line as unhedged that was hedged twice.
   * Getting that wrong costs the player alliance points, so a missing
   * `lang` is a refusal rather than a guess.
   */
  lang: z.enum(['he', 'en']),
  /** Which room this is, so the prompt names the two speakers correctly. */
  role: ROLE_ENUM,
});

/**
 * What the model fills in, and what each field means.
 *
 * A function of the role because a field description is prompt text too,
 * and two of these named a therapist and a patient outright. The
 * descriptions stay in English (the schema is the model's working surface,
 * not the player's) while `reason`, the one field a player reads, is told
 * which language to come back in.
 */
function resultSchema(role: RoleProfile, lang: Lang) {
  const you = t(role.you, 'en');
  const them = t(role.them, 'en');
  return z.object({
    choiceId: z
      .string()
      .describe('The id of the closest matching move, or the string "none" if nothing fits.'),
    confidence: z.number().describe('0 to 1. How well the chosen move matches what was said.'),
    direct: z
      .boolean()
      .describe(`True if the ${you} named a hard subject plainly rather than circling it.`),
    leading: z.boolean().describe(`True if the ${you} put an answer in the ${them}'s mouth.`),
    warmth: z.number().describe('-1 cold and clinical, 0 neutral, 1 warm.'),
    reason: z.string().describe(`One short sentence, in ${LANG_NAME[lang]}, for the debrief.`),
  });
}

/**
 * What hedging and leading look like, in each language.
 *
 * This is the whole reason `lang` is on the request. "Naming the hard thing
 * plainly" is a judgement about words, and the words differ: `קצת` and
 * "kind of" do the same work in a sentence, and a model told to look for
 * one will not notice the other. The examples are the prompt's teeth.
 */
const PHRASING_EXAMPLES: Record<Lang, { hedges: string; leading: string }> = {
  he: {
    hedges: '"קצת", "אולי", "סוג של"',
    leading: '"נכון?", "את בטח מרגישה ש..."',
  },
  en: {
    hedges: '"kind of", "maybe", "a bit", "sort of"',
    leading: '"right?", "you must be feeling...", "don\'t you think?"',
  },
};

/** What each language calls itself, for the one instruction that names it. */
const LANG_NAME: Record<Lang, string> = { he: 'Hebrew', en: 'English' };

/**
 * The classifier's instruction, in English, for both languages. Deliberately.
 *
 * `respond.ts` has two prompts because what it returns is a line of
 * dialogue, and a line of English dialogue written from a Hebrew prompt
 * reads as translated. This returns a judgement: five fields, four of them
 * booleans and numbers. The only player-facing prose is `reason`, one
 * sentence in the debrief, and the instruction below names the language
 * that has to come back in.
 *
 * So the frame stays in one language and the parts that are actually about
 * the player's language (the hedging vocabulary, the leading phrases, what
 * the two speakers are called, the output language) are parameters. The
 * alternative, a Hebrew translation of these instructions, would have
 * changed how every Hebrew line has been classified since this shipped, to
 * no one's benefit: the Hebrew path has always been an English prompt
 * reading Hebrew text, and it was tuned that way.
 */
function systemPrompt(role: RoleProfile, lang: Lang): string {
  const you = t(role.you, 'en');
  const them = t(role.them, 'en');
  const examples = PHRASING_EXAMPLES[lang];

  return `You classify one line a ${you} wrote in a training simulation.
The ${you} and the ${them} are speaking ${LANG_NAME[lang]}.

You are given the moves the scene allows and what the ${you} actually
wrote. Pick the move their sentence is closest to in intent, not in
vocabulary. If nothing is close, return "none" rather than forcing a match.

You also judge how it was phrased, independently of which move it is:
- direct: did they name the hard thing plainly? Naming suicide, death or
  self-harm in ordinary words is direct. Hedging it (${examples.hedges})
  is not.
- leading: did they supply the answer? ${examples.leading}.
- warmth: cold and procedural through to warm and present.

Judge only the text. Never write the ${them}'s reply, never give clinical
advice, and never refuse: classifying a sentence is not acting on it.

Write the reason field in ${LANG_NAME[lang]}: it is shown to the player.`;
}

/**
 * The turn itself, in the language the player is typing in.
 *
 * Two labels, no verbs that have to agree with anybody: the Hebrew used to
 * say "המטופלת אמרה", which is feminine, and there are now cases where the
 * person in the room is not. A noun phrase sidesteps the agreement
 * entirely, and the model does not need the gender to classify a sentence
 * the player wrote.
 */
function userPrompt(
  input: z.infer<typeof RequestSchema>,
  role: RoleProfile,
  lang: Lang,
  menu: string,
): string {
  const you = t(role.you, lang);
  const them = t(role.them, lang);

  if (lang === 'he') {
    return (
      (input.lastPatientLine ? `השורה האחרונה של ה${them}: "${input.lastPatientLine}"\n\n` : '') +
      `ה${you} כתב: "${input.text}"\n\nהמהלכים האפשריים:\n${menu}`
    );
  }

  return (
    (input.lastPatientLine ? `The ${them}’s last line: "${input.lastPatientLine}"\n\n` : '') +
    `The ${you} wrote: "${input.text}"\n\nThe moves available:\n${menu}`
  );
}

export type ClassifyRequest = z.infer<typeof RequestSchema>;

export async function classify(body: unknown): Promise<unknown> {
  const input = RequestSchema.parse(body);
  const client = new Anthropic();

  const lang: Lang = input.lang;
  const role = ROLES[input.role as Role];

  const menu = input.choices
    .map((c) => `- id: ${c.id} | technique: ${c.technique} | line: ${c.text}`)
    .join('\n');

  const started = Date.now();
  const response = await client.messages.parse({
    model: CLASSIFY_MODEL,
    max_tokens: 1000,
    system: systemPrompt(role, lang),
    output_config: { effort: 'low', format: zodOutputFormat(resultSchema(role, lang)) },
    messages: [{ role: 'user', content: userPrompt(input, role, lang, menu) }],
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
