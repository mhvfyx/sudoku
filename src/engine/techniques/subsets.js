// Naked / hidden pairs, triples, quads: one generic function per kind, parameterized by size n.
import { popcount, digitsOf, bit, cellName, unitName } from '../grid.js';
import { combos, placedIn, posOf, commonUnits } from './util.js';

const SIZE = { 2: 'paire', 3: 'triplet', 4: 'quadruplet' };

export const nakedSubset = n => (b, V) => {
  for (const [ui, u] of V.units.entries()) {
    const pool = u.cells.filter(c => !b.v[c] && popcount(b.c[c]) >= 2 && popcount(b.c[c]) <= n);
    for (const set of combos(pool, n)) {
      const m = set.reduce((a, c) => a | b.c[c], 0);
      if (popcount(m) !== n) continue;
      const units = commonUnits(V, set);
      const elim = [];
      for (const vi of units)
        for (const c of V.units[vi].cells)
          if (!b.v[c] && !set.includes(c))
            for (const d of digitsOf(b.c[c] & m))
              if (!elim.some(e => e.cell === c && e.digit === d)) elim.push({ cell: c, digit: d });
      if (!elim.length) continue;
      const ds = digitsOf(m);
      return {
        place: [], elim, units, cells: set,
        marks: set.flatMap(c => digitsOf(b.c[c]).map(d => ({ cell: c, digit: d, role: 'key' }))),
        title: `${cap(SIZE[n])} nu${n === 2 ? 'e' : ''} (${ds.join('')})`,
        text: `${set.map(cellName).join(', ')} ne contiennent que ${ds.join(', ')} : ces chiffres y sont forcément, on les retire des autres cases de ${units.map(i => unitName(V.units[i])).join(' et ')}.`,
      };
    }
  }
  return null;
};

export const hiddenSubset = n => (b, V) => {
  for (const [ui, u] of V.units.entries()) {
    const pool = [];
    for (let d = 1; d <= 9; d++) {
      if (placedIn(b, u, d)) continue;
      const k = posOf(b, u, d).length;
      if (k >= 2 && k <= n) pool.push(d);
    }
    for (const ds of combos(pool, n)) {
      const cells = [...new Set(ds.flatMap(d => posOf(b, u, d)))];
      if (cells.length !== n) continue;
      const m = ds.reduce((a, d) => a | bit(d), 0);
      const elim = cells.flatMap(c => digitsOf(b.c[c] & ~m).map(d => ({ cell: c, digit: d })));
      if (!elim.length) continue;
      return {
        place: [], elim, units: [ui], cells,
        marks: cells.flatMap(c => digitsOf(b.c[c] & m).map(d => ({ cell: c, digit: d, role: 'key' }))),
        title: `${cap(SIZE[n])} caché${n === 2 ? 'e' : ''} (${ds.join('')})`,
        text: `Dans ${unitName(u)}, ${ds.join(', ')} ne peuvent aller qu'en ${cells.map(cellName).join(', ')} : ces cases ne gardent que ces candidats.`,
      };
    }
  }
  return null;
};

const cap = s => s[0].toUpperCase() + s.slice(1);
