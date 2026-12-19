// Unique Rectangle. Valid only because every puzzle we accept has exactly one solution.
// shortcut: type 1 only (types 2/4 would catch a few more), add them if Expert grids feel thin.
import { popcount, digitsOf, cellName } from '../grid.js';

export function uniqueRectangle(b, V) {
  for (let r1 = 0; r1 < 9; r1++) for (let r2 = r1 + 1; r2 < 9; r2++)
    for (let c1 = 0; c1 < 9; c1++) for (let c2 = c1 + 1; c2 < 9; c2++) {
      const cells = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
      if (cells.some(c => b.v[c])) continue;
      if (new Set(cells.map(V.boxOf)).size !== 2) continue;
      const bi = cells.filter(c => popcount(b.c[c]) === 2);
      if (bi.length !== 3 || b.c[bi[0]] !== b.c[bi[1]] || b.c[bi[0]] !== b.c[bi[2]]) continue;
      const m = b.c[bi[0]];
      const roof = cells.find(c => !bi.includes(c));
      if ((b.c[roof] & m) !== m) continue;
      const [x, y] = digitsOf(m);
      return {
        place: [], elim: [{ cell: roof, digit: x }, { cell: roof, digit: y }], units: [], cells,
        marks: cells.flatMap(c => [x, y].map(d => ({ cell: c, digit: d, role: c === roof ? 'target' : 'key' }))),
        title: `Rectangle unique (${x}${y})`,
        text: `${bi.map(cellName).join(', ')} valent {${x}${y}}. Si ${cellName(roof)} valait aussi ${x} ou ${y}, on pourrait échanger les ${x} et les ${y} du rectangle : deux solutions. La grille n'en a qu'une, donc ${cellName(roof)} n'est ni ${x} ni ${y}.`,
      };
    }
  return null;
}
