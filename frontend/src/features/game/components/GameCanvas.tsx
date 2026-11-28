import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';

import { BOARD_WIDTH, DROP_COOLDOWN_MS, clampDropX, type BoardItem } from '../engine/board';
import { GamePhysics } from '../engine/physics';
import { render } from '../engine/renderer';
import { createRandomGenerator, nextSpawnLevel } from '../engine/random';
import { getStage } from '../engine/stages';
import { useGameStore } from '../store';

interface GameCanvasProps {
  /** 같은 시드면 떨어지는 재료 순서가 같다. 바뀌면 새 판을 시작한다. */
  seed: number;
  /** 대전에서 내 보드를 상대에게 보내기 위해 현재 보드를 읽는 함수를 넣어 준다. */
  snapshotRef?: RefObject<(() => BoardItem[]) | null>;
}

/** 게임 보드. 마우스를 움직여 위치를 고르고 클릭하면, 터치는 끌어서 고르고 손을 떼면 재료가 떨어진다. */
export function GameCanvas({ seed, snapshotRef }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dropXRef = useRef(BOARD_WIDTH / 2);
  const dropRef = useRef<() => void>(() => {});
  /** 마지막으로 누른 입력 종류. 마우스는 클릭으로, 터치·펜은 손을 뗄 때 떨어뜨린다. */
  const pointerTypeRef = useRef('mouse');

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    const randomGenerator = createRandomGenerator(seed);
    useGameStore.getState().start(nextSpawnLevel(randomGenerator), nextSpawnLevel(randomGenerator));

    const physics = new GamePhysics({
      onMerge: (score, createdLevel) => useGameStore.getState().addScore(score, createdLevel),
      onGameOver: () => useGameStore.getState().end(),
    });
    if (snapshotRef) snapshotRef.current = () => physics.snapshot();

    let cooldownUntil = 0;
    dropRef.current = () => {
      const now = performance.now();
      if (physics.isOver || now < cooldownUntil) return;
      const { currentLevel, advance } = useGameStore.getState();
      physics.drop(currentLevel, dropXRef.current);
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
        held: canHold ? { level, x: clampDropX(dropXRef.current, getStage(level).radius) } : null,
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
      }}
      onPointerUp={(event) => {
        if (event.pointerType === 'mouse') return;
        updateDropX(event);
        dropRef.current();
      }}
      onClick={() => {
        if (pointerTypeRef.current === 'mouse') dropRef.current();
      }}
      className="board-canvas game-canvas"
    />
  );
}
