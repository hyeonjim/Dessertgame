import { useEffect, useRef, type PointerEvent } from 'react';

import { playEffect } from '@/features/sound/sounds';
import type { SnapshotRef } from '@/types/game';

import { BOARD_WIDTH, DROP_COOLDOWN_MS, clampDropX } from '../engine/board';
import { GamePhysics } from '../engine/physics';
import { createRandomGenerator, nextSpawnLevel } from '../engine/random';
import { render } from '../engine/renderer';
import { MAX_LEVEL } from '../engine/stages';
import { useGameStore } from '../store';

interface GameCanvasProps {
  /** 같은 시드면 떨어지는 재료 순서가 같다. 바뀌면 새 판을 시작한다. */
  seed: number;
  /** 대전에서 내 보드를 상대에게 보내기 위해 현재 보드를 읽는 함수를 넣어 준다. */
  snapshotRef?: SnapshotRef;
  /** 넣어 주면 넘쳤을 때 게임오버 대신 이것을 부른다. 보드는 그 모습으로 멈추고 점수도 고정된다. (대전) */
  onOverflow?: () => void;
}

/** 짧은 탭으로 볼 최대 시간(ms)과 손가락이 움직여도 되는 거리(px). 넘으면 '꾹 누르기'로 본다. */
const TAP_MAX_MS = 250;
const TAP_MAX_MOVE_PX = 10;

/**
 * 게임 보드. 마우스는 움직여 위치를 고르고 클릭하면 떨어진다.
 * 터치·펜은 짧게 탭하면 그 위치에 떨어지고, 꾹 누르거나 끌면 위치만 옮긴다(떼도 떨어지지 않는다).
 */
export function GameCanvas({ seed, snapshotRef, onOverflow }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** 매 렌더마다 새 함수가 와도 판을 다시 시작하지 않도록 ref로 들고 있는다. */
  const onOverflowRef = useRef(onOverflow);
  useEffect(() => {
    onOverflowRef.current = onOverflow;
  }, [onOverflow]);
  const dropXRef = useRef(BOARD_WIDTH / 2);
  const dropRef = useRef<() => void>(() => {});
  /** 마지막으로 누른 입력 종류. 마우스는 클릭으로, 터치·펜은 짧은 탭으로 떨어뜨린다. */
  const pointerTypeRef = useRef('mouse');
  /** 터치를 시작한 시각·위치. 뗄 때 짧은 탭인지 판단한다. */
  const touchStartRef = useRef<{ time: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    const randomGenerator = createRandomGenerator(seed);
    useGameStore.getState().start(nextSpawnLevel(randomGenerator), nextSpawnLevel(randomGenerator));

    const physics = new GamePhysics({
      onMerge: (score, createdLevel) => {
        useGameStore.getState().addScore(score, createdLevel);
        // null은 11단계끼리 합쳐져 사라진 것
        if (createdLevel === MAX_LEVEL || createdLevel === null) playEffect('finalStage');
      },
      onGameOver: () => {
        if (onOverflowRef.current) onOverflowRef.current();
        else useGameStore.getState().end();
      },
    });
    if (snapshotRef) snapshotRef.current = () => physics.snapshot();

    let cooldownUntil = 0;
    dropRef.current = () => {
      const now = performance.now();
      if (physics.isOver || now < cooldownUntil) return;
      const { currentLevel, advance } = useGameStore.getState();
      physics.drop(currentLevel, dropXRef.current);
      playEffect('drop');
      advance(nextSpawnLevel(randomGenerator));
      cooldownUntil = now + DROP_COOLDOWN_MS;
    };

    let last = performance.now();
    let frameId = requestAnimationFrame(function loop(now) {
      physics.step(now - last);
      last = now;

      const level = useGameStore.getState().currentLevel;
      const canHold = !physics.isOver && now >= cooldownUntil;
      render(context, {
        items: physics.snapshot(),
        held: canHold ? { level, x: clampDropX(dropXRef.current, level) } : null,
      });
      frameId = requestAnimationFrame(loop);
    });

    return () => {
      cancelAnimationFrame(frameId);
      physics.destroy();
      dropRef.current = () => {};
      if (snapshotRef) snapshotRef.current = null;
    };
  }, [seed, snapshotRef]);

  /** 화면 좌표를 보드 좌표로 바꿔 떨어뜨릴 위치를 기록한다. */
  const updateDropX = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    dropXRef.current = ((event.clientX - rect.left) / rect.width) * BOARD_WIDTH;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={updateDropX}
      onPointerDown={(event) => {
        pointerTypeRef.current = event.pointerType;
        updateDropX(event);
        if (event.pointerType !== 'mouse') {
          touchStartRef.current = { time: performance.now(), x: event.clientX, y: event.clientY };
        }
      }}
      onPointerUp={(event) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (event.pointerType === 'mouse' || !start) return;
        // 짧은 탭일 때만 떨어뜨린다. 꾹 누르거나 끌었으면 위치만 옮기고 끝낸다.
        const isTap =
          performance.now() - start.time <= TAP_MAX_MS &&
          Math.hypot(event.clientX - start.x, event.clientY - start.y) <= TAP_MAX_MOVE_PX;
        if (isTap) dropRef.current();
      }}
      onPointerCancel={() => {
        touchStartRef.current = null;
      }}
      onClick={() => {
        if (pointerTypeRef.current === 'mouse') dropRef.current();
      }}
      className="board-canvas game-canvas"
    />
  );
}
