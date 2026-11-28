import { useQuery } from '@tanstack/react-query';

import { getRankings } from '../api';

import { RankBadge } from './RankBadge';

/** 혼자 하기 화면 옆에 보여 줄 인원 */
const TOP_RANKING_LIMIT = 5;

/** 전체 순위 상위 몇 명을 짧게 보여 주는 카드. 혼자 하기 화면에서 쓴다. */
export function TopRankingCard() {
  const {
    data: rankings,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['rankings', TOP_RANKING_LIMIT],
    queryFn: () => getRankings(TOP_RANKING_LIMIT),
  });

  const message = isPending
    ? '불러오는 중'
    : isError
      ? '불러오지 못했습니다'
      : rankings.length === 0
        ? '기록 없음'
        : null;

  return (
    <div className="card card--center top-ranking-card">
      <p className="card-label">랭킹</p>
      {message ? (
        <p className="top-ranking-empty">{message}</p>
      ) : (
        <ol className="top-ranking">
          {rankings?.map((entry) => (
            <li key={entry.userId} className="top-ranking-row">
              <span className="top-ranking-rank">
                <RankBadge rank={entry.rank} />
              </span>
              <span className="top-ranking-name">{entry.nickname}</span>
              <span className="top-ranking-score">{entry.bestScore.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
