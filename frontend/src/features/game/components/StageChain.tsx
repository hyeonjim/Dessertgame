import { STAGES } from '../engine/stages';
import { useGameStore } from '../store';

/** 합체 순서 (1 → … → 11단계). 이번 판에서 만든 단계까지 강조한다. */
export function StageChain() {
  const maxLevel = useGameStore((state) => state.maxLevel);

  return (
    <div className="card card--center">
      <p className="card-label">합체 순서</p>
      <ol className="stage-chain">
        {STAGES.map((stage) => (
          <li key={stage.level}>
            <img
              src={stage.image}
              alt={stage.name}
              title={stage.name}
              className={`stage-chip ${stage.level <= maxLevel ? 'stage-chip--reached' : ''}`}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
