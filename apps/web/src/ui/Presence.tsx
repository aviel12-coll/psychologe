import { caseInitial } from '@therapy-sim/engine';

/**
 * A mark for a patient who has no drawing.
 *
 * The web half of `apps/mobile/src/components/Presence.tsx`, and the same
 * reasoning applies without change.
 *
 * This used to be what the case list showed for everybody, and the argument
 * for it was that these people are fictional: inventing a face would be a
 * picture standing in for someone who does not exist, and a wrong claim
 * about what Yigal looks like is worse than no claim at all. Half of that
 * survived and half of it did not. What was right is that nothing here may
 * be, or be mistaken for, a photograph of a real person. What was wrong is
 * the step from there to a letter on a plate: a flat drawing with a visible
 * line and no modelling is not a likeness of anyone, and refusing to draw
 * the patient at all left a game about reading a person showing the player
 * a filing system.
 *
 * So the three authored patients are drawn, in `packages/design`, and this
 * is what a patient gets when there is no drawing of them. That is the one
 * case where the old argument still holds exactly: the app has been told
 * nothing about this person, so the honest mark is their initial and not a
 * face borrowed from somebody else.
 *
 * A rounded square rather than a circle, because the circle is the avatar
 * convention and the avatar convention is the promise of a likeness.
 *
 * `aria-hidden`: the name itself is the next thing a screen reader reaches,
 * so announcing its first letter would only stutter.
 */
export function Presence({ name }: { name: string }) {
  return (
    <span className="presence" aria-hidden="true">
      {caseInitial(name)}
    </span>
  );
}
