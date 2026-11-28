import { getStage } from '../engine/stages';
import { useGameStore } from '../store';

/** 다음에 나올 재료 미리보기 */
export function NextDessert() {
  const stage = getStage(useGameStore((state) => state.nextLevel));

  return (
    <div className="card card--center">
      <p className="card-label">다음</p>
      <div className="next-dessert-stage">
        <img src={stage.image} alt="" className="next-dessert-image" />
      </div>
      <p className="next-dessert-name">{stage.name}</p>
    </div>
  );
}
