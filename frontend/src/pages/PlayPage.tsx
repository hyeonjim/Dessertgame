import { useQueryClient } from '@tanstack/react-query';
import { type CSSProperties, useEffect, useState } from 'react';

import beachBackground from '@/assets/backgrounds/beach.webp';
import meadowBackground from '@/assets/backgrounds/meadow.webp';
import nightBackground from '@/assets/backgrounds/night.webp';
import cloudBackground from '@/assets/backgrounds/play.webp';

import { meQueryOptions } from '@/features/auth/api';
import { finishGame, startGame } from '@/features/game/api';
import { GameCanvas } from '@/features/game/components/GameCanvas';
import { MobileHud } from '@/features/game/components/MobileHud';
import { NextDessert } from '@/features/game/components/NextDessert';
import { ScoreBoard } from '@/features/game/components/ScoreBoard';
import { StageChain } from '@/features/game/components/StageChain';
import { useGameStore } from '@/features/game/store';
import { useText } from '@/features/language/messages';
import { TopRankingCard } from '@/features/ranking/components/TopRankingCard';
import { playSingleGameEndSound } from '@/features/sound/sounds';
import { useBackgroundMusic } from '@/features/sound/useBackgroundMusic';
import { useZoomFreeViewport } from '@/shared/hooks/useZoomFreeViewport';

function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

/** 플레이 배경 후보. 투명도는 CSS(.play-background)에서 0.5로 일괄 적용한다. */
const PLAY_BACKGROUNDS = [cloudBackground, beachBackground, meadowBackground, nightBackground];

function pickBackground() {
  return PLAY_BACKGROUNDS[Math.floor(Math.random() * PLAY_BACKGROUNDS.length)];
}

/**
 * 싱글 플레이. 왼쪽: 점수·순위 / 가운데: 게임 보드 / 오른쪽: 다음 재료·합체 순서
 * 판이 시작되면 서버에 알리고, 게임 오버가 되면 점수를 제출해 랭킹을 새로 불러온다.
 */
export function PlayPage() {
  const queryClient = useQueryClient();
  const [seed, setSeed] = useState(randomSeed);
  const status = useGameStore((state) => state.status);
  const score = useGameStore((state) => state.score);
  const text = useText();
  const viewport = useZoomFreeViewport();
  // 처음 들어올 때, 그리고 '다시 하기'를 누를 때마다 배경을 새로 뽑는다
  const [background, setBackground] = useState(pickBackground);
  /** 이번 판 점수가 판을 시작할 때의 최고 점수를 넘었는지 (게임 오버 창의 '최고 기록!' 배지) */
  const [isNewBest, setIsNewBest] = useState(false);
  useBackgroundMusic(status === 'playing');

  useEffect(() => {
    const gamePromise = startGame().catch(() => null);
    // 게임이 끝나면 점수 제출 후 최고 점수가 바뀌므로, 판을 시작할 때의 최고 점수와 비교한다.
    const bestAtStart = queryClient.getQueryData(meQueryOptions.queryKey)?.bestScore ?? 0;
    return useGameStore.subscribe((state, previousState) => {
      if (state.status !== 'over' || previousState.status !== 'playing') return;
      setIsNewBest(state.score > 0 && state.score > bestAtStart);
      playSingleGameEndSound();
      void gamePromise
        .then((game) => game && finishGame(game.gameId, state.score, state.maxLevel))
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ['rankings'] });
          void queryClient.invalidateQueries({ queryKey: ['me'] });
        })
        .catch(() => {});
    });
  }, [seed, queryClient]);

  return (
    <section
      className={background === nightBackground ? 'play-layout play-layout--dark' : 'play-layout'}
      style={
        {
          '--view-width': `${viewport.width}px`,
          '--view-height': `${viewport.height}px`,
        } as CSSProperties
      }
    >
      <div
        className="play-background"
        aria-hidden
        style={{ '--play-bg-image': `url(${background})` } as CSSProperties}
      />
      <MobileHud />
      <aside className="play-side play-side--left">
        <ScoreBoard />
        <TopRankingCard />
      </aside>

      <div className="play-board">
        <GameCanvas seed={seed} />
        {status === 'over' && (
          // 보드 통을 어둡게 덮고, 가운데에 보라 게임 창(제목줄 + 흰 본문)을 띄운다
          <div className="game-over">
            <div className="game-over-window" role="dialog" aria-labelledby="game-over-title">
              <h2 id="game-over-title" className="game-over-title">
                {text.game.gameOver}
              </h2>
              <div className="game-over-body">
                <div className="game-over-score-box">
                  <p className="game-over-score-label">{text.game.score}</p>
                  <p className="game-over-score">{score}</p>
                  {isNewBest && <span className="game-over-new-best">{text.game.newBest}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewBest(false);
                    setSeed(randomSeed());
                    setBackground(pickBackground());
                  }}
                  className="game-over-button"
                >
                  {text.game.playAgain}
                </button>
              </div>
            </div>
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
