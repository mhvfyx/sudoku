// Grid = array of 81 values (0 = empty). Candidates = 9-bit masks, bit (d-1) = digit d.
import { CLASSIC } from './variant.js';

export const ALL = 0x1ff;
export const bit = d => 1 << (d - 1);
export const has = (m, d) => (m & bit(d)) !== 0;
export function popcount(m) { let n = 0; while (m) { m &= m - 1; n++; } return n; }
export function digitsOf(m) { const r = []; for (let d = 1; d <= 9; d++) if (m & bit(d)) r.push(d); return r; }
export const firstDigit = m => 32 - Math.clz32(m & -m);

export const cellName = c => `L${Math.floor(c / 9) + 1}C${(c % 9) + 1}`;
export function unitName(u) {
  return { row: 'ligne', col: 'colonne', box: 'bloc' }[u.type] + ' ' + (u.index + 1);
}

/** "0" or "." = empty. Returns null if not 81 valid characters. */
export function parse(str) {
  const s = String(str).replace(/\s+/g, '');
  if (s.length !== 81 || !/^[0-9.]+$/.test(s)) return null;
  return [...s].map(ch => (ch === '.' ? 0 : +ch));
}
export const serialize = values => values.map(v => v || '.').join('');

/** Same digit twice in a unit. Returns the list of cells involved. */
export function conflicts(values, V = CLASSIC) {
  const bad = new Set();
  for (const u of V.units) {
    const seen = {};
    for (const c of u.cells) {
      const d = values[c];
      if (!d) continue;
      if (seen[d] !== undefined) { bad.add(c); bad.add(seen[d]); } else seen[d] = c;
    }
  }
  return [...bad];
}

/** Logic board: values + candidates derived from the placed values. */
export function boardFrom(values, V = CLASSIC) {
  const v = values.slice();
  const c = new Array(81).fill(0);
  for (let i = 0; i < 81; i++) {
    if (v[i]) continue;
    let m = ALL;
    for (const p of V.peers[i]) if (v[p]) m &= ~bit(v[p]);
    c[i] = m;
  }
  return { v, c };
}

export const cloneBoard = b => ({ v: b.v.slice(), c: b.c.slice() });

export function place(b, cell, d, V = CLASSIC) {
  b.v[cell] = d;
  b.c[cell] = 0;
  for (const p of V.peers[cell]) b.c[p] &= ~bit(d);
}

export function applyStep(b, step, V = CLASSIC) {
  for (const { cell, digit } of step.elim) b.c[cell] &= ~bit(digit);
  for (const { cell, digit } of step.place) place(b, cell, digit, V);
}
