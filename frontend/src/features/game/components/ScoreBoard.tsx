import { useQuery } from '@tanstack/react-query';

import { meQueryOptions } from '@/features/auth/api';
import { useText } from '@/features/language/messages';

import { useGameStore } from '../store';

export function ScoreBoard() {
  const score = useGameStore((state) => state.score);
  const { data: me } = useQuery(meQueryOptions);
  const text = useText();

  return (
    <div className="card card--center">
      <p className="card-label">{text.game.score}</p>
      <p className="score-value">{score}</p>
      {/* 최고 점수: 위에 왕관 + BEST, 아래에 숫자 */}
      <div className="score-best-panel">
        <p className="score-best-label">
          <CrownIcon />
          BEST
        </p>
        <p className="score-best">{me?.bestScore ?? '-'}</p>
      </div>
    </div>
  );
}

function CrownIcon() {
  return (
    <svg viewBox="0 0 24 24" className="score-best-icon" aria-hidden>
      <path
        d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5Z"
        fill="#ffe07a"
        stroke="#c99a16"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
