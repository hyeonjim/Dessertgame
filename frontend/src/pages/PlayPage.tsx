import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { meQueryOptions } from '@/features/auth/api';
import { PLAY_BACKGROUNDS } from '@/features/background/backgrounds';
import { useBackgroundStore } from '@/features/background/store';
import { finishGame, startGame } from '@/features/game/api';
import { GameCanvas } from '@/features/game/components/GameCanvas';
import { MobileHud } from '@/features/game/components/MobileHud';
import { NextDessert } from '@/features/game/components/NextDessert';
import { ScoreBoard } from '@/features/game/components/ScoreBoard';
import { StageChain } from '@/features/game/components/StageChain';
import { useGameStore } from '@/features/game/store';
import { useText } from '@/features/language/messages';
import { RANKINGS_QUERY_KEY } from '@/features/ranking/api';
import { RankingToast } from '@/features/ranking/components/RankingToast';
import { TopRankingCard } from '@/features/ranking/components/TopRankingCard';
import { playEffect } from '@/features/sound/sounds';
import { useBackgroundMusic } from '@/features/sound/useBackgroundMusic';
import { useDesktopLayoutOnFoldable } from '@/shared/hooks/useDesktopLayoutOnFoldable';
import { useZoomFreeViewport } from '@/shared/hooks/useZoomFreeViewport';
import { withModifier } from '@/shared/utils/className';
import { randomInteger } from '@/shared/utils/number';

function randomSeed() {
  return randomInteger(2 ** 32);
}

function pickBackground() {
  return PLAY_BACKGROUNDS[randomInteger(PLAY_BACKGROUNDS.length)];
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
  useDesktopLayoutOnFoldable();
  const viewport = useZoomFreeViewport();
  // 랜덤 배경: 처음 들어올 때, 그리고 '다시 하기'를 누를 때마다 새로 뽑는다
  const [randomBackground, setRandomBackground] = useState(pickBackground);
  // 배경 버튼에서 고른 배경이 있으면 그것을, 없으면(랜덤) 뽑아 둔 배경을 쓴다
  const selectedBackgroundId = useBackgroundStore((state) => state.backgroundId);
  const background =
    PLAY_BACKGROUNDS.find((candidate) => candidate.id === selectedBackgroundId) ?? randomBackground;
  /** 이번 판 점수가 판을 시작할 때의 최고 점수를 넘었는지 (게임 오버 창의 '최고 기록!' 배지) */
  const [isNewBest, setIsNewBest] = useState(false);
  useBackgroundMusic(status === 'playing', 'single');

  useEffect(() => {
    const gamePromise = startGame().catch(() => null);
    // 게임이 끝나면 점수 제출 후 최고 점수가 바뀌므로, 판을 시작할 때의 최고 점수와 비교한다.
    const bestAtStart = queryClient.getQueryData(meQueryOptions.queryKey)?.bestScore ?? 0;
    return useGameStore.subscribe((state, previousState) => {
      if (state.status !== 'over' || previousState.status !== 'playing') return;
      setIsNewBest(state.score > 0 && state.score > bestAtStart);
      playEffect('singleGameEnd');
      void gamePromise
        .then((game) => game && finishGame(game.gameId, state.score, state.maxLevel))
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: RANKINGS_QUERY_KEY });
          void queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
        })
        .catch(() => {});
    });
  }, [seed, queryClient]);

  if (!background) return null;

  return (
    <section
      className={withModifier('play-layout', background.dark && 'dark')}
      style={{
        '--view-width': `${viewport.width}px`,
        '--view-height': `${viewport.height}px`,
      }}
    >
      <div
        className="play-background"
        aria-hidden
        style={{ '--play-background-image': `url(${background.url})` }}
      />
      <MobileHud />
      <RankingToast />
      <aside className="play-side play-side--left">
        <ScoreBoard />
        <TopRankingCard />
      </aside>

      <div className="game-board play-board">
        <GameCanvas seed={seed} />
        {status === 'over' && (
          // 보드 통을 어둡게 덮고, 가운데에 보라 게임 창(제목줄 + 흰 본문)을 띄운다
          <div className="game-over">
            <div
              className="game-window game-over-window"
              role="dialog"
              aria-labelledby="game-over-title"
            >
              <h2 id="game-over-title" className="game-window-bar game-over-title">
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
                    setRandomBackground(pickBackground());
                  }}
                  className="game-button game-button--purple game-over-button"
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
