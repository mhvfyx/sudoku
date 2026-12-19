// Simple coloring (one cluster) and multi-coloring (two clusters), single digit.
import { has, cellName } from '../grid.js';
import { posOf, elimList } from './util.js';

/** Clusters of cells linked by conjugate pairs (digit appears exactly twice in a unit), 2-colored. */
export function clusters(b, V, d) {
  const adj = new Map();
  for (const u of V.units) {
    const p = posOf(b, u, d);
    if (p.length !== 2) continue;
    for (const [x, y] of [p, [p[1], p[0]]]) {
      if (!adj.has(x)) adj.set(x, new Set());
      adj.get(x).add(y);
    }
  }
  const color = new Map(), out = [];
  for (const start of adj.keys()) {
    if (color.has(start)) continue;
    const cl = [[], []];
    const q = [start];
    color.set(start, 0);
    while (q.length) {
      const x = q.shift();
      cl[color.get(x)].push(x);
      for (const y of adj.get(x)) if (!color.has(y)) { color.set(y, 1 - color.get(x)); q.push(y); }
    }
    out.push(cl);
  }
  return out;
}

const seesAny = (V, c, list) => list.some(x => V.sees(c, x));
const candCells = (b, d) => b.c.map((m, i) => i).filter(i => !b.v[i] && has(b.c[i], d));
const marksOf = (cl, d, roles = ['a', 'b']) => cl.flatMap((cells, k) => cells.map(cell => ({ cell, digit: d, role: roles[k] })));

export function simpleColoring(b, V) {
  for (let d = 1; d <= 9; d++) {
    for (const cl of clusters(b, V, d)) {
      const all = [...cl[0], ...cl[1]];
      for (const k of [0, 1]) {
        const same = cl[k];
        if (!same.some((x, i) => same.slice(i + 1).some(y => V.sees(x, y)))) continue;
        return {
          place: [], elim: elimList(same, d), units: [], cells: all, marks: marksOf(cl, d),
          title: `Coloring simple sur les ${d}`,
          text: `Dans la chaîne de paires conjuguées des ${d}, deux cases de la même couleur se voient : cette couleur est fausse, on retire le ${d} de toutes ses cases.`,
        };
      }
      const t = candCells(b, d).filter(c => !all.includes(c) && seesAny(V, c, cl[0]) && seesAny(V, c, cl[1]));
      if (t.length) return {
        place: [], elim: elimList(t, d), units: [], cells: all, marks: marksOf(cl, d),
        title: `Coloring simple sur les ${d}`,
        text: `L'une des deux couleurs de la chaîne des ${d} est vraie. ${t.map(cellName).join(', ')} voi${t.length > 1 ? 'ent' : 't'} les deux couleurs : le ${d} y est impossible.`,
      };
    }
  }
  return null;
}

export function multiColoring(b, V) {
  for (let d = 1; d <= 9; d++) {
    const cls = clusters(b, V, d);
    for (let i = 0; i < cls.length; i++)
      for (let j = 0; j < cls.length; j++) {
        if (i === j) continue;
        const A = cls[i], B = cls[j];
        for (const a of [0, 1]) {
          const seesB = [0, 1].map(x => A[a].some(c => seesAny(V, c, B[x])));
          const both = [...A[0], ...A[1], ...B[0], ...B[1]];
          const marks = [...marksOf(A, d, ['a', 'b']), ...marksOf(B, d, ['c', 'd'])];
          // a sees both colors of B: one of them is true, so a is false
          if (seesB[0] && seesB[1]) return {
            place: [], elim: elimList(A[a], d), units: [], cells: both, marks,
            title: `Multi-coloring sur les ${d}`,
            text: `Une couleur de la première chaîne des ${d} voit les deux couleurs de la seconde : elle est fausse.`,
          };
          for (const x of [0, 1]) {
            if (!seesB[x]) continue;
            // a and B[x] can't both be true, so (not a) or (not B[x]) is true
            const t = candCells(b, d).filter(c => !both.includes(c) && seesAny(V, c, A[1 - a]) && seesAny(V, c, B[1 - x]));
            if (t.length) return {
              place: [], elim: elimList(t, d), units: [], cells: both, marks,
              title: `Multi-coloring sur les ${d}`,
              text: `Deux couleurs de chaînes différentes se voient, donc l'une de leurs couleurs opposées est vraie. ${t.map(cellName).join(', ')} voi${t.length > 1 ? 'ent' : 't'} ces deux couleurs opposées : le ${d} y est impossible.`,
            };
          }
        }
      }
  }
  return null;
}
