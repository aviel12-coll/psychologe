/**
 * Disclosure curve.
 *
 * Third of the balance tools. `balance` gives the floor and `bestline` the
 * ceiling; this one answers the question assessment mode turns on: at what
 * alliance does the patient actually tell you the truth?
 *
 * What to look for: the level the patient admits to should climb with the
 * alliance rather than jumping, and the hardest disclosures should arrive
 * last. If means come out at the same alliance as sleep, the mode has no
 * teeth.
 *
 * Run: npm run disclosure
 */
import {
  discloseBinary,
  discloseIdeation,
  discloseItem,
  opennessOf,
  SENSITIVITY,
} from '../src/engine/assessment/disclosure';

const TRUE_IDEATION = 4;
const TRUE_ITEM = 3;

console.log(`\ntrue ideation ${TRUE_IDEATION}, true item score ${TRUE_ITEM}\n`);
console.log('  alliance  openness   somatic  mood  self-worth   ideation   means');

for (let alliance = 25; alliance <= 100; alliance += 5) {
  const row = [
    String(alliance).padStart(10),
    opennessOf(alliance).toFixed(2).padStart(10),
    String(discloseItem(TRUE_ITEM, alliance, SENSITIVITY.somatic)).padStart(10),
    String(discloseItem(TRUE_ITEM, alliance, SENSITIVITY.mood)).padStart(6),
    String(discloseItem(TRUE_ITEM, alliance, SENSITIVITY.selfWorth)).padStart(12),
    String(discloseIdeation(TRUE_IDEATION, alliance)).padStart(11),
    (discloseBinary(true, alliance) ? 'yes' : 'no').padStart(8),
  ];
  console.log(row.join(''));
}
console.log('');
