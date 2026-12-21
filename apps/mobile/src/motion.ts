import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Is "Reduce Motion" on?
 *
 * Read once and then subscribed to, because it is a Settings toggle the user
 * can flip while the app is open, and an app that only checks at launch is
 * the reason people stop trusting the switch.
 *
 * There is exactly one animation in this app and it is this hook's only
 * caller: the patient's line settling once its wording is final. With the
 * switch on, the line arrives at its final opacity instead, which is the
 * same information without the movement - not a disabled feature.
 */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (!cancelled) setReduce(on);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return reduce;
}
