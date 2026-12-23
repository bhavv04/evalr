import { create } from 'zustand';
import { parseGame, type ParsedGame } from '@/lib/pgn';
import { StockfishEngine, type EvalResult } from '@/lib/engine';

type State = {
  game: ParsedGame | null;
  currentPly: number;
  evals: (EvalResult | undefined)[]; // index = ply, 0 = start position
  analyzing: boolean;
  load: (pgn: string) => string | null;
  goTo: (ply: number) => void;
  analyze: () => Promise<void>;
};

let engine: StockfishEngine | null = null;
let runId = 0;

export const fenAt = (game: ParsedGame, ply: number) =>
  ply === 0 ? game.startFen : game.plies[ply - 1].fen;

export const useStore = create<State>((set, get) => ({
  game: null,
  currentPly: 0,
  evals: [],
  analyzing: false,

  load: (pgn) => {
    try {
      runId++; // cancels any analysis in flight
      set({ game: parseGame(pgn), currentPly: 0, evals: [], analyzing: false });
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Failed to parse PGN';
    }
  },

  goTo: (ply) => {
    const g = get().game;
    if (!g) return;
    set({ currentPly: Math.max(0, Math.min(ply, g.plies.length)) });
  },

  analyze: async () => {
    const g = get().game;
    if (!g) return;
    const run = ++runId;
    engine ??= new StockfishEngine();
    set({ evals: new Array(g.plies.length + 1).fill(undefined), analyzing: true });

    // Stockfish returns no score for checkmate/stalemate; fall back to the PGN result.
    const result = g.headers.get('Result');
    const terminal: EvalResult = {
      cp: result === '1-0' ? 10000 : result === '0-1' ? -10000 : 0,
      pv: [],
      depth: 0,
    };

    for (let ply = 0; ply <= g.plies.length; ply++) {
      if (run !== runId) return;
      const r = await engine.analyze(fenAt(g, ply), { nodes: 100000 });
      if (run !== runId) return;
      const e = r.cp === undefined && r.mate === undefined ? terminal : r;
      set((s) => {
        const evals = s.evals.slice();
        evals[ply] = e;
        return { evals };
      });
    }
    if (run === runId) set({ analyzing: false });
  },
}));