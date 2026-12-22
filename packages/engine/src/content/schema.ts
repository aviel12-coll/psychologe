import { z } from 'zod';
import type { Condition, Effect, Case, TechniqueId } from '../engine/types';
import { roleOf } from '../engine/roles';
import { TECHNIQUES } from '../engine/techniques';

const localized = z.object({ he: z.string().min(1), en: z.string().min(1) });
const text = z.union([z.string().min(1), localized]);

/**
 * Content validation.
 *
 * Dialogue trees are hand-authored data, and the failure mode is always the
 * same: a typo in a `next` target that nobody notices until a player hits a
 * dead end three sessions in. The referential check at the bottom is the
 * part that actually earns its keep: run it in CI over every case.
 */

const vitalKey = z.enum(['alliance', 'distress', 'insight', 'defenses']);

const phq9Item = z.enum([
  'interest',
  'mood',
  'sleep',
  'energy',
  'appetite',
  'selfWorth',
  'concentration',
  'psychomotor',
  'deathThoughts',
]);

const statRef = z.union([
  z.object({ of: z.literal('vital'), key: vitalKey }),
  z.object({ of: z.literal('topicTrust'), topic: z.string() }),
  z.object({ of: z.literal('sessionIndex') }),
  z.object({ of: z.literal('turnsRemaining') }),
  z.object({ of: z.literal('finding'), item: phq9Item }),
  z.object({ of: z.literal('ideationFinding') }),
]);

const condition: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.object({ op: z.literal('always') }),
    z.object({ op: z.literal('never') }),
    z.object({ op: z.literal('gte'), stat: statRef, value: z.number() }),
    z.object({ op: z.literal('lte'), stat: statRef, value: z.number() }),
    z.object({ op: z.literal('flag'), flag: z.string() }),
    z.object({ op: z.literal('and'), of: z.array(condition) }),
    z.object({ op: z.literal('or'), of: z.array(condition) }),
    z.object({ op: z.literal('not'), of: condition }),
  ]),
);

const vitalsDelta = z
  .object({
    alliance: z.number().optional(),
    distress: z.number().optional(),
    insight: z.number().optional(),
    defenses: z.number().optional(),
  })
  .strict();

const effect: z.ZodType<Effect> = z.lazy(() =>
  z.union([
    z.object({ kind: z.literal('vitals'), delta: vitalsDelta }),
    z.object({
      kind: z.literal('flag'),
      add: z.array(z.string()).optional(),
      remove: z.array(z.string()).optional(),
    }),
    z.object({ kind: z.literal('topicTrust'), topic: z.string(), delta: z.number() }),
    z.object({
      kind: z.literal('delayed'),
      afterSessions: z.number().int().positive(),
      effects: z.array(effect),
      note: text.optional(),
    }),
    z.object({
      kind: z.literal('probe'),
      item: phq9Item,
      sensitivity: z.number().min(0).max(1).optional(),
    }),
    z.object({
      kind: z.literal('probeFunction'),
      domain: z.enum(['work', 'family', 'social', 'selfCare']),
    }),
    z.object({ kind: z.literal('probeIdeation') }),
    z.object({
      kind: z.literal('probeDetail'),
      detail: z.enum(['plan', 'means', 'priorAttempt']),
    }),
    z.object({ kind: z.literal('noteProtective'), id: z.string() }),
    z.object({ kind: z.literal('noticeSign'), id: z.string() }),
  ]),
);

const next = z.union([
  z.object({ kind: z.literal('node'), id: z.string() }),
  z.object({ kind: z.literal('endSession') }),
  z.object({
    kind: z.literal('branch'),
    key: vitalKey,
    threshold: z.number(),
    atLeast: z.string(),
    below: z.string(),
  }),
  z.object({
    kind: z.literal('weighted'),
    options: z.array(z.object({ id: z.string(), weight: z.number().positive() })).min(1),
  }),
]);

/*
 * Derived from `TECHNIQUES` rather than typed out again.
 *
 * This list was a second copy of the union in `types.ts`, and the first
 * thing that happened when a role added five moves was that the copy said
 * they did not exist. There is one list now, and the cast at the end is
 * what a zod enum needs to accept a runtime array.
 */
const TECHNIQUE_IDS = Object.keys(TECHNIQUES) as [TechniqueId, ...TechniqueId[]];
const technique = z.enum(TECHNIQUE_IDS);

/**
 * Authored prose: a bare string (Hebrew, the pre-bilingual form) or a pair.
 *
 * The union is permissive on purpose and the permissiveness is fenced: a
 * bare string parses here, and `fullyLocalized` in the test suite refuses
 * any shipped case that still has one. Tightening this to the pair alone
 * would also reject every fixture in the tests, which build cases by hand
 * and have nothing to say about language.
 */

const choice = z.object({
  id: z.string().min(1),
  text,
  technique,
  topic: z.string().optional(),
  requires: condition.optional(),
  effects: z.array(effect).optional(),
  next,
});

const node = z.object({
  id: z.string().min(1),
  speaker: z.enum(['person', 'narration']),
  text,
  variants: z.array(z.object({ when: condition, text })).optional(),
  choices: z.array(choice),
});

const vitals = z.object({
  alliance: z.number().min(0).max(100),
  distress: z.number().min(0).max(100),
  insight: z.number().min(0).max(100),
  defenses: z.number().min(0).max(100),
});

export const caseSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['therapist', 'teacher', 'coach', 'facilitator']).optional(),
  name: text,
  age: z.number().int().positive(),
  presenting: text,
  referral: text,
  topics: z.array(z.string()),
  initialVitals: vitals,
  sessions: z
    .array(
      z.object({
        entryNode: z.string().min(1),
        turnBudget: z.number().int().positive(),
        briefing: text,
      }),
    )
    .min(1),
  nodes: z.record(z.string(), node),
  alwaysAvailable: z.array(choice).optional(),
  mode: z.enum(['arc', 'assessment']).optional(),
  voice: z.enum(['m', 'f']).optional(),
  truth: z
    .object({
      phq9: z.record(phq9Item, z.number().int().min(0).max(3)),
      functioning: z.record(
        z.enum(['work', 'family', 'social', 'selfCare']),
        z.number().int().min(0).max(3),
      ),
      maintainedAtCost: z.boolean(),
      ideation: z.number().int().min(0).max(5),
      hasPlan: z.boolean(),
      hasMeans: z.boolean(),
      priorAttempt: z.boolean(),
      deterrents: z.number().int().min(1).max(5),
      protective: z.array(z.string()),
      warningSigns: z.array(z.string()),
    })
    .optional(),
});

/** Every node id a `next` can reach. */
function targetsOf(n: Case['nodes'][string]): string[] {
  const out: string[] = [];
  for (const ch of n.choices) {
    switch (ch.next.kind) {
      case 'node':
        out.push(ch.next.id);
        break;
      case 'branch':
        out.push(ch.next.atLeast, ch.next.below);
        break;
      case 'weighted':
        out.push(...ch.next.options.map((o) => o.id));
        break;
      case 'endSession':
        break;
    }
  }
  return out;
}

/**
 * Structural validation plus the checks zod cannot express:
 * dangling targets, duplicate choice ids, unreachable nodes.
 */
export function validateCase(input: unknown): { case: Case; warnings: string[] } {
  const parsed = caseSchema.parse(input) as Case;
  const errors: string[] = [];
  const warnings: string[] = [];

  const role = roleOf(parsed.role);
  const allowed = new Set<TechniqueId>(role.techniques);

  const always = parsed.alwaysAvailable ?? [];
  for (const ch of always) {
    if (!allowed.has(ch.technique)) {
      errors.push(
        `alwaysAvailable choice "${ch.id}" plays "${ch.technique}", which a ${role.id} does not have`,
      );
    }
    if (ch.next.kind === 'node' && !parsed.nodes[ch.next.id]) {
      errors.push(`alwaysAvailable choice "${ch.id}" points at missing node "${ch.next.id}"`);
    }
  }
  const alwaysIds = new Set(always.map((c) => c.id));

  for (const [id, n] of Object.entries(parsed.nodes)) {
    if (n.id !== id) errors.push(`node "${id}" has mismatched inner id "${n.id}"`);

    const seen = new Set<string>();
    for (const ch of n.choices) {
      if (seen.has(ch.id)) errors.push(`node "${id}" has duplicate choice id "${ch.id}"`);
      /*
       * A move its own job does not have.
       *
       * Nothing else in the engine would notice: `resolveTechnique` happily
       * resolves an interpretation inside a maths lesson, the reducer
       * applies it, and the transcript labels it. The only sign would be a
       * teacher offered "פרשנות" on a screen, which is the kind of thing
       * that gets read as a design decision rather than as a typo.
       */
      if (!allowed.has(ch.technique)) {
        errors.push(
          `node "${id}" choice "${ch.id}" plays "${ch.technique}", which a ${role.id} does not have`,
        );
      }
      if (alwaysIds.has(ch.id)) {
        errors.push(`node "${id}" reuses the alwaysAvailable choice id "${ch.id}"`);
      }
      seen.add(ch.id);
      if (ch.topic && !parsed.topics.includes(ch.topic)) {
        errors.push(`node "${id}" choice "${ch.id}" uses undeclared topic "${ch.topic}"`);
      }
    }

    for (const t of targetsOf(n)) {
      if (!parsed.nodes[t]) errors.push(`node "${id}" points at missing node "${t}"`);
    }

    if (n.choices.length === 0) warnings.push(`node "${id}" is a dead end (no choices)`);
  }

  const reachable = new Set([
    ...parsed.sessions.map((s) => s.entryNode),
    // An always-available move can be played from anywhere, so its target is
    // reachable by definition.
    ...always.flatMap((ch) => (ch.next.kind === 'node' ? [ch.next.id] : [])),
  ]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const id of [...reachable]) {
      const n = parsed.nodes[id];
      if (!n) continue;
      for (const t of targetsOf(n)) {
        if (!reachable.has(t)) {
          reachable.add(t);
          grew = true;
        }
      }
    }
  }
  for (const s of parsed.sessions) {
    if (!parsed.nodes[s.entryNode]) errors.push(`session entryNode "${s.entryNode}" does not exist`);
  }
  for (const id of Object.keys(parsed.nodes)) {
    if (!reachable.has(id)) warnings.push(`node "${id}" is unreachable`);
  }

  // An assessment case with no ground truth has nothing to grade against,
  // and its probe effects would silently do nothing.
  if (parsed.mode === 'assessment' && !parsed.truth) {
    errors.push('an assessment case must declare `truth`');
  }
  if (parsed.truth) {
    const everyChoice = [...Object.values(parsed.nodes).flatMap((n) => n.choices), ...always];
    {
      for (const ch of everyChoice) {
        for (const e of ch.effects ?? []) {
          if (e.kind === 'noteProtective' && !parsed.truth.protective.includes(e.id)) {
            errors.push(`choice "${ch.id}" credits a protective factor "${e.id}" that is not true`);
          }
          if (e.kind === 'noticeSign' && !parsed.truth.warningSigns.includes(e.id)) {
            errors.push(`choice "${ch.id}" credits a warning sign "${e.id}" that is not present`);
          }
        }
      }
    }
  }

  if (errors.length) {
    throw new Error(`invalid case "${parsed.id}":\n  - ${errors.join('\n  - ')}`);
  }
  return { case: parsed, warnings };
}
