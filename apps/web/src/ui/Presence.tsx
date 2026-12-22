import { caseInitial } from '@therapy-sim/engine';

/**
 * A mark for a patient, and a deliberately plain one.
 *
 * The web half of `apps/mobile/src/components/Presence.tsx`, and the same
 * reasoning applies without change. The problem it solves: in the case list
 * a patient was one line of text, so three very different people read as
 * three rows of the same queue. A mark gives the row an anchor and tells
 * the three apart before any of the words are read.
 *
 * The problem it must not create: these people are fictional. There are no
 * photographs, and inventing a face, illustrated or generated or a stock
 * portrait, would be a picture of a real human being standing for someone
 * who does not exist. So the mark is the first letter of the name on a
 * quiet plate and nothing more. Anything more figurative starts making
 * claims about a person, and a wrong claim about what Yigal looks like is
 * worse than no claim at all.
 *
 * A rounded square rather than a circle, because the circle is the avatar
 * convention and the avatar convention is exactly the promise of a
 * likeness this refuses to make.
 *
 * `aria-hidden`: the name itself is the next thing a screen reader reaches,
 * so announcing its first letter would only stutter.
 */
export function Presence({ name }: { name: string }) {
  /*
   * `'he'` is not a language choice, it is a no-op: callers resolve the
   * name before handing it here, so this is already a plain string and
   * `caseInitial` only needs a language for the `Text` case it also
   * accepts. Taking a `lang` prop would make every call site pass one for
   * nothing.
   */
  return (
    <span className="presence" aria-hidden="true">
      {caseInitial(name, 'he')}
    </span>
  );
}
