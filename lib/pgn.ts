import { parsePgn, startingPosition, parseComment } from 'chessops/pgn';
import { parseSan } from 'chessops/san';
import { makeFen } from 'chessops/fen';

export type Ply = { ply: number; san: string; fen: string; clockMs?: number };
export type ParsedGame = {
  headers: Map<string, string>;
  startFen: string;
  plies: Ply[];
};

export function parseGame(pgn: string): ParsedGame {
  const game = parsePgn(pgn)[0];
  if (!game) throw new Error('No game found in PGN');

  const pos = startingPosition(game.headers).unwrap();
  const startFen = makeFen(pos.toSetup());
  const plies: Ply[] = [];

  let ply = 0;
  for (const node of game.moves.mainline()) {
    const move = parseSan(pos, node.san);
    if (!move) throw new Error(`Illegal or unparsable move at ply ${ply + 1}: ${node.san}`);
    pos.play(move);
    ply++;

    let clockMs: number | undefined;
    for (const c of node.comments ?? []) {
      const { clock } = parseComment(c);
      if (clock !== undefined) clockMs = clock * 1000;
    }
    plies.push({ ply, san: node.san, fen: makeFen(pos.toSetup()), clockMs });
  }

  return { headers: game.headers, startFen, plies };
}