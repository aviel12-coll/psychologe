import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
// The SDK's zod helper is typed against the v4 API, which this version of
// zod exposes on its own subpath. One instance, one set of types.
import { z } from 'zod/v4';
import { ROLES, t } from '@therapy-sim/engine';
import type { Lang, Role, RoleProfile } from '@therapy-sim/engine';
import { RESPOND_MODEL } from './classify';
import { ROLE_ENUM } from './roles';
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
 *
 * ## Two languages and four roles
 *
 * Both arrived at once, and both are the same mistake if they are handled
 * at the end: a prompt written in Hebrew with "answer in English" appended
 * produces English that reads as translated Hebrew, and a prompt that calls
 * the two speakers "therapist" and "patient" in a maths lesson produces a
 * patient in a maths lesson. So there are two prompts, each written in its
 * own language rather than glossed from the other, and both take the names
 * of the two speakers from `ROLES` instead of spelling them out.
 *
 * `lang` and `role` are both required. A request without them is refused
 * rather than defaulted, because the default is the bug: Hebrew and
 * therapist are what three of the four roles and one of the two languages
 * would silently get, and nobody would see it until a player did.
 */

const RequestSchema = z.object({
  /** The line the engine selected. This is the content; it may not change. */
  authored: z.string().min(1).max(2000),
  /** What the therapist actually wrote. */
  playerLine: z.string().min(1).max(2000),
  /** A little preceding transcript, oldest first. */
  history: z
    .array(z.object({ who: z.enum(['person', 'player', 'narration']), text: z.string() }))
    .max(10)
    .optional(),
  voice: z.enum(['m', 'f']).optional(),
  /** The language the player is reading, and the one the rewrite comes back in. */
  lang: z.enum(['he', 'en']),
  /** Which room this is: it names both speakers. */
  role: ROLE_ENUM,
});

/**
 * What to call the two speakers in the transcript.
 *
 * It used to be the literals `מטפל` and `מטופל`, which were wrong in two
 * directions at once by the time this was written: wrong language for half
 * the players, and wrong job for three of the four roles. `narration` keeps
 * its dash, which needs no translating.
 */
function speaker(who: 'player' | 'person' | 'narration', role: RoleProfile, lang: Lang): string {
  if (who === 'player') return t(role.you, lang);
  if (who === 'person') return t(role.them, lang);
  return '—';
}

/**
 * How the character is addressed, as a sentence rather than as morphology.
 *
 * The old code appended a `ת` to the Hebrew word for "patient" to make it
 * feminine. That worked for `מטופל` and breaks on `תלמיד`, whose feminine
 * is `תלמידה`, so with four roles the trick had to go. Telling the model
 * which gender to write in is both correct for all four and clearer to
 * read, and English needs the same line anyway because its pronouns are the
 * only thing that carries it.
 */
const VOICE_NOTE: Record<Lang, Record<'m' | 'f', string>> = {
  he: {
    m: 'הדמות מדברת ומדוברת בלשון זכר.',
    f: 'הדמות מדברת ומדוברת בלשון נקבה.',
  },
  en: {
    m: 'The character is a man: he, him, his.',
    f: 'The character is a woman: she, her, hers.',
  },
};

/** The schema the model fills in. Its description is a prompt too. */
function resultSchema(role: RoleProfile, lang: Lang) {
  const them = t(role.them, lang);
  return z.object({
    text: z
      .string()
      .describe(
        lang === 'he'
          ? `השורה המנוסחת מחדש, בעברית, בקול של ה${them}.`
          : `The rewritten line, in English, in the ${them}’s own voice.`,
      ),
  });
}

/**
 * The instruction, once per language.
 *
 * Neither of these is a translation of the other. The Hebrew is the prompt
 * this endpoint shipped with, with the two job titles pulled out of it; the
 * English was written from the same brief rather than from the Hebrew
 * sentences, which is why it is shorter in places and longer in others. A
 * glossed prompt produces glossed output, and the output here is a line of
 * dialogue that has to sound like a person in a room.
 */
function systemPrompt(role: RoleProfile, lang: Lang): string {
  const you = t(role.you, lang);
  const them = t(role.them, lang);

  if (lang === 'he') {
    return `אתה מנסח מחדש שורת דיאלוג של ${them} בסימולציית אימון.

נותנים לך שורה שנכתבה מראש, ואת מה שה${you} אמר בפועל. התפקיד שלך הוא לנסח
את אותה שורה בדיוק כך שתתחבר למילים של ה${you}.

חוקים מוחלטים:
- אסור להוסיף מידע חדש על ה${them}. לא תסמין, לא זיכרון, לא פרט ביוגרפי,
  לא שם, לא אבחנה.
- אסור לשנות את מידת החשיפה. אם השורה המקורית מודה במשהו חלקית, הניסוח
  החדש מודה בדיוק באותה מידה, לא יותר.
- אסור לענות על שאלה שהשורה המקורית לא עונה עליה. אם ה${you} שאל משהו אחר,
  ה${them} מתייחס לשאלה בקצרה ואז אומר את מה שהשורה אומרת.
- אסור להמציא תוכן רגיש: שיטות, תוכניות, אמצעים, המלצות.
- אותו אורך בערך, אותו מִשלב, גוף ראשון, עברית.

מה כן מותר: לפתוח בחצי משפט שמכיר במה שנאמר, לשנות סדר, להחליף מילים,
להתאים את הטון. זה הכל.

אם אי אפשר לחבר בלי להפר חוק, החזר את השורה המקורית כמעט כפי שהיא.
עדיפה שורה שנשמעת מעט מנותקת על פני שורה שממציאה.`;
  }

  return `You reword one line of ${them} dialogue in a training simulation.

You are given a line written in advance, and what the ${you} actually said.
Your job is to word that same line so that it connects to what they said.

Absolute rules:
- Add no new information about the ${them}. Not a symptom, not a memory,
  not a biographical detail, not a name, not a diagnosis.
- Do not change how much is being admitted. If the original line concedes
  something partly, the reworded line concedes exactly as much, no more.
- Do not answer a question the original line does not answer. If the ${you}
  asked about something else, the ${them} acknowledges the question briefly
  and then says what the line says.
- Invent no sensitive content: methods, plans, means, recommendations.
- About the same length, the same register, first person, English.

What you may do: open with half a sentence that registers what was said,
change the order, swap words, adjust the tone. That is all.

If it cannot be connected without breaking a rule, return the original line
very nearly as it stands. A line that sounds slightly disconnected is better
than a line that invents.`;
}

/** The user turn, in the language the answer has to come back in. */
function userPrompt(
  input: z.infer<typeof RequestSchema>,
  role: RoleProfile,
  lang: Lang,
): string {
  const you = t(role.you, lang);
  const them = t(role.them, lang);
  const history = (input.history ?? [])
    .map((e) => `${speaker(e.who, role, lang)}: ${e.text}`)
    .join('\n');
  const voiceNote = input.voice ? `${VOICE_NOTE[lang][input.voice]}\n\n` : '';

  if (lang === 'he') {
    return (
      (history ? `הקשר:\n${history}\n\n` : '') +
      voiceNote +
      `ה${you} אמר עכשיו: "${input.playerLine}"\n\n` +
      `השורה שנכתבה מראש ל${them}: "${input.authored}"\n\n` +
      'נסח אותה מחדש כך שתתחבר למה שנאמר, בלי להוסיף כלום.'
    );
  }

  return (
    (history ? `Context:\n${history}\n\n` : '') +
    voiceNote +
    `The ${you} has just said: "${input.playerLine}"\n\n` +
    `The line written in advance for the ${them}: "${input.authored}"\n\n` +
    'Reword it so that it connects to what was just said, adding nothing.'
  );
}

export async function respond(body: unknown): Promise<{ text: string }> {
  const input = RequestSchema.parse(body);
  const client = new Anthropic();
  const lang: Lang = input.lang;
  const role = ROLES[input.role as Role];

  const started = Date.now();
  const response = await client.messages.parse({
    model: RESPOND_MODEL,
    max_tokens: 1000,
    system: systemPrompt(role, lang),
    output_config: { effort: 'low', format: zodOutputFormat(resultSchema(role, lang)) },
    messages: [{ role: 'user', content: userPrompt(input, role, lang) }],
  });
  logUsage('respond', RESPOND_MODEL, response.usage, Date.now() - started);

  const parsed = response.parsed_output;
  if (!parsed?.text) return { text: input.authored };
  return { text: parsed.text };
}
