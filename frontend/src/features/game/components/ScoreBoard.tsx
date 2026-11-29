import { useQuery } from '@tanstack/react-query';

import crownImage from '@/assets/icons/crown.webp';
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
          <img src={crownImage} alt="" className="score-best-icon" />
          BEST
        </p>
        <p className="score-best">{me?.bestScore ?? '-'}</p>
      </div>
    </div>
  );
}
