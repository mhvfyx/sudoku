// Pointing (box -> line) and box/line reduction (line -> box), generic over any pair of units.
import { has, cellName, unitName } from '../grid.js';
import { placedIn, posOf, commonUnits, elimList } from './util.js';

export const intersection = pointing => (b, V) => {
  for (const [ai, A] of V.units.entries()) {
    if ((A.type === 'box') !== pointing) continue;
    for (let d = 1; d <= 9; d++) {
      if (placedIn(b, A, d)) continue;
      const pos = posOf(b, A, d);
      if (pos.length < 2) continue;
      for (const bi of commonUnits(V, pos)) {
        if (bi === ai) continue;
        const B = V.units[bi];
        const targets = B.cells.filter(c => !pos.includes(c) && !b.v[c] && has(b.c[c], d));
        if (!targets.length) continue;
        return {
          place: [], elim: elimList(targets, d), units: [ai, bi], cells: pos,
          marks: pos.map(cell => ({ cell, digit: d, role: 'key' })),
          title: `${pointing ? 'Pointing' : 'Box/line reduction'} sur les ${d}`,
          text: `Dans ${unitName(A)}, le ${d} est forcément en ${pos.map(cellName).join(' ou ')}, qui sont aussi dans ${unitName(B)} : on retire le ${d} du reste de ${unitName(B)}.`,
        };
      }
    }
  }
  return null;
};
