import { z } from 'zod/v4';

/**
 * Who is talking to whom, for the two prompts.
 *
 * Both prompts were written when every case was a therapy case, so they
 * told the model that the player was a therapist and the other person a
 * patient. A fourteen-year-old in a literature class is neither, and a
 * rephraser that believes it is voicing a patient will drift toward a
 * patient's register. The client now says which role the case belongs to.
 *
 * Optional on the wire, and an unknown or absent role reads as the
 * therapist's. That keeps every request an older client sends meaning
 * exactly what it meant, and keeps a Worker deployed before this field
 * existed working too: zod strips keys it does not know, so it ignores the
 * field rather than rejecting the request.
 *
 * Mirrors the role ids in packages/engine/src/content/roles.ts. The server
 * cannot import the engine's content, and the list is four words long.
 */
export const RoleField = z.string().max(32).optional();

export type RoleWords = {
  /** The player, in English, for the classifier's instructions. */
  playerEn: string;
  /** The other person, in English. */
  otherEn: string;
  /** The player, in Hebrew. */
  player: string;
  /** The other person, in Hebrew, masculine and feminine. */
  other: { m: string; f: string };
};

const WORDS: Record<string, RoleWords> = {
  therapist: {
    playerEn: 'therapist',
    otherEn: 'patient',
    player: 'המטפל',
    other: { m: 'המטופל', f: 'המטופלת' },
  },
  teacher: {
    playerEn: 'teacher',
    otherEn: 'student',
    player: 'המורה',
    other: { m: 'התלמיד', f: 'התלמידה' },
  },
  coach: {
    playerEn: 'coach',
    otherEn: 'coachee',
    player: 'המאמן',
    other: { m: 'המתאמן', f: 'המתאמנת' },
  },
  facilitator: {
    playerEn: 'group facilitator',
    otherEn: 'group member',
    player: 'המנחה',
    other: { m: 'המשתתף', f: 'המשתתפת' },
  },
};

export function roleWords(role: string | undefined): RoleWords {
  return WORDS[role ?? 'therapist'] ?? WORDS.therapist!;
}
