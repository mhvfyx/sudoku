import { has } from '../grid.js';

export function* combos(arr, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i <= arr.length - (k - acc.length); i++) {
    acc.push(arr[i]);
    yield* combos(arr, k, i + 1, acc);
    acc.pop();
  }
}

export const placedIn = (b, u, d) => u.cells.some(c => b.v[c] === d);
export const posOf = (b, u, d) => u.cells.filter(c => !b.v[c] && has(b.c[c], d));

/** Indices of units containing every cell of `cells`. */
export function commonUnits(V, cells) {
  return V.unitsOf[cells[0]].filter(ui => cells.every(c => V.unitsOf[c].includes(ui)));
}

/** Empty cells (not in `cells`) with candidate d that see every cell of `cells`. */
export function seenByAll(b, V, cells, d) {
  return V.peers[cells[0]].filter(c =>
    !cells.includes(c) && !b.v[c] && has(b.c[c], d) && cells.every(x => V.sees(c, x)));
}

export const elimList = (cells, d) => cells.map(cell => ({ cell, digit: d }));
export const plural = n => (n > 1 ? 's' : '');
