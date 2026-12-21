import { Text } from 'react-native';
import { intakeReveal, intakeRevealed } from '@therapy-sim/engine';
import type { GameState, PatientCase } from '@therapy-sim/engine';
import { Card } from './Card';
import { rtl, useTheme } from '../theme';

/**
 * What a blind run withheld, handed over once the run is over.
 *
 * The phone had the doorway and not this: a player who walked in without
 * being told what was wrong never found out, while the same run on the web
 * ended with the complaint on screen. That is not a smaller version of the
 * feature, it is the feature without its second half, and the half that
 * makes walking in blind worth doing.
 *
 * Both conditions are the engine's and both are needed. `state.blind` says
 * something was withheld, so a run started from the picker has nothing to
 * reveal and gets no heading over what it already said. `intakeRevealed`
 * says the run is over, which is true for a dropout as well as for an arc
 * that finished: someone who left after one hour is exactly who the player
 * most wants named.
 */
export function Reveal({ state, patientCase }: { state: GameState; patientCase: PatientCase }) {
  const t = useTheme();
  if (!state.blind || !intakeRevealed(state)) return null;

  const { presenting, topics } = intakeReveal(patientCase);
  return (
    <Card padding="lg">
      <Text style={[t.type.label, rtl, { color: t.muted }]}>מה שלא היה כתוב</Text>
      <Text style={[t.type.body, rtl, { color: t.fg }]}>{presenting}</Text>
      {topics.length > 0 && (
        <Text style={[t.type.footnote, rtl, { color: t.muted }]}>{topics.join(' · ')}</Text>
      )}
    </Card>
  );
}
