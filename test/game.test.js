import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, bit } from '../src/engine/grid.js';
import { newGame, setValue, toggleNote, erase, undo, redo, remaining, check } from '../src/game/game.js';

const puzzle = parse('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
const solution = parse('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
const fresh = () => newGame({ puzzle, solution, level: 1, levelName: 'Facile', hardest: 'Single caché' });

test('givens cannot be changed', () => {
  const g = fresh();
  assert.equal(setValue(g, 0, 1), false);
  assert.equal(erase(g, 0), false);
});

test('placing a digit cleans it from peer notes, undo restores everything', () => {
  const g = fresh();
  toggleNote(g, 3, 4, 'center');   // r1c4, peer of r1c3
  toggleNote(g, 72, 4, 'corner');  // r9c1, not a peer
  setValue(g, 2, 4);               // r1c3 = 4
  assert.equal(g.center[3] & bit(4), 0);
  assert.notEqual(g.corner[72] & bit(4), 0);
  undo(g);
  assert.equal(g.values[2], 0);
  assert.notEqual(g.center[3] & bit(4), 0);
  redo(g);
  assert.equal(g.values[2], 4);
  assert.equal(g.center[3] & bit(4), 0);
});

test('a new action clears the redo stack; same digit twice clears the cell', () => {
  const g = fresh();
  setValue(g, 2, 4); undo(g);
  toggleNote(g, 2, 1, 'corner');
  assert.equal(redo(g), false);
  undo(g);
  setValue(g, 2, 4); setValue(g, 2, 4);
  assert.equal(g.values[2], 0);
});

test('erase: value first, then notes', () => {
  const g = fresh();
  toggleNote(g, 2, 1, 'corner'); setValue(g, 2, 4);
  erase(g, 2);
  assert.equal(g.values[2], 0);
  assert.notEqual(g.corner[2], 0);
  erase(g, 2);
  assert.equal(g.corner[2], 0);
});

test('mistakes, remaining counts, win, and JSON round-trip', () => {
  const g = fresh();
  setValue(g, 2, 9);
  assert.equal(g.mistakes, 1);
  undo(g);
  const before = remaining(g)[4];
  setValue(g, 2, 4);
  assert.equal(remaining(g)[4], before - 1);
  for (let i = 0; i < 81; i++) if (!g.values[i]) setValue(g, i, solution[i]);
  assert.equal(g.done, true);
  assert.equal(setValue(g, 2, 1), false);
  const copy = JSON.parse(JSON.stringify(g));
  assert.deepEqual(copy, g);
});

test('check lists wrong digits only and counts as an aid', () => {
  const g = fresh();
  setValue(g, 2, 9); // wrong (solution 4)
  setValue(g, 3, 6); // right
  assert.deepEqual(check(g), [2]);
  assert.equal(g.aids.checks, 1);
  setValue(g, 2, 4);
  assert.deepEqual(check(g), []);
  assert.equal(g.aids.checks, 2);
});
