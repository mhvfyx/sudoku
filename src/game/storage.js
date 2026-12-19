// localStorage with a namespaced key. Never throws: private mode or a full quota just means no save.
const P = 'sudoku.v1.';

export function load(name, fallback) {
  try {
    const s = localStorage.getItem(P + name);
    return s ? JSON.parse(s) : fallback;
  } catch { return fallback; }
}

export function save(name, value) {
  try { localStorage.setItem(P + name, JSON.stringify(value)); return true; } catch { return false; }
}
