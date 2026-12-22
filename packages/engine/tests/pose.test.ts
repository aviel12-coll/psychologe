import { describe, expect, it } from 'vitest';
import { NEUTRAL_POSE, readPose, samePose } from '../src/engine/pose';
import type { Pose } from '../src/engine/pose';
import { readSignals } from '../src/engine/signals';
import { stateWith } from './helpers';
import type { Vitals } from '../src/engine/types';

const V = (v: Partial<Vitals> = {}): Vitals => ({
  alliance: 50,
  distress: 40,
  insight: 20,
  defenses: 40,
  ...v,
});

/** The fields of a pose that are saying something, against the resting one. */
function speaking(pose: Pose): (keyof Pose)[] {
  return (Object.keys(pose) as (keyof Pose)[]).filter((k) => pose[k] !== NEUTRAL_POSE[k]);
}

describe('readPose', () => {
  it('is a function of the vitals and nothing else', () => {
    expect(readPose(V({ alliance: 80 }))).toEqual(readPose(V({ alliance: 80 })));
  });

  it('returns no number, no colour and no file name', () => {
    for (const value of Object.values(readPose(V()))) {
      expect(['string', 'boolean']).toContain(typeof value);
    }
  });

  it('never hands out the vitals themselves, in any disguise', () => {
    // The fog of war: a renderer must not be able to read a vital off the
    // pose and draw it as a figure or a bar.
    const fields = Object.keys(readPose(V()));
    for (const vital of ['alliance', 'distress', 'insight', 'defenses']) {
      expect(fields).not.toContain(vital);
    }
    expect(fields).not.toContain('settle');
  });
});

describe('the body, from the alliance', () => {
  it('sits in the four postures the alliance sentence has', () => {
    expect(readPose(V({ alliance: 10 })).posture).toBe('withdrawn');
    expect(readPose(V({ alliance: 30 })).posture).toBe('guarded');
    expect(readPose(V({ alliance: 60 })).posture).toBe('settled');
    expect(readPose(V({ alliance: 85 })).posture).toBe('forward');
  });

  it('changes exactly where the sentence changes', () => {
    expect(readPose(V({ alliance: 20 })).posture).toBe('withdrawn');
    expect(readPose(V({ alliance: 21 })).posture).toBe('guarded');
    expect(readPose(V({ alliance: 45 })).posture).toBe('guarded');
    expect(readPose(V({ alliance: 46 })).posture).toBe('settled');
    expect(readPose(V({ alliance: 70 })).posture).toBe('settled');
    expect(readPose(V({ alliance: 71 })).posture).toBe('forward');
  });

  it('keeps the coat on only while the sentence says it is on', () => {
    expect(readPose(V({ alliance: 20 })).coat).toBe(true);
    expect(readPose(V({ alliance: 21 })).coat).toBe(false);
  });

  it('does not tell 12 from 40, because the caption does not either', () => {
    expect(readPose(V({ alliance: 25 })).gaze).toBe(readPose(V({ alliance: 40 })).gaze);
  });

  it('meets the eye only at the top band', () => {
    expect(readPose(V({ alliance: 70 })).gaze).toBe('flickers');
    expect(readPose(V({ alliance: 71 })).gaze).toBe('meets');
  });
});

describe('the breath and the hands, from the distress', () => {
  it('goes shallow only where the voice cracks', () => {
    expect(readPose(V({ distress: 74 })).breath).toBe('even');
    expect(readPose(V({ distress: 75 })).breath).toBe('shallow');
  });

  it('turns the ring in the band that is about turning the ring', () => {
    expect(readPose(V({ distress: 49 })).hands).toBe('rest');
    expect(readPose(V({ distress: 50 })).hands).toBe('ring');
    expect(readPose(V({ distress: 74 })).hands).toBe('ring');
    expect(readPose(V({ distress: 75 })).hands).toBe('rest');
  });

  it('goes slack at the flat end', () => {
    expect(readPose(V({ distress: 24 })).hands).toBe('slack');
    expect(readPose(V({ distress: 25 })).hands).toBe('rest');
  });
});

describe('the face', () => {
  it('lifts the brow only when it lands', () => {
    expect(readPose(V({ insight: 44 })).brow).toBe('flat');
    expect(readPose(V({ insight: 45 })).brow).toBe('knit');
    expect(readPose(V({ insight: 69 })).brow).toBe('knit');
    expect(readPose(V({ insight: 70 })).brow).toBe('lifted');
  });

  it('presses the mouth at two-word answers and opens it when things spill', () => {
    expect(readPose(V({ defenses: 70 })).mouth).toBe('clipped');
    expect(readPose(V({ defenses: 69 })).mouth).toBe('closed');
    expect(readPose(V({ defenses: 24 })).mouth).toBe('open');
    expect(readPose(V({ defenses: 25 })).mouth).toBe('closed');
  });

  it('invents no shape for the band that has no face in it', () => {
    // Answering a different question than the one asked is a sentence about
    // content. The mouth stays shut rather than pretending to show it.
    expect(readPose(V({ defenses: 50 })).mouth).toBe(NEUTRAL_POSE.mouth);
  });
});

describe('the figure says no more than the caption beside it', () => {
  /**
   * The load-bearing test. For every combination of band edges, if the
   * figure departs from resting then `readSignals` has a sentence out, and
   * no field moves on a vital whose own band did not.
   */
  const EDGES = [0, 10, 20, 21, 24, 25, 44, 45, 46, 49, 50, 69, 70, 71, 74, 75, 85, 100];

  it('never departs from resting in silence', () => {
    for (const alliance of EDGES) {
      for (const distress of EDGES) {
        for (const insight of EDGES) {
          for (const defenses of EDGES) {
            const vitals = { alliance, distress, insight, defenses };
            const pose = readPose(vitals);
            if (speaking(pose).length === 0) continue;
            const signals = readSignals(stateWith(vitals), 'm', 'he');
            expect(signals.length, JSON.stringify(vitals)).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('agrees with the caption about the coat', () => {
    for (const alliance of EDGES) {
      const vitals = V({ alliance });
      const saidSo = readSignals(stateWith(vitals), 'm', 'he').some((s) => s.text.includes('מעיל'));
      expect(readPose(vitals).coat).toBe(saidSo);
    }
  });

  it('agrees with the caption about the ring', () => {
    for (const distress of EDGES) {
      const vitals = V({ distress });
      const saidSo = readSignals(stateWith(vitals), 'm', 'he').some((s) => s.text.includes('טבעת'));
      expect(readPose(vitals).hands === 'ring').toBe(saidSo);
    }
  });

  it('agrees with the caption about the breath', () => {
    for (const distress of EDGES) {
      const vitals = V({ distress });
      const saidSo = readSignals(stateWith(vitals), 'm', 'he').some((s) => s.text.includes('נושם רדוד'));
      expect(readPose(vitals).breath === 'shallow').toBe(saidSo);
    }
  });
});

describe('samePose', () => {
  it('holds the figure still while the model moves inside a band', () => {
    expect(samePose(readPose(V({ alliance: 50 })), readPose(V({ alliance: 65 })))).toBe(true);
  });

  it('reports the change on a band edge', () => {
    expect(samePose(readPose(V({ alliance: 70 })), readPose(V({ alliance: 71 })))).toBe(false);
  });

  it('notices a change in any one field', () => {
    const base = readPose(V());
    for (const key of Object.keys(base) as (keyof Pose)[]) {
      const changed = { ...base, [key]: key === 'coat' ? !base.coat : 'nonsense' } as Pose;
      expect(samePose(base, changed)).toBe(false);
    }
  });
});
