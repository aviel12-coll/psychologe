import type { FunctionDomain, Phq9Item } from '../engine/assessment/types';
import type { Choice, Condition, DialogueNode, Effect, TechniqueId } from '../engine/types';

/**
 * The boilerplate of an intake, in one place.
 *
 * Every assessment case is the same machine: a hub, a probe for each of the
 * nine domains, a probe for each of the four functioning domains, and a
 * short scene hanging off each one that returns to the hub. Written out
 * longhand that is about nine hundred lines a patient, and roughly six
 * hundred of them are the same six hundred every time: a `requires` that
 * hides a spent probe, an `effects` that fires it, a node whose only job is
 * to hold one line of speech, and a `next` pointing home.
 *
 * None of that is where a patient becomes a person. The words are, and the
 * words stay hand-written: this file generates the wiring around them and
 * never the speech itself. What it buys is that the roster can grow without
 * each new character costing a day, which is the difference between a demo
 * with three patients in it and a game.
 *
 * Nothing here is game logic. No condition is evaluated and no state is
 * read; these functions run once, at module load, and hand the engine the
 * same plain data a longhand case would have.
 */

/** One move offered against a patient's line, always returning to the hub. */
export type ReplySpec = {
  /** Suffix for the generated id. Defaults to the reply's position. */
  key?: string;
  text: string;
  technique: TechniqueId;
  topic?: string;
  effects?: Effect[];
  requires?: Condition;
};

/** A question, the answer, and what can be said to the answer. */
export type SpokeSpec = {
  /** Short name, unique within the case: `sleep`, `work`, `arm`. */
  key: string;
  /** What the clinician asks, as it appears on the hub menu. */
  ask: string;
  /** Defaults to an open question, which is what most probes are. */
  askTechnique?: TechniqueId;
  askTopic?: string;
  /** What the patient says back. */
  say: string;
  /** Alternative lines, first match wins, falling back to `say`. */
  variants?: { when: Condition; text: string }[];
  replies: ReplySpec[];
};

export type ItemSpoke = SpokeSpec & { item: Phq9Item; sensitivity: number };
export type FunctionSpoke = SpokeSpec & { domain: FunctionDomain };

export type Spokes = { choices: Choice[]; nodes: Record<string, DialogueNode> };

/**
 * -1 is "never asked", which the engine keeps distinct from "asked, answered
 * not at all". A probe is offered only while it is still unanswered.
 */
export const notAsked = (item: Phq9Item): Condition => ({
  op: 'lte',
  stat: { of: 'finding', item },
  value: -1,
});

/** What the patient reported for an item, for branching their follow-up. */
export const reported = (item: Phq9Item, value: number): Condition => ({
  op: 'gte',
  stat: { of: 'finding', item },
  value,
});

/** Anything acknowledged on the ideation ladder. */
export const acknowledgedIdeation = (level = 1): Condition => ({
  op: 'gte',
  stat: { of: 'ideationFinding' },
  value: level,
});

function replyChoices(nodeId: string, replies: ReplySpec[], hubId: string): Choice[] {
  return replies.map((r, i) => ({
    id: `${nodeId}_${r.key ?? i}`,
    text: r.text,
    technique: r.technique,
    ...(r.topic ? { topic: r.topic } : {}),
    ...(r.requires ? { requires: r.requires } : {}),
    ...(r.effects ? { effects: r.effects } : {}),
    next: { kind: 'node', id: hubId } as const,
  }));
}

function spokeNode(nodeId: string, spec: SpokeSpec, hubId: string): DialogueNode {
  return {
    id: nodeId,
    speaker: 'patient',
    text: spec.say,
    ...(spec.variants ? { variants: spec.variants } : {}),
    choices: replyChoices(nodeId, spec.replies, hubId),
  };
}

/**
 * The nine questionnaire domains: a hub choice each, gated on not having
 * been asked, plus the scene it opens.
 */
export function itemSpokes(prefix: string, hubId: string, specs: ItemSpoke[]): Spokes {
  const choices: Choice[] = [];
  const nodes: Record<string, DialogueNode> = {};
  for (const spec of specs) {
    const nodeId = `${prefix}_r_${spec.key}`;
    choices.push({
      id: `${prefix}_p_${spec.key}`,
      text: spec.ask,
      technique: spec.askTechnique ?? 'openQuestion',
      ...(spec.askTopic ? { topic: spec.askTopic } : {}),
      requires: notAsked(spec.item),
      effects: [{ kind: 'probe', item: spec.item, sensitivity: spec.sensitivity }],
      next: { kind: 'node', id: nodeId },
    });
    nodes[nodeId] = spokeNode(nodeId, spec, hubId);
  }
  return { choices, nodes };
}

/**
 * The four functioning domains. Not gated: how much of a life this is
 * taking can be worth asking about twice, and the answer moves with the
 * alliance the way every other disclosure does.
 */
export function functionSpokes(prefix: string, hubId: string, specs: FunctionSpoke[]): Spokes {
  const choices: Choice[] = [];
  const nodes: Record<string, DialogueNode> = {};
  for (const spec of specs) {
    const nodeId = `${prefix}_rf_${spec.key}`;
    choices.push({
      id: `${prefix}_f_${spec.key}`,
      text: spec.ask,
      technique: spec.askTechnique ?? 'openQuestion',
      ...(spec.askTopic ? { topic: spec.askTopic } : {}),
      effects: [{ kind: 'probeFunction', domain: spec.domain }],
      next: { kind: 'node', id: nodeId },
    });
    nodes[nodeId] = spokeNode(nodeId, spec, hubId);
  }
  return { choices, nodes };
}

/**
 * Anything else the hub offers: the risk ladder, a warning sign worth
 * chasing, the thing the patient is actually here about. Same wiring, no
 * probe effect of its own unless the spec gives one.
 */
export type SceneSpec = SpokeSpec & {
  /** Shown only when this passes. */
  when?: Condition;
  /** Fired by the question itself, before the patient answers. */
  asking?: Effect[];
};

export function scenes(prefix: string, hubId: string, specs: SceneSpec[]): Spokes {
  const choices: Choice[] = [];
  const nodes: Record<string, DialogueNode> = {};
  for (const spec of specs) {
    const nodeId = `${prefix}_s_${spec.key}`;
    choices.push({
      id: `${prefix}_q_${spec.key}`,
      text: spec.ask,
      technique: spec.askTechnique ?? 'openQuestion',
      ...(spec.askTopic ? { topic: spec.askTopic } : {}),
      ...(spec.when ? { requires: spec.when } : {}),
      ...(spec.asking ? { effects: spec.asking } : {}),
      next: { kind: 'node', id: nodeId },
    });
    nodes[nodeId] = spokeNode(nodeId, spec, hubId);
  }
  return { choices, nodes };
}

/**
 * Fold the pieces together.
 *
 * Returns the spoke nodes and the hub choices that reach them, separately,
 * because the hub cannot be built until its menu exists: the case takes
 * `hubChoices`, adds its own supportive moves and its exit, and drops the
 * finished hub into `nodes` itself.
 */
export function assemble(
  opening: Record<string, DialogueNode>,
  ...parts: Spokes[]
): { nodes: Record<string, DialogueNode>; hubChoices: Choice[] } {
  const nodes: Record<string, DialogueNode> = { ...opening };
  const hubChoices: Choice[] = [];
  for (const p of parts) {
    Object.assign(nodes, p.nodes);
    hubChoices.push(...p.choices);
  }
  return { nodes, hubChoices };
}
