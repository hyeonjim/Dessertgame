import { useText } from '@/features/language/messages';

import { getStage } from '../engine/stages';
import { useGameStore } from '../store';

import { StageChain } from './StageChain';

/** 모바일 플레이 상단: 현재 점수(왼쪽)·다음 재료(가운데)는 비눗방울, 합체 순서(오른쪽)는 작은 원. 데스크톱에서는 숨긴다. */
export function MobileHud() {
  const score = useGameStore((state) => state.score);
  const text = useText();
  const nextStage = getStage(useGameStore((state) => state.nextLevel));

  return (
    <div className="play-hud">
      <div className="play-hud-item">
        <p className="play-hud-label">{text.game.score}</p>
        <p className="play-hud-bubble play-hud-score">{score.toLocaleString()}</p>
      </div>
      <div className="play-hud-item">
        <p className="play-hud-label">{text.game.next}</p>
        <div className="play-hud-bubble">
          <img src={nextStage.image} alt={nextStage.name} className="play-hud-next" />
        </div>
      </div>
      <div className="play-hud-chain">
        <StageChain />
      </div>
    </div>
  );
}
