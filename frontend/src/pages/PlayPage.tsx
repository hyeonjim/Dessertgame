import { useState } from 'react';

import { GameCanvas } from '@/features/game/components/GameCanvas';
import { NextDessert } from '@/features/game/components/NextDessert';
import { ScoreBoard } from '@/features/game/components/ScoreBoard';
import { StageChain } from '@/features/game/components/StageChain';
import { useGameStore } from '@/features/game/store';
import { MyRankingCard } from '@/features/ranking/components/MyRankingCard';

function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

/**
 * 싱글 플레이. 왼쪽: 점수·순위 / 가운데: 게임 보드 / 오른쪽: 다음 재료·합체 순서
 * 점수 제출은 4단계(랭킹)에서 연결한다.
 */
export function PlayPage() {
  const [seed, setSeed] = useState(randomSeed);
  const status = useGameStore((state) => state.status);
  const score = useGameStore((state) => state.score);

  return (
    <section className="play-layout">
      <div className="play-background" aria-hidden />
      <aside className="play-side play-side--left">
        <ScoreBoard />
        <MyRankingCard />
      </aside>

      <div className="play-board">
        <GameCanvas seed={seed} />
        {status === 'over' && (
          <div className="game-over">
            <p className="page-title">게임 오버</p>
            <p>점수 {score}</p>
            <button
              type="button"
              onClick={() => setSeed(randomSeed())}
              className="button button-light"
            >
              다시 하기
            </button>
          </div>
        )}
      </div>

      <aside className="play-side play-side--right">
        <NextDessert />
        <StageChain />
      </aside>
    </section>
  );
}
