// One AIC engine. X-Chain = single digit, XY-Chain = bivalue cells only, AIC = anything.
// A chain N0 = N1 - N2 = ... = Nk (= strong, - weak) proves "N0 or Nk is true",
// so any candidate weakly linked to both ends is false.
import { has, popcount, cellName } from '../grid.js';
import { posOf } from './util.js';

const node = (cell, d) => cell * 9 + d - 1;
const cellOf = n => Math.floor(n / 9);
const digOf = n => (n % 9) + 1;

function strongLinks(b, V, n, mode) {
  const cell = cellOf(n), d = digOf(n), out = [];
  if (mode !== 'x' && popcount(b.c[cell]) === 2)
    for (let e = 1; e <= 9; e++) if (e !== d && has(b.c[cell], e)) out.push(node(cell, e));
  if (mode !== 'xy')
    for (const ui of V.unitsOf[cell]) {
      const p = posOf(b, V.units[ui], d);
      if (p.length === 2) { const o = p[0] === cell ? p[1] : p[0]; if (!out.includes(node(o, d))) out.push(node(o, d)); }
    }
  return out;
}

// all weak links (used for eliminations); `mode` filters the ones the chain may walk
function weakLinks(b, V, n, mode) {
  const cell = cellOf(n), d = digOf(n), out = [];
  if (mode === 'aic')
    for (let e = 1; e <= 9; e++) if (e !== d && has(b.c[cell], e)) out.push(node(cell, e));
  for (const p of V.peers[cell])
    if (!b.v[p] && has(b.c[p], d) && (mode !== 'xy' || popcount(b.c[p]) === 2)) out.push(node(p, d));
  return out;
}

function findChain(b, V, mode) {
  const starts = [];
  for (let c = 0; c < 81; c++) {
    if (b.v[c] || (mode === 'xy' && popcount(b.c[c]) !== 2)) continue;
    for (let d = 1; d <= 9; d++) if (has(b.c[c], d)) starts.push(node(c, d));
  }
  let best = null;
  for (const s of starts) {
    const weakS = new Set(weakLinks(b, V, s, 'aic'));
    const prev = new Map(); // state = node*2 + (1 if reached by a strong link)
    let frontier = [];
    for (const n of strongLinks(b, V, s, mode)) { prev.set(n * 2 + 1, -1); frontier.push(n * 2 + 1); }
    for (let depth = 1; frontier.length && (!best || depth < best.depth); depth++) {
      const next = [];
      for (const st of frontier) {
        const n = st >> 1, strong = st & 1;
        if (strong && depth >= 3 && n !== s) {
          const elim = weakLinks(b, V, n, 'aic').filter(x => x !== s && weakS.has(x));
          if (elim.length && (!best || depth < best.depth)) {
            const path = [];
            for (let k = st; k !== -1; k = prev.get(k)) path.unshift(k >> 1);
            path.unshift(s);
            best = { depth, path, elim };
            break;
          }
        }
        const links = strong ? weakLinks(b, V, n, mode) : strongLinks(b, V, n, mode);
        for (const m of links) {
          if (mode === 'x' && digOf(m) !== digOf(s)) continue;
          const k = m * 2 + (strong ? 0 : 1);
          if (prev.has(k) || m === s) continue;
          prev.set(k, st);
          next.push(k);
        }
      }
      frontier = next;
    }
    if (best && best.depth === 3) break;
  }
  return best;
}

const NAMES = { x: 'X-Chain', xy: 'XY-Chain', aic: 'AIC' };

export const chain = mode => (b, V) => {
  const r = findChain(b, V, mode);
  if (!r) return null;
  const { path } = r;
  const nodes = path.map(n => ({ cell: cellOf(n), digit: digOf(n) }));
  const label = path.map((n, i) => `(${digOf(n)})${cellName(cellOf(n))}${i < path.length - 1 ? (i % 2 === 0 ? ' = ' : ' − ') : ''}`).join('');
  const elim = r.elim.map(n => ({ cell: cellOf(n), digit: digOf(n) }));
  const d0 = digOf(path[0]);
  return {
    place: [], elim, units: [], cells: [...new Set(nodes.map(x => x.cell))],
    marks: nodes.map((x, i) => ({ ...x, role: i % 2 === 0 ? 'a' : 'b' })),
    chain: nodes,
    title: mode === 'x' ? `X-Chain sur les ${d0}` : NAMES[mode],
    text: `${label}. Une des deux extrémités est forcément vraie : ${elim.map(e => `${e.digit} en ${cellName(e.cell)}`).join(', ')} ${elim.length > 1 ? 'sont éliminés' : 'est éliminé'}.`,
  };
};
