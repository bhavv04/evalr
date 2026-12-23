'use client';
import { useEffect, useRef } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.brown.css';
import 'chessground/assets/chessground.cburnett.css';

export default function Board({ fen }: { fen: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const cg = useRef<Api | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    cg.current = Chessground(ref.current, { fen, viewOnly: true });
    return () => cg.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    cg.current?.set({ fen });
  }, [fen]);

  return <div ref={ref} style={{ width: 480, height: 480 }} />;
}