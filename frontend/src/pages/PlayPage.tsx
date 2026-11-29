import { useQueryClient } from '@tanstack/react-query';
import { type CSSProperties, useEffect, useState } from 'react';

import beachBackground from '@/assets/backgrounds/beach.webp';
import meadowBackground from '@/assets/backgrounds/meadow.webp';
import nightBackground from '@/assets/backgrounds/night.webp';
import cloudBackground from '@/assets/backgrounds/play.webp';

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
  // 처음 들어올 때, 그리고 '다시 하기'를 누를 때마다 배경을 새로 뽑는다
  const [background, setBackground] = useState(pickBackground);
  useBackgroundMusic(status === 'playing');

  useEffect(() => {
    const gamePromise = startGame().catch(() => null);
    return useGameStore.subscribe((state, previousState) => {
      if (state.status !== 'over' || previousState.status !== 'playing') return;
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
          <div className="game-over">
            <p className="page-title">{text.game.gameOver}</p>
            <p>{text.game.finalScore(score)}</p>
            <button
              type="button"
              onClick={() => {
                setSeed(randomSeed());
                setBackground(pickBackground());
              }}
              className="button button-light"
            >
              {text.game.playAgain}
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
