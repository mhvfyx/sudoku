import { popcount, firstDigit, digitsOf, cellName, unitName } from '../grid.js';
import { seenByAll, elimList, posOf } from './util.js';

const bivalues = b => b.c.map((m, i) => i).filter(i => !b.v[i] && popcount(b.c[i]) === 2);
const ds = m => digitsOf(m).join('');

export function xyWing(b, V) {
  for (const p of bivalues(b)) {
    const cp = b.c[p];
    const wings = V.peers[p].filter(c => !b.v[c] && popcount(b.c[c]) === 2 && b.c[c] !== cp && popcount(b.c[c] & cp) === 1);
    for (let i = 0; i < wings.length; i++)
      for (let j = i + 1; j < wings.length; j++) {
        const a = wings[i], z = wings[j], ca = b.c[a], cz = b.c[z];
        if ((ca ^ cz) !== cp || popcount(ca & cz) !== 1) continue;
        const d = firstDigit(ca & cz);
        const t = seenByAll(b, V, [a, z], d).filter(c => c !== p);
        if (!t.length) continue;
        return {
          place: [], elim: elimList(t, d), units: [], cells: [p, a, z],
          marks: [p, a, z].flatMap(c => digitsOf(b.c[c]).map(x => ({ cell: c, digit: x, role: x === d ? 'target' : 'key' }))),
          title: `XY-Wing (pivot ${cellName(p)})`,
          text: `Pivot ${cellName(p)} {${ds(cp)}}, ailes ${cellName(a)} {${ds(ca)}} et ${cellName(z)} {${ds(cz)}}. Quel que soit le chiffre du pivot, une des ailes vaut ${d} : toute case qui voit les deux ailes perd le ${d}.`,
        };
      }
  }
  return null;
}

export function xyzWing(b, V) {
  for (let p = 0; p < 81; p++) {
    if (b.v[p] || popcount(b.c[p]) !== 3) continue;
    const cp = b.c[p];
    const wings = V.peers[p].filter(c => !b.v[c] && popcount(b.c[c]) === 2 && (b.c[c] & ~cp) === 0);
    for (let i = 0; i < wings.length; i++)
      for (let j = i + 1; j < wings.length; j++) {
        const a = wings[i], z = wings[j], ca = b.c[a], cz = b.c[z];
        if (ca === cz || (ca | cz) !== cp) continue;
        const d = firstDigit(ca & cz);
        const t = seenByAll(b, V, [p, a, z], d);
        if (!t.length) continue;
        return {
          place: [], elim: elimList(t, d), units: [], cells: [p, a, z],
          marks: [p, a, z].flatMap(c => digitsOf(b.c[c]).map(x => ({ cell: c, digit: x, role: x === d ? 'target' : 'key' }))),
          title: `XYZ-Wing (pivot ${cellName(p)})`,
          text: `Pivot ${cellName(p)} {${ds(cp)}}, ailes ${cellName(a)} {${ds(ca)}} et ${cellName(z)} {${ds(cz)}} : le ${d} est forcément dans l'une des trois. Toute case qui voit les trois perd le ${d}.`,
        };
      }
  }
  return null;
}

export function wWing(b, V) {
  const bv = bivalues(b);
  for (let i = 0; i < bv.length; i++)
    for (let j = i + 1; j < bv.length; j++) {
      const A = bv[i], B = bv[j];
      if (b.c[A] !== b.c[B] || V.sees(A, B)) continue;
      for (const x of digitsOf(b.c[A])) {
        const y = firstDigit(b.c[A] & ~(1 << (x - 1)));
        const t = seenByAll(b, V, [A, B], y);
        if (!t.length) continue;
        for (const [ui, u] of V.units.entries()) {
          const pos = posOf(b, u, x);
          if (pos.length !== 2 || pos.includes(A) || pos.includes(B)) continue;
          const [s1, s2] = pos;
          if (!((V.sees(s1, A) && V.sees(s2, B)) || (V.sees(s1, B) && V.sees(s2, A)))) continue;
          return {
            place: [], elim: elimList(t, y), units: [ui], cells: [A, B, s1, s2],
            marks: [
              ...[A, B].flatMap(c => [{ cell: c, digit: x, role: 'key' }, { cell: c, digit: y, role: 'target' }]),
              { cell: s1, digit: x, role: 'link' }, { cell: s2, digit: x, role: 'link' },
            ],
            title: `W-Wing (${x}${y})`,
            text: `${cellName(A)} et ${cellName(B)} valent toutes deux {${x}${y}}. Dans ${unitName(u)}, le ${x} est en ${cellName(s1)} ou ${cellName(s2)}, donc l'une des deux cases {${x}${y}} ne vaut pas ${x} et vaut ${y} : toute case qui voit les deux perd le ${y}.`,
          };
        }
      }
    }
  return null;
}
