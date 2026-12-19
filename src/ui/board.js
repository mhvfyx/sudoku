// Renders the 81 cells from the game state + UI state. Pure string building, one innerHTML per render.
import { CLASSIC } from '../engine/variant.js';
import { digitsOf, conflicts } from '../engine/grid.js';

// Snyder corner notes fill corners first, then edges, then the middle
const CORNER_SLOTS = [0, 2, 6, 8, 1, 7, 3, 5, 4];

export function renderBoard(el, g, ui, V = CLASSIC) {
  const sel = ui.selected;
  const hd = ui.lockedDigit || (sel >= 0 ? g.values[sel] : 0);
  const bad = new Set(ui.settings.conflicts === 'live' ? conflicts(g.values, V) : []);
  let html = '';
  for (let i = 0; i < 81; i++) {
    const v = g.values[i];
    const cls = ['cell'];
    if (sel >= 0 && ui.settings.highlightPeers && V.sees(sel, i)) cls.push('peer');
    if (hd && ui.settings.highlightSame && v === hd) cls.push('same');
    if (i === sel) cls.push('sel');
    if (g.puzzle[i]) cls.push('given'); else if (v) cls.push('user');
    if (bad.has(i) || (v && ui.wrong?.get(i) === v)) cls.push('bad');
    let inner = '';
    if (v) inner = v;
    else {
      const hl = d => (hd && ui.settings.highlightSame && d === hd ? ' class="hl"' : '');
      if (g.corner[i]) {
        const slots = new Array(9).fill('');
        digitsOf(g.corner[i]).forEach((d, k) => { slots[CORNER_SLOTS[k]] = `<i${hl(d)}>${d}</i>`; });
        inner += `<span class="corner">${slots.map(s => s || '<i></i>').join('')}</span>`;
      }
      if (g.center[i]) {
        const ds = digitsOf(g.center[i]);
        inner += `<span class="center${ds.length > 5 ? ' long' : ''}">${ds.map(d => `<span${hl(d)}>${d}</span>`).join('')}</span>`;
      }
    }
    const r = Math.floor(i / 9) + 1, c = (i % 9) + 1;
    const label = `Ligne ${r} colonne ${c}${v ? ', ' + v : ''}`;
    html += `<div class="${cls.join(' ')}" data-cell="${i}" role="gridcell" aria-label="${label}"${i === sel ? ' aria-selected="true"' : ''}>${inner}</div>`;
  }
  el.innerHTML = html;
}
