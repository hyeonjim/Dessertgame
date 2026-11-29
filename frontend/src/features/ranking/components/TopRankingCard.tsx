import { useQuery } from '@tanstack/react-query';

import crownImage from '@/assets/ranking/crown.webp';
import { useText } from '@/features/language/messages';

import { getRankings } from '../api';

import { RankBadge } from './RankBadge';

/** 혼자 하기 화면 옆에 보여 줄 인원 */
const TOP_RANKING_LIMIT = 5;

/** 전체 순위 상위 몇 명을 짧게 보여 주는 카드. 혼자 하기 화면에서 쓴다. */
export function TopRankingCard() {
  const text = useText();
  const {
    data: rankings,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['rankings', TOP_RANKING_LIMIT],
    queryFn: () => getRankings(TOP_RANKING_LIMIT),
  });

  const message = isPending
    ? text.ranking.loadingShort
    : isError
      ? text.ranking.loadErrorShort
      : rankings.length === 0
        ? text.ranking.noRecord
        : null;

  return (
    <div className="card card--center top-ranking-card">
      <p className="card-label">{text.ranking.title}</p>
      {message ? (
        <p className="top-ranking-empty">{message}</p>
      ) : (
        <ol className="top-ranking">
          {rankings?.map((entry) => (
            <li key={entry.userId} className="top-ranking-row">
              <span className="top-ranking-rank">
                <RankBadge rank={entry.rank} />
              </span>
              <span className="top-ranking-name">
                {entry.rank === 1 && <img src={crownImage} alt="" className="ranking-crown" />}
                {entry.nickname}
              </span>
              <span className="top-ranking-score">{entry.bestScore.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
