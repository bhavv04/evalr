'use client';
import { useEffect, useState } from 'react';
import Board from '@/components/Board';
import Graph from '@/components/Graph';
import { useStore, fenAt } from '@/src/store';
import { evalCp, winPct, moveLoss, classify } from '@/lib/analysis';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const COLORS = {
  ok: '',
  inaccuracy: 'text-yellow-500',
  mistake: 'text-orange-500',
  blunder: 'text-red-600',
};

export default function Home() {
  const { game, currentPly, load, goTo, evals, analyzing, analyze } = useStore();
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goTo(useStore.getState().currentPly + 1);
      if (e.key === 'ArrowLeft') goTo(useStore.getState().currentPly - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo]);

  const total = game?.plies.length ?? 0;

  return (
    <main className="p-6 flex gap-6">
      <div>
        <Board fen={game ? fenAt(game, currentPly) : START_FEN} />
        <div className="mt-2 text-sm">
          ply {currentPly}/{total}
        </div>
        <Graph />
      </div>

      <div className="w-96">
        <textarea
          className="w-full h-40 border p-2 text-sm font-mono"
          placeholder="Paste PGN"
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
        />
        <div className="mt-2">
          <button className="border px-3 py-1" onClick={() => setError(load(pgn))}>
            Load
          </button>
          <button
            className="border px-3 py-1 ml-2"
            disabled={!game || analyzing}
            onClick={analyze}
          >
            {analyzing
              ? `Analyzing ${evals.filter(Boolean).length}/${total + 1}`
              : 'Analyze'}
          </button>
        </div>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}

        <div className="mt-4 flex flex-wrap gap-1 text-sm">
          {game?.plies.map((p) => {
            const before = evals[p.ply - 1];
            const after = evals[p.ply];
            const q =
              before && after
                ? classify(
                    moveLoss(winPct(evalCp(before)), winPct(evalCp(after)), p.ply)
                  )
                : 'ok';
            return (
              <button
                key={p.ply}
                onClick={() => goTo(p.ply)}
                className={`${COLORS[q]} ${p.ply === currentPly ? 'font-bold underline' : ''}`}
              >
                {p.ply % 2 === 1 ? `${Math.ceil(p.ply / 2)}.` : ''} {p.san}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}