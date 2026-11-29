import { useQuery } from '@tanstack/react-query';

import { meQueryOptions } from '@/features/auth/api';
import { useText } from '@/features/language/messages';

import { myRankingQueryOptions } from '../api';

import { RankBadge } from './RankBadge';

/** 내 순위. 순위표의 한 줄과 같은 모양으로 닉네임을 보여 주며, 로그인하지 않았거나 불러오지 못하면 '-'로 표시한다. */
export function MyRankingCard() {
  const { data: me } = useQuery(meQueryOptions);
  const { data: myRanking } = useQuery(myRankingQueryOptions);
  const text = useText();

  return (
    <div className="my-rank">
      <span className="my-rank-position">
        {myRanking ? <RankBadge rank={myRanking.rank} /> : <span className="rank-number">-</span>}
      </span>
      <p className="my-rank-label">{me?.nickname ?? text.ranking.myRank}</p>
      <p className="my-rank-score">
        {myRanking
          ? myRanking.bestScore.toLocaleString()
          : myRanking === null
            ? text.ranking.noRecord
            : '-'}
      </p>
    </div>
  );
}
