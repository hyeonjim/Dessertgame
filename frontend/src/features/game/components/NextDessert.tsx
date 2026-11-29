import { useText } from '@/features/language/messages';

import { getStage } from '../engine/stages';
import { useGameStore } from '../store';

/** 다음에 나올 재료 미리보기 */
export function NextDessert() {
  const stage = getStage(useGameStore((state) => state.nextLevel));
  const text = useText();

  return (
    <div className="card card--center">
      <p className="card-label">{text.game.next}</p>
      <div className="next-dessert-stage">
        <img src={stage.image} alt={stage.name} className="next-dessert-image" />
      </div>
    </div>
  );
}
