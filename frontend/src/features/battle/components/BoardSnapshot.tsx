import { useEffect, useRef } from 'react';

import type { BoardItem } from '@/features/game/engine/board';
import { render } from '@/features/game/engine/renderer';

import { STATE_SEND_RATE_HZ } from '../protocol';

/** 새 스냅샷까지 움직이는 시간(ms). 다음 스냅샷이 올 때쯤 도착하도록 보내는 간격과 맞춘다. */
const INTERPOLATION_MS = 1000 / STATE_SEND_RATE_HZ;
/** 이보다 멀리 있는 같은 단계 재료는 같은 재료로 보지 않는다(보드 좌표) */
const MATCH_DISTANCE = 120;

/**
 * 새 스냅샷의 재료마다 지금 화면에 그린 재료 중 같은 단계에서 가장 가까운 것을 짝짓는다.
 * 스냅샷에는 재료 id가 없어서 위치로 같은 재료를 찾는다. 짝이 없으면(새로 생긴 재료) null
 */
function matchPrevious(previous: BoardItem[], next: BoardItem[]) {
  const used = new Set<number>();
  return next.map(([level, x, y]) => {
    let bestIndex = -1;
    let bestDistance = MATCH_DISTANCE;
    previous.forEach(([previousLevel, previousX, previousY], index) => {
      if (previousLevel !== level || used.has(index)) return;
      const distance = Math.hypot(previousX - x, previousY - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    if (bestIndex === -1) return null;
    used.add(bestIndex);
    return previous[bestIndex];
  });
}

/** 각도는 짧은 쪽으로 돈다 */
function interpolateAngle(from: number, to: number, progress: number) {
  const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + difference * progress;
}

/**
 * 직접 플레이하지 않는 보드. 상대·관전 보드(서버가 초당 STATE_SEND_RATE_HZ번 전달하는 스냅샷)와 판이 끝난 내 보드를 그린다.
 * 스냅샷이 바뀌면 지금 그린 모습에서 새 스냅샷까지 INTERPOLATION_MS 동안 매 프레임 이어 그려 끊김 없이 움직인다.
 */
export function BoardSnapshot({ items }: { items: BoardItem[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  /** 지금 화면에 그려진 재료. 다음 스냅샷은 여기서부터 움직인다. */
  const drawnItemsRef = useRef<BoardItem[]>([]);

  useEffect(() => {
    contextRef.current ??= canvasRef.current?.getContext('2d') ?? null;
    const context = contextRef.current;
    if (!context) return;

    const starts = matchPrevious(drawnItemsRef.current, items);
    const startedAt = performance.now();
    let frameId = 0;

    const draw = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / INTERPOLATION_MS);
      const drawnItems = items.map((item, index): BoardItem => {
        const start = starts[index];
        if (!start) return item;
        const [level, x, y, angle] = item;
        return [
          level,
          start[1] + (x - start[1]) * progress,
          start[2] + (y - start[2]) * progress,
          interpolateAngle(start[3], angle, progress),
        ];
      });
      drawnItemsRef.current = drawnItems;
      render(context, { items: drawnItems, held: null });
      if (progress < 1) frameId = requestAnimationFrame(draw);
    };
    draw(startedAt);

    return () => cancelAnimationFrame(frameId);
  }, [items]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
