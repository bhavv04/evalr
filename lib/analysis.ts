import type { EvalResult } from './engine';

// White's perspective. Mate is treated as a huge score.
export const evalCp = (e: EvalResult) =>
  e.mate !== undefined ? (e.mate > 0 ? 10000 : -10000) : (e.cp ?? 0);

// Lichess formula, cp clamped to +-1000. Returns White's win chance, 0-100.
export const winPct = (cp: number) => {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
};

export type Quality = 'ok' | 'inaccuracy' | 'mistake' | 'blunder';

// Win% lost by the side that just moved. Lichess-style thresholds.
export const classify = (loss: number): Quality =>
  loss >= 30 ? 'blunder' : loss >= 20 ? 'mistake' : loss >= 10 ? 'inaccuracy' : 'ok';

// ply is 1-indexed: odd plies are White's moves.
export const moveLoss = (wpBefore: number, wpAfter: number, ply: number) =>
  ply % 2 === 1 ? wpBefore - wpAfter : wpAfter - wpBefore;