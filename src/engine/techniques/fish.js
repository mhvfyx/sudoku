// X-Wing (2), Swordfish (3), Jellyfish (4): one generic basic-fish search.
import { has, popcount, unitName } from '../grid.js';
import { combos, placedIn } from './util.js';

const NAMES = { 2: 'X-Wing', 3: 'Swordfish', 4: 'Jellyfish' };

export const fish = n => (b, V) => {
  for (let d = 1; d <= 9; d++) {
    for (const [base, cover] of [[V.rows, V.cols], [V.cols, V.rows]]) {
      const lines = [];
      for (const u of base) {
        if (placedIn(b, u, d)) continue;
        let m = 0;
        u.cells.forEach((c, k) => { if (!b.v[c] && has(b.c[c], d)) m |= 1 << k; });
        const k = popcount(m);
        if (k >= 2 && k <= n) lines.push({ u, m });
      }
      for (const set of combos(lines, n)) {
        const cm = set.reduce((a, l) => a | l.m, 0);
        if (popcount(cm) !== n) continue;
        const baseCells = set.flatMap(l => l.u.cells);
        const covers = [];
        const elim = [];
        for (let k = 0; k < 9; k++) {
          if (!(cm & (1 << k))) continue;
          covers.push(cover[k]);
          for (const c of cover[k].cells)
            if (!baseCells.includes(c) && !b.v[c] && has(b.c[c], d)) elim.push({ cell: c, digit: d });
        }
        if (!elim.length) continue;
        const keys = baseCells.filter(c => !b.v[c] && has(b.c[c], d));
        const unitIdx = u => V.units.indexOf(u);
        return {
          place: [], elim, units: [...set.map(l => unitIdx(l.u)), ...covers.map(unitIdx)], cells: keys,
          marks: keys.map(cell => ({ cell, digit: d, role: 'key' })),
          title: `${NAMES[n]} sur les ${d}`,
          text: `Le ${d} de ${set.map(l => unitName(l.u)).join(', ')} n'a que ${n} positions, toutes dans ${covers.map(unitName).join(', ')}. Ces ${n} lignes y prennent donc tous les ${d} : on les retire du reste de ces ${covers[0].type === 'col' ? 'colonnes' : 'lignes'}.`,
        };
      }
    }
  }
  return null;
};
