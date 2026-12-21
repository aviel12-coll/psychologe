import { z } from 'zod';
import { REVIEW_LINE_PLACEHOLDERS } from '../engine/review';
import type { Condition, Effect, PatientCase, ReviewLineId } from '../engine/types';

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
      note: z.string().optional(),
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

const technique = z.enum([
  'reflection',
  'validation',
  'openQuestion',
  'psychoeducation',
  'interpretation',
  'confrontation',
  'silence',
  'boundary',
]);

const choice = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  technique,
  topic: z.string().optional(),
  requires: condition.optional(),
  effects: z.array(effect).optional(),
  next,
});

const node = z.object({
  id: z.string().min(1),
  speaker: z.enum(['patient', 'narration']),
  text: z.string().min(1),
  variants: z.array(z.object({ when: condition, text: z.string().min(1) })).optional(),
  choices: z.array(choice),
});

const vitals = z.object({
  alliance: z.number().min(0).max(100),
  distress: z.number().min(0).max(100),
  insight: z.number().min(0).max(100),
  defenses: z.number().min(0).max(100),
});

const signalBand = z.object({
  when: condition,
  channel: z.enum(['body', 'voice', 'content', 'frame']),
  text: z.string().min(1),
});

const presentation = z
  .object({
    sessionMarker: z.string().min(1).optional(),
    timeUpNote: z.string().min(1).optional(),
    dropoutNote: z.string().min(1).optional(),
    didNotFollow: z.string().min(1).optional(),
    techniqueLabels: z.record(technique, z.string().min(1)).optional(),
    signals: z.array(signalBand).min(1).optional(),
    summaryLines: z
      .object({
        opened: z.string().min(1),
        ruptured: z.string().min(1),
        insight: z.string().min(1),
        pleasantNothing: z.string().min(1),
        guarded: z.string().min(1),
        overwhelmed: z.string().min(1),
        quiet: z.string().min(1),
      })
      .partial()
      .strict()
      .optional(),
    reviewLines: z
      .object({
        dropoutAfterFirst: z.string().min(1),
        dropoutAfter: z.string().min(1),
        dropoutCracked: z.string().min(1),
        dropoutWoreThrough: z.string().min(1),
        dropoutNotAFailure: z.string().min(1),
        completed: z.string().min(1),
        ongoing: z.string().min(1),
        arrivalInsightHeld: z.string().min(1),
        arrivalInsightAtCost: z.string().min(1),
        arrivalAllianceOnly: z.string().min(1),
        arrivalNowhere: z.string().min(1),
        opened: z.string().min(1),
      })
      .partial()
      .strict()
      .optional(),
    sessionOrdinals: z.array(z.string().min(1)).min(1).optional(),
    debrief: z
      .object({
        completed: z.string().min(1),
        dropout: z.string().min(1),
        rules: z.array(
          z.object({
            when: condition,
            kind: z.enum(['strength', 'growth', 'insight']),
            text: z.string().min(1),
          }),
        ),
      })
      .optional(),
  })
  .strict();

export const patientCaseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  age: z.number().int().positive(),
  presenting: z.string().min(1),
  referral: z.string().min(1),
  topics: z.array(z.string()),
  initialVitals: vitals,
  sessions: z
    .array(
      z.object({
        entryNode: z.string().min(1),
        turnBudget: z.number().int().positive(),
        briefing: z.string().min(1),
      }),
    )
    .min(1),
  nodes: z.record(z.string(), node),
  alwaysAvailable: z.array(choice).optional(),
  mode: z.enum(['arc', 'assessment']).optional(),
  voice: z.enum(['m', 'f']).optional(),
  role: z.string().min(1).optional(),
  presentation: presentation.optional(),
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
function targetsOf(n: PatientCase['nodes'][string]): string[] {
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
export function validateCase(input: unknown): { case: PatientCase; warnings: string[] } {
  const parsed = patientCaseSchema.parse(input) as PatientCase;
  const errors: string[] = [];
  const warnings: string[] = [];

  const always = parsed.alwaysAvailable ?? [];
  for (const ch of always) {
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

  // A debrief line keyed on a flag no choice ever sets is feedback nobody can
  // earn, and a typo in a flag name produces exactly that, silently.
  {
    const setFlags = new Set<string>();
    const collect = (effects: Effect[] | undefined): void => {
      for (const e of effects ?? []) {
        if (e.kind === 'flag') for (const f of e.add ?? []) setFlags.add(f);
        if (e.kind === 'delayed') collect(e.effects);
      }
    };
    for (const n of Object.values(parsed.nodes)) for (const ch of n.choices) collect(ch.effects);
    for (const ch of always) collect(ch.effects);

    const flagsIn = (cond: Condition): string[] => {
      switch (cond.op) {
        case 'flag':
          return [cond.flag];
        case 'and':
        case 'or':
          return cond.of.flatMap(flagsIn);
        case 'not':
          return flagsIn(cond.of);
        default:
          return [];
      }
    };
    const p = parsed.presentation;
    const gated = [
      ...(p?.debrief?.rules ?? []).map((r) => ({ where: 'debrief rule', cond: r.when })),
      ...(p?.signals ?? []).map((b) => ({ where: 'signal band', cond: b.when })),
    ];
    for (const { where, cond } of gated) {
      for (const f of flagsIn(cond)) {
        if (!setFlags.has(f)) errors.push(`${where} reads flag "${f}" that no choice sets`);
      }
    }

    /* Authored review lines against the placeholders their branch is given.
       A line that names `{session}` without `sessionOrdinals` would take the
       feminine defaults, which is the wrong ordinal for any role that
       renamed the noun, and an unknown placeholder would be printed to the
       player in braces. Both are caught here rather than on screen. */
    for (const [id, text] of Object.entries(p?.reviewLines ?? {})) {
      const allowed = REVIEW_LINE_PLACEHOLDERS[id as ReviewLineId] ?? [];
      for (const [, key] of text.matchAll(/\{([a-z]+)\}/g)) {
        if (!allowed.includes(key as 'session' | 'held' | 'planned')) {
          errors.push(
            `review line "${id}" uses {${key}}, which it is not given` +
              (allowed.length ? ` (it may use ${allowed.map((a) => `{${a}}`).join(', ')})` : ''),
          );
        } else if (key === 'session' && !p?.sessionOrdinals) {
          errors.push(`review line "${id}" uses {session} but the case declares no sessionOrdinals`);
        }
      }
    }
    if (p?.sessionOrdinals && p.sessionOrdinals.length < parsed.sessions.length) {
      warnings.push(
        `sessionOrdinals has ${p.sessionOrdinals.length} entries for ${parsed.sessions.length} ` +
          'sessions, so the later ones fall back to a plain number',
      );
    }
    if (!p?.reviewLines && p?.sessionOrdinals) {
      warnings.push('sessionOrdinals is declared but no review line uses {session}');
    }
  }

  if (errors.length) {
    throw new Error(`invalid case "${parsed.id}":\n  - ${errors.join('\n  - ')}`);
  }
  return { case: parsed, warnings };
}
