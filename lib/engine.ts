export type EvalResult = {
  cp?: number;   // centipawns, White's perspective
  mate?: number; // moves to mate, + means White mates, - means Black mates
  pv: string[];  // UCI moves
  depth: number;
};

export interface Engine {
  analyze(fen: string, opts: { nodes: number }): Promise<EvalResult>;
  stop(): void;
}

const SCRIPT = '/stockfish/stockfish-19-lite-single.js';

export class StockfishEngine implements Engine {
  private worker: Worker;
  private ready: Promise<void>;
  private listener: ((line: string) => void) | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(script = SCRIPT) {
    this.worker = new Worker(script);
    this.worker.onmessage = (e) => this.listener?.(String(e.data));
    this.ready = this.waitFor('uci', 'uciok').then(() => this.waitFor('isready', 'readyok'));
  }

  private waitFor(cmd: string, token: string): Promise<void> {
    return new Promise((resolve) => {
      this.listener = (line) => {
        if (line.startsWith(token)) {
          this.listener = null;
          resolve();
        }
      };
      this.worker.postMessage(cmd);
    });
  }

  analyze(fen: string, { nodes }: { nodes: number }): Promise<EvalResult> {
    const run = async () => {
      await this.ready;
      return new Promise<EvalResult>((resolve) => {
        const whiteToMove = fen.split(' ')[1] !== 'b';
        const sign = whiteToMove ? 1 : -1; // UCI scores are from the side to move
        let last: EvalResult = { pv: [], depth: 0 };

        this.listener = (line) => {
          if (line.startsWith('info') && line.includes(' score ') && !/bound/.test(line)) {
            const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
            const score = / score (cp|mate) (-?\d+)/.exec(line);
            const pv = / pv (.+)$/.exec(line)?.[1].split(' ') ?? [];
            if (score) {
              const v = Number(score[2]) * sign;
              last = { depth, pv, ...(score[1] === 'cp' ? { cp: v } : { mate: v }) };
            }
          } else if (line.startsWith('bestmove')) {
            this.listener = null;
            resolve(last);
          }
        };

        this.worker.postMessage(`position fen ${fen}`);
        this.worker.postMessage(`go nodes ${nodes}`);
      });
    };
    const p = this.queue.then(run);
    this.queue = p.catch(() => {});
    return p;
  }

  stop() {
    this.worker.postMessage('stop');
  }
}