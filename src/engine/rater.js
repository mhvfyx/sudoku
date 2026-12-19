// Human-style rating: level = hardest technique needed, never the number of givens.
import { CLASSIC } from './variant.js';
import { boardFrom, applyStep } from './grid.js';
import { TECHNIQUES, LEVELS } from './techniques/index.js';

/** First applicable technique on board b (simplest first), or null. */
export function nextStep(b, V = CLASSIC, maxLevel = 5) {
  for (const [rank, t] of TECHNIQUES.entries()) {
    if (t.level > maxLevel) break;
    const s = t.fn(b, V);
    if (s) return { ...s, tech: t.id, name: t.name, level: t.level, rank };
  }
  return null;
}

/**
 * Returns { level, levelName, hardest, solved, steps, counts }.
 * level = maxLevel + 1 when the techniques up to maxLevel get stuck (6 = "Hors échelle").
 * onStep(step, board) is called before each step is applied (used by tests).
 */
export function rate(values, { variant = CLASSIC, maxLevel = 5, onStep } = {}) {
  const b = boardFrom(values, variant);
  let top = -1, steps = 0;
  const counts = {};
  while (b.v.includes(0)) {
    const s = nextStep(b, variant, maxLevel);
    if (!s) return { level: maxLevel + 1, levelName: LEVELS[maxLevel + 1], hardest: TECHNIQUES[top]?.name ?? null, solved: false, steps, counts };
    onStep?.(s, b);
    applyStep(b, s, variant);
    steps++;
    counts[s.tech] = (counts[s.tech] || 0) + 1;
    top = Math.max(top, s.rank);
  }
  const level = top < 0 ? 1 : TECHNIQUES[top].level;
  return { level, levelName: LEVELS[level], hardest: TECHNIQUES[top]?.name ?? null, solved: true, steps, counts };
}
