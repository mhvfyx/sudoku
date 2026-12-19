import { generate } from '../engine/generator.js';
import { newGame, setValue, toggleNote, erase, undo, redo, remaining, isGiven, check } from '../game/game.js';
import { load, save } from '../game/storage.js';
import { renderBoard } from './board.js';

const $ = id => document.getElementById(id);
const board = $('board'), keypad = $('keypad');

const settings = {
  highlightPeers: true, highlightSame: true, conflicts: 'live', autoClean: true, haptics: true, hand: 'right',
  ...load('settings', {}),
};
let g = load('game', null);
const ui = { selected: -1, lockedDigit: 0, entry: 'value', noteKind: 'center', input: load('input', 'cell'), settings, wrong: new Map() };

const LEVELS = [
  [1, 'Facile', 'Singles'],
  [2, 'Moyen', 'Paires, triplets, pointing'],
  [3, 'Difficile', 'Quads, X-Wing, XY-Wing'],
  [4, 'Expert', 'Swordfish, W-Wing, rectangle unique'],
  [5, 'Diabolique', 'Chaînes, coloring'],
];
const ENTRY_LABEL = { value: 'Valeur', corner: 'Coin', center: 'Centre' };

const buzz = (ms = 8) => { if (settings.haptics) navigator.vibrate?.(ms); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- render ----------
function render() {
  document.body.classList.toggle('left', settings.hand === 'left');
  if (!g) { board.innerHTML = ''; keypad.innerHTML = ''; $('info').textContent = ''; return; }
  renderBoard(board, g, ui);
  const rem = remaining(g);
  keypad.className = ui.entry === 'value' ? '' : 'notes';
  keypad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d =>
    `<button data-d="${d}" class="${ui.lockedDigit === d ? 'locked' : ''}" ${rem[d] <= 0 ? 'disabled' : ''} aria-label="${d}, reste ${rem[d]}">${d}<small>${rem[d] > 0 ? rem[d] : ''}</small></button>`).join('');
  $('info').innerHTML = `<b>${esc(g.levelName)}</b><small>Technique la plus dure : ${esc(g.hardest)}</small>`;
  $('entry-label').textContent = ENTRY_LABEL[ui.entry];
  $('entry-btn').classList.toggle('on', ui.entry !== 'value');
  $('input-label').textContent = ui.input === 'digit' ? "Chiffre d'abord" : "Case d'abord";
  $('input-btn').classList.toggle('on', ui.input === 'digit');
}

function changed() {
  buzz();
  save('game', g);
  render();
  if (g.done) showWin();
}

// ---------- actions ----------
function apply(cell, d, entry = ui.entry) {
  if (!g || g.done || cell < 0) return;
  const ok = entry === 'value'
    ? setValue(g, cell, d, { autoClean: settings.autoClean })
    : toggleNote(g, cell, d, entry);
  if (ok) changed();
}

function useDigit(d) {
  if (!g || g.done) return;
  if (ui.input === 'digit') { ui.lockedDigit = ui.lockedDigit === d ? 0 : d; buzz(); render(); return; }
  apply(ui.selected, d);
}

function toggleValueNotes() {
  if (ui.entry === 'value') ui.entry = ui.noteKind;
  else { ui.noteKind = ui.entry; ui.entry = 'value'; }
}

function cycleEntry() {
  ui.entry = { value: 'corner', corner: 'center', center: 'value' }[ui.entry];
  if (ui.entry !== 'value') ui.noteKind = ui.entry;
  render();
}

const TOOLS = {
  undo: () => g && undo(g) && changed(),
  redo: () => g && redo(g) && changed(),
  erase: () => g && ui.selected >= 0 && erase(g, ui.selected) && changed(),
  entry: cycleEntry,
  check: () => {
    if (!g || g.done) return;
    const bad = check(g);
    ui.wrong = new Map(bad.map(i => [i, g.values[i]]));
    save('game', g);
    buzz(bad.length ? 40 : 8);
    render();
    flash('check-label', bad.length ? `${bad.length} erreur${bad.length > 1 ? 's' : ''}` : 'Aucune erreur');
  },
  input: () => { ui.input = ui.input === 'cell' ? 'digit' : 'cell'; ui.lockedDigit = 0; save('input', ui.input); render(); },
};

// shows a short result on a tool button, then restores its label
let flashTimer = null;
function flash(id, text) {
  const el = $(id), label = el.dataset.label ??= el.textContent;
  el.textContent = text;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { el.textContent = label; }, 2000);
}

// ---------- events ----------
board.addEventListener('pointerdown', e => {
  const el = e.target.closest('.cell');
  if (!el || !g || e.button > 0) return;
  const i = +el.dataset.cell;
  ui.selected = i;
  if (ui.input === 'digit' && isGiven(g, i)) ui.lockedDigit = g.values[i];
  else if (ui.input === 'digit' && ui.lockedDigit) { apply(i, ui.lockedDigit); }
  render();
});

// tap = digit; long press = switch value/notes, then use the digit
let pressTimer = null, longFired = false;
keypad.addEventListener('pointerdown', e => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;
  longFired = false;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => {
    longFired = true;
    buzz(25);
    toggleValueNotes();
    const d = +btn.dataset.d;
    if (ui.input === 'digit') ui.lockedDigit = d; else apply(ui.selected, d);
    render();
  }, 450);
});
keypad.addEventListener('pointerup', e => {
  clearTimeout(pressTimer);
  const btn = e.target.closest('button');
  if (btn && !btn.disabled && !longFired) useDigit(+btn.dataset.d);
});
for (const ev of ['pointerleave', 'pointercancel']) keypad.addEventListener(ev, () => clearTimeout(pressTimer));
keypad.addEventListener('contextmenu', e => e.preventDefault());
// keyboard activation of keypad buttons (Enter/Space)
keypad.addEventListener('click', e => { if (e.detail === 0) { const b = e.target.closest('button'); if (b) useDigit(+b.dataset.d); } });

$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) TOOLS[b.dataset.act](); });
$('menu-btn').addEventListener('click', showMenu);

// computer: digits, Shift+digit = corner note, Ctrl/Alt+digit = center note (SudokuPad style)
document.addEventListener('keydown', e => {
  if (!$('overlay').hidden) { if (e.key === 'Escape' && g && !g.done) closeSheet(); return; }
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); TOOLS[e.shiftKey ? 'redo' : 'undo'](); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); TOOLS.redo(); return; }
  const m = /^(Digit|Numpad)([1-9])$/.exec(e.code);
  if (m) {
    e.preventDefault();
    const d = +m[2];
    const entry = e.shiftKey ? 'corner' : (e.ctrlKey || e.altKey) ? 'center' : null;
    if (ui.selected >= 0) apply(ui.selected, d, entry || ui.entry);
    else if (!entry) useDigit(d);
    return;
  }
  if (['Backspace', 'Delete', '0'].includes(e.key) || e.code === 'Digit0') { e.preventDefault(); TOOLS.erase(); return; }
  const move = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (move && g) {
    e.preventDefault();
    const s = ui.selected < 0 ? 40 : ui.selected;
    const r = Math.floor(s / 9), c = s % 9;
    ui.selected = move === -9 ? ((r + 8) % 9) * 9 + c : move === 9 ? ((r + 1) % 9) * 9 + c
      : move === -1 ? r * 9 + (c + 8) % 9 : r * 9 + (c + 1) % 9;
    render();
    return;
  }
  if (e.key === ' ' || e.key.toLowerCase() === 'n') { e.preventDefault(); cycleEntry(); }
  if (e.key === 'Escape') { ui.selected = -1; ui.lockedDigit = 0; render(); }
});

// ---------- sheets ----------
function openSheet(title, html) {
  $('sheet-title').textContent = title;
  $('sheet-body').innerHTML = html;
  $('overlay').hidden = false;
  $('sheet-body').querySelector('button')?.focus();
}
function closeSheet() { $('overlay').hidden = true; }
$('overlay').addEventListener('click', e => { if (e.target.id === 'overlay' && g && !g.done) closeSheet(); });

function showMenu() {
  const canContinue = g && !g.done;
  openSheet('Nouvelle partie', `<div class="list">
    ${canContinue ? `<button class="primary" data-continue>Continuer<small>${esc(g.levelName)}</small></button>` : ''}
    ${LEVELS.map(([l, name, desc]) => `<button data-level="${l}">${name}<small>${desc}</small></button>`).join('')}
  </div>`);
  $('sheet-body').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-continue')) closeSheet();
    else start(+b.dataset.level);
  };
}

function showWin() {
  openSheet('Grille résolue', `<dl>
      <dt>Niveau</dt><dd>${esc(g.levelName)}</dd>
      <dt>Technique la plus dure</dt><dd>${esc(g.hardest)}</dd>
      <dt>Erreurs</dt><dd>${g.mistakes}</dd>
    </dl><div class="list"><button class="primary" data-new>Nouvelle partie</button></div>`);
  $('sheet-body').onclick = e => { if (e.target.closest('[data-new]')) showMenu(); };
}

// generation runs in a worker so the UI never freezes; falls back to the main thread
let worker = null;
function generateAsync(level) {
  return new Promise(resolve => {
    try {
      worker ??= new Worker(new URL('./gen-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = e => resolve(e.data);
      worker.onerror = () => { worker = null; resolve(generate({ level })); };
      worker.postMessage({ level });
    } catch { resolve(generate({ level })); }
  });
}

async function start(level) {
  openSheet('Génération…', '<p>Recherche d\'une grille à solution unique, notée par technique.</p>');
  const r = await generateAsync(level);
  if (!r) { openSheet('Échec', '<p>Aucune grille trouvée, réessaie.</p><div class="list"><button data-back>Retour</button></div>'); $('sheet-body').onclick = showMenu; return; }
  g = newGame(r);
  ui.selected = -1; ui.lockedDigit = 0; ui.entry = 'value'; ui.wrong = new Map();
  save('game', g);
  closeSheet();
  render();
}

// ---------- boot ----------
render();
if (!g || g.done) showMenu();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
