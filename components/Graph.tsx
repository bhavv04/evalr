'use client';
import { useStore } from '@/src/store';
import { evalCp, winPct } from '@/lib/analysis';

const W = 480;
const H = 100;

export default function Graph() {
  const { game, evals, currentPly, goTo } = useStore();
  if (!game || evals.length === 0) return null;
  const n = game.plies.length;

  const pts: [number, number][] = [];
  evals.forEach((e, i) => {
    if (e) pts.push([(i / n) * W, H - (winPct(evalCp(e)) / 100) * H]);
  });
  if (pts.length === 0) return null;

  const line = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `0,${H} ${line} ${pts[pts.length - 1][0]},${H}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      className="mt-3 cursor-pointer bg-neutral-800"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        goTo(Math.round(((e.clientX - r.left) / r.width) * n));
      }}
    >
      <polygon points={area} fill="#e5e5e5" />
      <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="#888" strokeDasharray="4" />
      <line x1={(currentPly / n) * W} y1="0" x2={(currentPly / n) * W} y2={H} stroke="#f59e0b" strokeWidth="2" />
    </svg>
  );
}