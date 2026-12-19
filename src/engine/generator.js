// Random full grid -> remove cells (180° symmetric pairs) while the solution stays unique
// and the rating does not exceed the target -> keep if the rating equals the target.
import { CLASSIC } from './variant.js';
import { solutions, isUnique } from './solver.js';
import { rate } from './rater.js';
import { mulberry32, shuffle } from './rng.js';

// Bump when the algorithm changes: the daily challenge depends on it.
export const GENERATOR_VERSION = 1;

export function fullGrid(rng, variant = CLASSIC) {
  return solutions(new Array(81).fill(0), { limit: 1, variant, order: ds => shuffle(ds, rng) })[0];
}

export function dig(solution, rng, { level, symmetric = true, variant = CLASSIC } = {}) {
  const p = solution.slice();
  const order = shuffle([...Array(symmetric ? 41 : 81).keys()], rng);
  for (const i of order) {
    const cells = symmetric && i !== 80 - i ? [i, 80 - i] : [i];
    const saved = cells.map(c => p[c]);
    cells.forEach(c => { p[c] = 0; });
    const ok = isUnique(p, variant) && (!level || rate(p, { variant, maxLevel: level }).level <= level);
    if (!ok) cells.forEach((c, k) => { p[c] = saved[k]; });
  }
  return p;
}

/**
 * generate({ level: 1..5, seed?, rng?, symmetric?, maxTries? })
 * -> { puzzle, solution, level, levelName, hardest } or null if maxTries exhausted.
 */
export function generate({ level, seed, rng = seed !== undefined ? mulberry32(seed) : Math.random, symmetric = true, maxTries = 500, variant = CLASSIC } = {}) {
  for (let t = 0; t < maxTries; t++) {
    const solution = fullGrid(rng, variant);
    const puzzle = dig(solution, rng, { level, symmetric, variant });
    const r = rate(puzzle, { variant });
    if (!level || r.level === level) return { puzzle, solution, tries: t + 1, ...r };
  }
  return null;
}
