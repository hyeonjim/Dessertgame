import { useEffect, useRef } from 'react';

import type { BoardItem } from '@/features/game/engine/board';
import { render } from '@/features/game/engine/renderer';

/** 상대 보드. 서버가 전달한 스냅샷이 바뀔 때마다 다시 그린다. */
export function OpponentBoard({ items }: { items: BoardItem[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    contextRef.current ??= canvasRef.current?.getContext('2d') ?? null;
    if (contextRef.current) render(contextRef.current, { items, held: null });
  }, [items]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
