// Hints work on the player's CURRENT state: their values and their notes.
// If that state is wrong, say so instead of proposing a technique built on false premises.
import { CLASSIC } from './variant.js';
import { boardFrom, has, cellName } from './grid.js';
import { nextStep } from './rater.js';

/**
 * values: 81 current values (givens + player). notes: 81 masks of the player's candidates,
 * 0 = no notes in that cell (then all legal digits count). solution: 81 values.
 * Returns { kind: 'wrong-value' | 'missing-candidate' | 'step' | 'none', cells?, step?, text }.
 */
export function hint({ values, notes, solution, variant = CLASSIC }) {
  const wrong = values.map((v, i) => i).filter(i => values[i] && values[i] !== solution[i]);
  if (wrong.length) return {
    kind: 'wrong-value', cells: wrong,
    text: `${wrong.length > 1 ? 'Ces chiffres sont faux' : 'Ce chiffre est faux'} : ${wrong.map(cellName).join(', ')}.`,
  };
  const b = boardFrom(values, variant);
  if (notes) for (let i = 0; i < 81; i++) if (!b.v[i] && notes[i]) b.c[i] &= notes[i];
  const missing = b.v.map((v, i) => i).filter(i => !b.v[i] && !has(b.c[i], solution[i]));
  if (missing.length) return {
    kind: 'missing-candidate', cells: missing,
    text: `Tes notes ont éliminé le bon chiffre dans ${missing.map(cellName).join(', ')}.`,
  };
  const step = nextStep(b, variant);
  return step
    ? { kind: 'step', step, text: step.title }
    : { kind: 'none', text: 'Aucune technique connue ne s\'applique ici.' };
}
