import { popcount, firstDigit, cellName, unitName } from '../grid.js';
import { placedIn, posOf } from './util.js';

export function nakedSingle(b) {
  for (let i = 0; i < 81; i++) {
    if (b.v[i] || popcount(b.c[i]) !== 1) continue;
    const d = firstDigit(b.c[i]);
    return {
      place: [{ cell: i, digit: d }], elim: [], units: [], cells: [i],
      marks: [{ cell: i, digit: d, role: 'key' }],
      title: 'Single nu',
      text: `${cellName(i)} n'a plus qu'un seul candidat possible : ${d}.`,
    };
  }
  return null;
}

export function hiddenSingle(b, V) {
  // boxes first: that's how humans scan
  const order = V.units.map((u, ui) => ui).sort((a, z) => (V.units[a].type === 'box' ? 0 : 1) - (V.units[z].type === 'box' ? 0 : 1));
  for (const ui of order) {
    const u = V.units[ui];
    for (let d = 1; d <= 9; d++) {
      if (placedIn(b, u, d)) continue;
      const p = posOf(b, u, d);
      if (p.length !== 1) continue;
      return {
        place: [{ cell: p[0], digit: d }], elim: [], units: [ui], cells: [p[0]],
        marks: [{ cell: p[0], digit: d, role: 'key' }],
        title: `Single caché sur les ${d}`,
        text: `Dans ${unitName(u)}, le ${d} ne peut aller qu'en ${cellName(p[0])}.`,
      };
    }
  }
  return null;
}
