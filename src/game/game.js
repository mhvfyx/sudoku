// Game state, no DOM. Plain JSON so it can be saved as-is, undo history included.
// Every user action = one patch (list of {key, cell, before, after}); undo replays `before`.
import { bit, has } from '../engine/grid.js';
import { CLASSIC } from '../engine/variant.js';

export function newGame({ puzzle, solution, level, levelName, hardest, source = 'random' }) {
  return {
    v: 1, id: Date.now().toString(36), source, level, levelName, hardest,
    puzzle: puzzle.slice(), solution: solution.slice(),
    values: puzzle.slice(),
    corner: new Array(81).fill(0), center: new Array(81).fill(0), colors: new Array(81).fill(0),
    history: [], future: [],
    mistakes: 0, aids: { hints: 0, autoNotes: 0, reveals: 0, checks: 0 },
    elapsed: 0, done: false,
  };
}

export const isGiven = (g, cell) => g.puzzle[cell] !== 0;
export const isSolved = g => g.values.every((v, i) => v === g.solution[i]);
const ch = (g, key, cell, after) => ({ key, cell, before: g[key][cell], after });

function commit(g, changes) {
  const real = changes.filter(c => c.before !== c.after);
  if (!real.length || g.done) return false;
  for (const c of real) g[c.key][c.cell] = c.after;
  g.history.push(real);
  g.future = [];
  g.done = isSolved(g);
  return true;
}

/** Places d (or clears it if the cell already holds d). Removes d from the notes of every peer. */
export function setValue(g, cell, d, { autoClean = true, V = CLASSIC } = {}) {
  if (isGiven(g, cell) || g.done) return false;
  const after = g.values[cell] === d ? 0 : d;
  const changes = [ch(g, 'values', cell, after)];
  if (after && autoClean)
    for (const p of V.peers[cell])
      for (const k of ['corner', 'center'])
        if (has(g[k][p], d)) changes.push(ch(g, k, p, g[k][p] & ~bit(d)));
  const ok = commit(g, changes);
  if (ok && after && after !== g.solution[cell]) g.mistakes++;
  return ok;
}

/** kind = 'corner' | 'center'. Notes live under the value, so they come back if the value is erased. */
export function toggleNote(g, cell, d, kind) {
  if (isGiven(g, cell) || g.values[cell]) return false;
  return commit(g, [ch(g, kind, cell, g[kind][cell] ^ bit(d))]);
}

/** First press clears the value, second press clears the notes. */
export function erase(g, cell) {
  if (isGiven(g, cell)) return false;
  if (g.values[cell]) return commit(g, [ch(g, 'values', cell, 0)]);
  return commit(g, [ch(g, 'corner', cell, 0), ch(g, 'center', cell, 0)]);
}

export function setColor(g, cell, color) {
  return commit(g, [ch(g, 'colors', cell, g.colors[cell] === color ? 0 : color)]);
}

function replay(g, from, to, side) {
  const patch = g[from].pop();
  if (!patch) return false;
  for (const c of patch) g[c.key][c.cell] = c[side];
  g[to].push(patch);
  g.done = isSolved(g);
  return true;
}
export const undo = g => !g.done && replay(g, 'history', 'future', 'before');
export const redo = g => replay(g, 'future', 'history', 'after');

/** "Vérifier": cells holding a digit that differs from the solution. Counts as an aid. */
export function check(g) {
  g.aids.checks++;
  return g.values.flatMap((v, i) => (v && v !== g.solution[i] ? [i] : []));
}

/** How many of each digit are still to place (index 1..9). */
export function remaining(g) {
  const r = new Array(10).fill(9);
  for (const v of g.values) if (v) r[v]--;
  return r;
}
