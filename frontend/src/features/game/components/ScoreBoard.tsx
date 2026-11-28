import { useQuery } from '@tanstack/react-query';

import { meQueryOptions } from '@/features/auth/api';

import { useGameStore } from '../store';

export function ScoreBoard() {
  const score = useGameStore((state) => state.score);
  const { data: me } = useQuery(meQueryOptions);

  return (
    <div className="card card--center">
      <p className="card-label">점수</p>
      <p className="score-value">{score}</p>
      <p className="score-best-label">최고 점수</p>
      <p className="score-best">{me?.bestScore ?? '-'}</p>
    </div>
  );
}
