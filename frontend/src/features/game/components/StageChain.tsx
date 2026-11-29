import type { CSSProperties } from 'react';

import { useText } from '@/features/language/messages';

import { STAGES } from '../engine/stages';
import { useGameStore } from '../store';

/** 한 칸이 차지하는 각도. 1단계를 12시에 두고 시계 방향으로 돈다. */
const STEP_ANGLE = 360 / STAGES.length;

/** 합체 순서 (1 → … → 11단계)를 시계 모양 원으로 보여 준다. 이번 판에서 만든 단계까지 강조한다. */
export function StageChain() {
  const maxLevel = useGameStore((state) => state.maxLevel);
  const text = useText();

  return (
    <div className="card card--center stage-chain-card">
      <p className="card-label">{text.game.order}</p>
      <div className="stage-clock-area">
        <div className="stage-clock">
          <ClockwiseArrow />
          <ol>
            {STAGES.map((stage, index) => (
              <li
                key={stage.level}
                className={`stage-clock-item ${stage.level <= maxLevel ? 'stage-clock-item--reached' : ''}`}
                style={{ '--angle': `${STEP_ANGLE * index}deg` } as CSSProperties}
              >
                <img src={stage.image} alt={stage.name} title={stage.name} />
                <span className="stage-clock-score">{stage.score}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/**
 * 재료 궤도(viewBox 100 기준, 반지름 39)를 따라 도는 시계 방향 화살표.
 * 1단계(12시, -90°)에서 출발해 10·11단계 사이(218°)까지 돌고, 화살촉이 11단계를 가리킨다.
 * 11 → 1 사이는 비워 두어 순서가 거기서 끝난다는 걸 보여 준다.
 */
function ClockwiseArrow() {
  return (
    <svg className="stage-clock-arrow" viewBox="0 0 100 100" aria-hidden>
      <path
        d="M50 11 A39 39 0 1 1 19.27 25.99"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <polygon
        points="25.4 18.1 13.8 22.0 23.6 30.3"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
