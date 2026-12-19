// Brute-force backtracking: candidate masks, naked-single propagation, fewest-candidates cell first.
import { CLASSIC } from './variant.js';
import { ALL, bit, popcount, digitsOf, conflicts } from './grid.js';

function init(values, V) {
  if (conflicts(values, V).length) return null;
  const v = new Array(81).fill(0), c = new Array(81).fill(ALL);
  for (let i = 0; i < 81; i++) if (values[i] && !v[i] && !assign(v, c, i, values[i], V)) return null;
  for (let i = 0; i < 81; i++) if (values[i] && v[i] !== values[i]) return null;
  return { v, c };
}

// Sets cell=d, removes d from peers, propagates forced cells. false = contradiction.
function assign(v, c, cell, d, V) {
  const stack = [[cell, d]];
  while (stack.length) {
    const [i, x] = stack.pop();
    if (!(c[i] & bit(x))) return false;
    v[i] = x; c[i] = bit(x);
    for (const p of V.peers[i]) {
      if (!(c[p] & bit(x))) continue;
      if (v[p]) return false;
      c[p] &= ~bit(x);
      if (!c[p]) return false;
      if (popcount(c[p]) === 1) stack.push([p, 31 - Math.clz32(c[p]) + 1]);
    }
  }
  return true;
}

function search(v, c, V, limit, out, order) {
  let best = -1, bestN = 10;
  for (let i = 0; i < 81; i++) {
    if (v[i]) continue;
    const n = popcount(c[i]);
    if (n < bestN) { best = i; bestN = n; if (n === 2) break; }
  }
  if (best < 0) { out.push(v.slice()); return out.length >= limit; }
  const ds = digitsOf(c[best]);
  if (order) order(ds);
  for (const d of ds) {
    const v2 = v.slice(), c2 = c.slice();
    if (assign(v2, c2, best, d, V) && search(v2, c2, V, limit, out, order)) return true;
  }
  return false;
}

/** Up to `limit` solutions. `order` (optional) shuffles digit order, used to build random full grids. */
export function solutions(values, { limit = 2, variant = CLASSIC, order } = {}) {
  const s = init(values, variant);
  if (!s) return [];
  const out = [];
  search(s.v, s.c, variant, limit, out, order);
  return out;
}

export const countSolutions = (values, limit = 2, variant = CLASSIC) =>
  solutions(values, { limit, variant }).length;

export function solve(values, variant = CLASSIC) {
  const s = solutions(values, { limit: 1, variant });
  return s[0] || null;
}

export const isUnique = (values, variant = CLASSIC) => countSolutions(values, 2, variant) === 1;
