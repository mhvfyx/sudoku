// Each technique on a hand-built candidate state where it is the textbook pattern.
// Board starts with every candidate everywhere; we only shape what the pattern needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSIC as V } from '../src/engine/variant.js';
import { ALL, bit } from '../src/engine/grid.js';
import { byId } from '../src/engine/techniques/index.js';

const rc = (r, c) => (r - 1) * 9 + (c - 1); // 1-based, like L/C notation
const row = r => [...Array(9)].map((_, c) => rc(r, c + 1));
const col = c => [...Array(9)].map((_, r) => rc(r + 1, c));
const box = k => V.units[18 + k - 1].cells;
const empty = () => ({ v: Array(81).fill(0), c: Array(81).fill(ALL) });
const set = (b, cell, ds) => { b.c[cell] = ds.reduce((m, d) => m | bit(d), 0); };
/** digit d stays only in `keep` within `cells` */
const only = (b, cells, d, keep) => cells.forEach(c => { if (!keep.includes(c)) b.c[c] &= ~bit(d); });
const run = (id, b) => byId[id].fn(b, V);
const elims = (s, cell, d) => s.elim.some(e => e.cell === cell && e.digit === d);

test('naked single', () => {
  const b = empty(); set(b, rc(4, 4), [5]);
  assert.deepEqual(run('naked-single', b).place, [{ cell: rc(4, 4), digit: 5 }]);
});

test('hidden single', () => {
  const b = empty(); only(b, row(1), 7, [rc(1, 3)]);
  assert.deepEqual(run('hidden-single', b).place, [{ cell: rc(1, 3), digit: 7 }]);
});

test('naked pair: row and box', () => {
  const b = empty(); set(b, rc(1, 1), [1, 2]); set(b, rc(1, 2), [1, 2]);
  const s = run('naked-pair', b);
  assert.ok(elims(s, rc(1, 5), 1) && elims(s, rc(2, 2), 2));
  assert.ok(!elims(s, rc(1, 1), 1));
});

test('hidden pair', () => {
  const b = empty(); [1, 2].forEach(d => only(b, row(1), d, [rc(1, 1), rc(1, 2)]));
  const s = run('hidden-pair', b);
  assert.ok(elims(s, rc(1, 1), 3) && elims(s, rc(1, 2), 9) && !elims(s, rc(1, 1), 1));
});

test('naked triple', () => {
  const b = empty(); set(b, rc(1, 1), [1, 2]); set(b, rc(1, 4), [2, 3]); set(b, rc(1, 7), [1, 3]);
  const s = run('naked-triple', b);
  assert.ok(elims(s, rc(1, 9), 1) && elims(s, rc(1, 9), 3));
});

test('hidden triple', () => {
  const b = empty(); [4, 5, 6].forEach(d => only(b, row(1), d, [rc(1, 1), rc(1, 4), rc(1, 7)]));
  const s = run('hidden-triple', b);
  assert.ok(elims(s, rc(1, 4), 9) && !elims(s, rc(1, 4), 5));
});

test('naked quad', () => {
  const b = empty();
  set(b, rc(1, 1), [1, 2]); set(b, rc(1, 3), [2, 3]); set(b, rc(1, 5), [3, 4]); set(b, rc(1, 7), [1, 4]);
  assert.ok(elims(run('naked-quad', b), rc(1, 9), 4));
});

test('hidden quad', () => {
  const b = empty(); [1, 2, 3, 4].forEach(d => only(b, row(1), d, [rc(1, 1), rc(1, 3), rc(1, 5), rc(1, 7)]));
  const s = run('hidden-quad', b);
  assert.ok(elims(s, rc(1, 1), 9) && !elims(s, rc(1, 1), 2));
});

test('pointing: box 1 -> row 1', () => {
  const b = empty(); only(b, box(1), 5, [rc(1, 1), rc(1, 2)]);
  const s = run('pointing', b);
  assert.ok(elims(s, rc(1, 5), 5) && !elims(s, rc(1, 1), 5));
});

test('box/line reduction: row 1 -> box 1', () => {
  const b = empty(); only(b, row(1), 5, [rc(1, 1), rc(1, 2)]);
  const s = run('box-line', b);
  assert.ok(elims(s, rc(2, 1), 5) && elims(s, rc(3, 3), 5));
});

test('X-Wing', () => {
  const b = empty(); for (const r of [1, 5]) only(b, row(r), 7, [rc(r, 2), rc(r, 7)]);
  const s = run('x-wing', b);
  assert.equal(s.title, 'X-Wing sur les 7');
  assert.ok(elims(s, rc(3, 2), 7) && elims(s, rc(9, 7), 7) && !elims(s, rc(5, 2), 7));
});

test('Swordfish', () => {
  const b = empty();
  only(b, row(1), 7, [rc(1, 1), rc(1, 4)]); only(b, row(4), 7, [rc(4, 4), rc(4, 7)]); only(b, row(7), 7, [rc(7, 1), rc(7, 7)]);
  const s = run('swordfish', b);
  assert.ok(elims(s, rc(2, 1), 7) && elims(s, rc(9, 4), 7) && !elims(s, rc(7, 1), 7));
});

test('Jellyfish', () => {
  const b = empty();
  only(b, row(1), 3, [rc(1, 1), rc(1, 3)]); only(b, row(3), 3, [rc(3, 3), rc(3, 5)]);
  only(b, row(5), 3, [rc(5, 5), rc(5, 7)]); only(b, row(7), 3, [rc(7, 7), rc(7, 1)]);
  const s = run('jellyfish', b);
  assert.ok(elims(s, rc(9, 1), 3) && elims(s, rc(2, 5), 3));
});

test('XY-Wing', () => {
  const b = empty(); set(b, rc(1, 1), [1, 2]); set(b, rc(1, 5), [1, 3]); set(b, rc(5, 1), [2, 3]);
  const s = run('xy-wing', b);
  assert.deepEqual(s.elim, [{ cell: rc(5, 5), digit: 3 }]);
});

test('XYZ-Wing', () => {
  const b = empty(); set(b, rc(1, 1), [1, 2, 3]); set(b, rc(1, 5), [1, 3]); set(b, rc(2, 2), [2, 3]);
  const s = run('xyz-wing', b);
  assert.deepEqual(s.elim.map(e => e.cell).sort((a, z) => a - z), [rc(1, 2), rc(1, 3)]);
  assert.ok(s.elim.every(e => e.digit === 3));
});

test('W-Wing', () => {
  const b = empty(); set(b, rc(1, 1), [1, 2]); set(b, rc(5, 5), [1, 2]);
  only(b, row(3), 1, [rc(3, 2), rc(3, 5)]);
  const s = run('w-wing', b);
  assert.ok(elims(s, rc(1, 5), 2) && elims(s, rc(5, 1), 2));
});

test('Unique Rectangle type 1', () => {
  const b = empty();
  for (const c of [rc(1, 1), rc(1, 4), rc(2, 1)]) set(b, c, [5, 9]);
  set(b, rc(2, 4), [3, 5, 9]);
  const s = run('unique-rectangle', b);
  assert.deepEqual(s.elim, [{ cell: rc(2, 4), digit: 5 }, { cell: rc(2, 4), digit: 9 }]);
});

// chain A=r1c1 - B=r1c5 (row 1), B - C=r7c5 (col 5), C - D=r9c6 (box 8), all on 4
function trapBoard() {
  const b = empty();
  only(b, row(1), 4, [rc(1, 1), rc(1, 5)]);
  only(b, col(5), 4, [rc(1, 5), rc(7, 5)]);
  only(b, box(8), 4, [rc(7, 5), rc(9, 6)]);
  return b;
}

test('simple coloring: color trap', () => {
  const s = run('simple-coloring', trapBoard());
  assert.ok(elims(s, rc(9, 1), 4));
});

test('simple coloring: color wrap', () => {
  const b = empty();
  only(b, row(1), 4, [rc(1, 1), rc(1, 5)]); only(b, col(5), 4, [rc(1, 5), rc(5, 5)]);
  only(b, row(5), 4, [rc(5, 5), rc(5, 2)]); only(b, col(2), 4, [rc(5, 2), rc(2, 2)]);
  const s = run('simple-coloring', b);
  // r1c1, r5c5, r2c2 share a color and r1c1/r2c2 share box 1: that color is false
  assert.deepEqual(s.elim.map(e => e.cell).sort((a, z) => a - z), [rc(1, 1), rc(2, 2), rc(5, 5)]);
});

test('multi-coloring', () => {
  // cluster 1: r1c2 = r1c8 (row 1); cluster 2: r2c9 = r7c9 (col 9). r1c8 sees r2c9 (box 3).
  // So r1c2 or r7c9 is true: r7c2 sees both -> loses 6.
  const b = empty();
  only(b, row(1), 6, [rc(1, 2), rc(1, 8)]);
  only(b, col(9), 6, [rc(2, 9), rc(7, 9)]);
  const s = run('multi-coloring', b);
  assert.ok(elims(s, rc(7, 2), 6));
});

test('X-Chain', () => {
  const s = run('x-chain', trapBoard());
  assert.equal(s.chain.length, 4);
  assert.ok(elims(s, rc(9, 1), 4));
});

test('XY-Chain', () => {
  const b = empty();
  set(b, rc(1, 1), [1, 2]); set(b, rc(1, 5), [2, 3]); set(b, rc(6, 5), [3, 4]); set(b, rc(6, 2), [4, 1]);
  const s = run('xy-chain', b);
  assert.ok(elims(s, rc(1, 2), 1) && elims(s, rc(6, 1), 1));
});

test('AIC (bivalue + conjugate links mixed)', () => {
  const b = empty();
  set(b, rc(1, 1), [1, 2]);
  only(b, col(5), 2, [rc(1, 5), rc(6, 5)]);
  set(b, rc(6, 5), [1, 2]);
  only(b, row(6), 1, [rc(6, 5), rc(6, 9)]);
  const s = run('aic', b);
  assert.ok(elims(s, rc(1, 9), 1));
});
