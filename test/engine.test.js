import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, serialize, conflicts, bit, ALL } from '../src/engine/grid.js';
import { solve, countSolutions, isUnique } from '../src/engine/solver.js';
import { generate } from '../src/engine/generator.js';
import { rate } from '../src/engine/rater.js';
import { hint } from '../src/engine/hint.js';
import { TECHNIQUES } from '../src/engine/techniques/index.js';

const CLASSIC_PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const CLASSIC_SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

test('parse / serialize', () => {
  const p = parse(CLASSIC_PUZZLE.replace(/0/g, '.'));
  assert.equal(serialize(p), CLASSIC_PUZZLE.replace(/0/g, '.'));
  assert.equal(parse('123'), null);
  assert.equal(parse('x'.repeat(81)), null);
});

test('solver finds the unique solution', () => {
  const p = parse(CLASSIC_PUZZLE);
  assert.equal(solve(p).join(''), CLASSIC_SOLUTION);
  assert.ok(isUnique(p));
});

test('solver detects multiple, zero solutions and conflicts', () => {
  assert.equal(countSolutions(new Array(81).fill(0)), 2);
  const p = parse(CLASSIC_PUZZLE); p[2] = 5; // two 5s in row 1
  assert.equal(conflicts(p).length, 2);
  assert.equal(countSolutions(p), 0);
});

// found by search: unique, but our techniques get stuck on it
const BEYOND = '..67......8..4..5....9...81.7.3..5..8.1...3.7..5..7.9.13...2....5..7..4......69..';

test('solver handles a grid beyond the logical solver', () => {
  assert.equal(countSolutions(parse(BEYOND)), 1);
});

// Generated grids: unique, symmetric, rated at the requested level, and every logical step is sound.
const corpus = [];
for (let level = 1; level <= 5; level++)
  for (let k = 0; k < 6; k++) corpus.push(generate({ level, seed: level * 100 + k }));

test('generator: unique, 180° symmetric, requested level', () => {
  corpus.forEach((g, i) => {
    const level = Math.floor(i / 6) + 1;
    assert.ok(g, `no puzzle for level ${level}`);
    assert.equal(g.level, level);
    assert.ok(isUnique(g.puzzle));
    assert.deepEqual(solve(g.puzzle), g.solution);
    for (let c = 0; c < 81; c++) assert.equal(!g.puzzle[c], !g.puzzle[80 - c], 'symmetry');
  });
});

test('generator is deterministic with a seed (daily challenge)', () => {
  assert.deepEqual(generate({ level: 3, seed: 20261219 }).puzzle, generate({ level: 3, seed: 20261219 }).puzzle);
});

test('soundness: no technique ever places a wrong digit or removes the true one', () => {
  const extra = [];
  for (let s = 0; s < 120; s++) extra.push(generate({ level: 4 + (s % 2), seed: 5000 + s }));
  const seen = new Set();
  for (const g of [...corpus, ...extra]) {
    rate(g.puzzle, {
      onStep: st => {
        seen.add(st.tech);
        for (const p of st.place) assert.equal(p.digit, g.solution[p.cell], `${st.tech}: ${st.text}`);
        for (const e of st.elim) assert.notEqual(e.digit, g.solution[e.cell], `${st.tech}: ${st.text}`);
      },
    });
  }
  // hidden quads and jellyfish are rare in generated grids: covered by techniques.test.js instead
  const missing = TECHNIQUES.map(t => t.id).filter(id => !seen.has(id) && !['hidden-quad', 'jellyfish', 'naked-quad'].includes(id));
  assert.deepEqual(missing, []);
});

test('rater: a grid the techniques cannot finish is "Hors échelle"', () => {
  const r = rate(parse(BEYOND));
  assert.equal(r.level, 6);
  assert.equal(r.solved, false);
});

test('hint: reports a wrong placed digit before anything else', () => {
  const g = corpus[12];
  const values = g.puzzle.slice();
  const cell = values.indexOf(0);
  values[cell] = (g.solution[cell] % 9) + 1;
  const h = hint({ values, solution: g.solution });
  assert.equal(h.kind, 'wrong-value');
  assert.deepEqual(h.cells, [cell]);
});

test('hint: reports notes that removed the true candidate', () => {
  const g = corpus[12];
  const notes = new Array(81).fill(0);
  const cell = g.puzzle.indexOf(0);
  notes[cell] = ALL & ~bit(g.solution[cell]);
  const h = hint({ values: g.puzzle, notes, solution: g.solution });
  assert.equal(h.kind, 'missing-candidate');
  assert.deepEqual(h.cells, [cell]);
});

test('hint: gives the next step from the current state', () => {
  const g = corpus[0];
  const h = hint({ values: g.puzzle, solution: g.solution });
  assert.equal(h.kind, 'step');
  assert.equal(h.step.level, 1);
  assert.ok(h.step.title && h.step.text && h.step.place.length === 1);
});
