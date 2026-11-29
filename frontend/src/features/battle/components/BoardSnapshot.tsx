import { useEffect, useRef } from 'react';

import type { BoardItem } from '@/features/game/engine/board';
import { render } from '@/features/game/engine/renderer';

/** 움직이지 않는 보드. 상대 보드(서버가 전달한 스냅샷)와 판이 끝난 내 보드를 그린다. */
export function BoardSnapshot({ items }: { items: BoardItem[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    contextRef.current ??= canvasRef.current?.getContext('2d') ?? null;
    if (contextRef.current) render(contextRef.current, { items, held: null });
  }, [items]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
