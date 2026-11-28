import { getStage } from '../engine/stages';
import { useGameStore } from '../store';

/** 모바일 플레이 상단: 현재 점수(왼쪽)와 다음 재료(오른쪽)를 비눗방울 모양으로 보여 준다. 데스크톱에서는 숨긴다. */
export function MobileHud() {
  const score = useGameStore((state) => state.score);
  const nextStage = getStage(useGameStore((state) => state.nextLevel));

  return (
    <div className="play-hud">
      <div className="play-hud-item">
        <p className="play-hud-label">점수</p>
        <p className="play-hud-bubble play-hud-score">{score.toLocaleString()}</p>
      </div>
      <div className="play-hud-item">
        <p className="play-hud-label">다음</p>
        <div className="play-hud-bubble">
          <img src={nextStage.image} alt={nextStage.name} className="play-hud-next" />
        </div>
      </div>
    </div>
  );
}
