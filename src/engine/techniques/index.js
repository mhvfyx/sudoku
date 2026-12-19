// Ordered simplest -> hardest. The rater always retries from the top after each step.
import { nakedSingle, hiddenSingle } from './singles.js';
import { nakedSubset, hiddenSubset } from './subsets.js';
import { intersection } from './intersections.js';
import { fish } from './fish.js';
import { xyWing, xyzWing, wWing } from './wings.js';
import { uniqueRectangle } from './uniqueness.js';
import { simpleColoring, multiColoring } from './coloring.js';
import { chain } from './chains.js';

export const LEVELS = ['', 'Facile', 'Moyen', 'Difficile', 'Expert', 'Diabolique', 'Hors échelle'];
export const BEYOND = 6;

const t = (id, name, level, fn) => ({ id, name, level, fn });

export const TECHNIQUES = [
  t('naked-single', 'Single nu', 1, nakedSingle),
  t('hidden-single', 'Single caché', 1, hiddenSingle),
  t('pointing', 'Pointing', 2, intersection(true)),
  t('box-line', 'Box/line reduction', 2, intersection(false)),
  t('naked-pair', 'Paire nue', 2, nakedSubset(2)),
  t('hidden-pair', 'Paire cachée', 2, hiddenSubset(2)),
  t('naked-triple', 'Triplet nu', 2, nakedSubset(3)),
  t('hidden-triple', 'Triplet caché', 2, hiddenSubset(3)),
  t('naked-quad', 'Quadruplet nu', 3, nakedSubset(4)),
  t('hidden-quad', 'Quadruplet caché', 3, hiddenSubset(4)),
  t('x-wing', 'X-Wing', 3, fish(2)),
  t('xy-wing', 'XY-Wing', 3, xyWing),
  t('swordfish', 'Swordfish', 4, fish(3)),
  t('xyz-wing', 'XYZ-Wing', 4, xyzWing),
  t('w-wing', 'W-Wing', 4, wWing),
  t('unique-rectangle', 'Rectangle unique', 4, uniqueRectangle),
  t('jellyfish', 'Jellyfish', 4, fish(4)),
  t('simple-coloring', 'Coloring simple', 5, simpleColoring),
  t('multi-coloring', 'Multi-coloring', 5, multiColoring),
  t('x-chain', 'X-Chain', 5, chain('x')),
  t('xy-chain', 'XY-Chain', 5, chain('xy')),
  t('aic', 'AIC', 5, chain('aic')),
];

export const byId = Object.fromEntries(TECHNIQUES.map(x => [x.id, x]));
