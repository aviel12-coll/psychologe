import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
// The SDK's zod helper is typed against the v4 API, which this version of
// zod exposes on its own subpath. One instance, one set of types.
import { z } from 'zod/v4';
import { RESPOND_MODEL } from './classify';
import { logUsage } from './usage';

/**
 * Fitting the authored line to the question that was actually asked.
 *
 * Free text broke the thing buttons hid: the patient's reply is written in
 * advance, so it answers the authored question rather than the player's. Even
 * when the content happens to fit, it reads as a script running past you.
 *
 * So the engine still decides *what* the patient says (which beat, how much
 * she discloses, what it costs) and this only decides *how* that same beat is
 * worded, given what the therapist just said. It adds nothing. The hard
 * constraint is in the system prompt and it is the whole safety story here:
 * no new facts, no new disclosure, no clinical content the case did not
 * author.
 */

const RequestSchema = z.object({
  /** The line the engine selected. This is the content; it may not change. */
  authored: z.string().min(1).max(2000),
  /** What the therapist actually wrote. */
  playerLine: z.string().min(1).max(2000),
  /** A little preceding transcript, oldest first. */
  history: z
    .array(z.object({ who: z.enum(['patient', 'therapist', 'narration']), text: z.string() }))
    .max(10)
    .optional(),
  voice: z.enum(['m', 'f']).optional(),
});

const ResultSchema = z.object({
  text: z.string().describe('The rewritten line, in Hebrew, in the patient voice.'),
});

const SYSTEM = `אתה מנסח מחדש שורת דיאלוג של מטופל בסימולציית אימון.

נותנים לך שורה שנכתבה מראש, ואת מה שהמטפל אמר בפועל. התפקיד שלך הוא לנסח
את אותה שורה בדיוק כך שתתחבר למילים של המטפל.

חוקים מוחלטים:
- אסור להוסיף מידע חדש על המטופל. לא תסמין, לא זיכרון, לא פרט ביוגרפי,
  לא שם, לא אבחנה.
- אסור לשנות את מידת החשיפה. אם השורה המקורית מודה במשהו חלקית — הניסוח
  החדש מודה בדיוק באותה מידה, לא יותר.
- אסור לענות על שאלה שהשורה המקורית לא עונה עליה. אם המטפל שאל משהו אחר,
  המטופל מתייחס לשאלה בקצרה ואז אומר את מה שהשורה אומרת.
- אסור להמציא תוכן קליני: שיטות, תוכניות, אמצעים, המלצות.
- אותו אורך בערך, אותו מִשלב, גוף ראשון, עברית.

מה כן מותר: לפתוח בחצי משפט שמכיר במה שנאמר, לשנות סדר, להחליף מילים,
להתאים את הטון. זה הכל.

אם אי אפשר לחבר בלי להפר חוק — החזר את השורה המקורית כמעט כפי שהיא.
עדיפה שורה שנשמעת מעט מנותקת על פני שורה שממציאה.`;

export async function respond(body: unknown): Promise<{ text: string }> {
  const input = RequestSchema.parse(body);
  const client = new Anthropic();

  const history = (input.history ?? [])
    .map((e) => `${e.who === 'therapist' ? 'מטפל' : e.who === 'patient' ? 'מטופל' : '—'}: ${e.text}`)
    .join('\n');

  const started = Date.now();
  const response = await client.messages.parse({
    model: RESPOND_MODEL,
    max_tokens: 1000,
    system: SYSTEM,
    output_config: { effort: 'low', format: zodOutputFormat(ResultSchema) },
    messages: [
      {
        role: 'user',
        content:
          (history ? `הקשר:\n${history}\n\n` : '') +
          `המטפל אמר עכשיו: "${input.playerLine}"\n\n` +
          `השורה שנכתבה מראש למטופל${input.voice === 'f' ? 'ת' : ''}: "${input.authored}"\n\n` +
          'נסח אותה מחדש כך שתתחבר למה שהמטפל אמר, בלי להוסיף כלום.',
      },
    ],
  });
  logUsage('respond', RESPOND_MODEL, response.usage, Date.now() - started);

  const parsed = response.parsed_output;
  if (!parsed?.text) return { text: input.authored };
  return { text: parsed.text };
}
