// A variant = the list of units (groups of cells that must hold distinct digits).
// Solver and techniques only read units/peers, so X-Sudoku, Hyper, Jigsaw = other unit lists.
// `constraints` is the hook for Killer/Thermo (v2): empty in classic.

export function makeVariant(name, units, boxOf, constraints = []) {
  const unitsOf = Array.from({ length: 81 }, () => []);
  units.forEach((u, i) => u.cells.forEach(c => unitsOf[c].push(i)));
  const seesM = new Uint8Array(81 * 81);
  const peers = Array.from({ length: 81 }, () => []);
  for (const u of units)
    for (const a of u.cells)
      for (const b of u.cells)
        if (a !== b && !seesM[a * 81 + b]) { seesM[a * 81 + b] = 1; peers[a].push(b); }
  return {
    name, units, unitsOf, peers, boxOf, constraints,
    sees: (a, b) => seesM[a * 81 + b] === 1,
    rows: units.filter(u => u.type === 'row'),
    cols: units.filter(u => u.type === 'col'),
  };
}

export function classicUnits() {
  const units = [];
  for (let r = 0; r < 9; r++) units.push({ type: 'row', index: r, cells: [...Array(9)].map((_, c) => r * 9 + c) });
  for (let c = 0; c < 9; c++) units.push({ type: 'col', index: c, cells: [...Array(9)].map((_, r) => r * 9 + c) });
  for (let b = 0; b < 9; b++) {
    const r0 = Math.floor(b / 3) * 3, c0 = (b % 3) * 3;
    units.push({ type: 'box', index: b, cells: [...Array(9)].map((_, i) => (r0 + Math.floor(i / 3)) * 9 + c0 + i % 3) });
  }
  return units;
}

const boxOfClassic = c => Math.floor(c / 27) * 3 + Math.floor((c % 9) / 3);

export const CLASSIC = makeVariant('classic', classicUnits(), boxOfClassic);
