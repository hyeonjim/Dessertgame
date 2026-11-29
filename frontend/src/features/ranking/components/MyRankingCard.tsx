import { useQuery } from '@tanstack/react-query';

import { useText } from '@/features/language/messages';

import { myRankingQueryOptions } from '../api';

/** 내 순위 카드. 혼자 하기 화면과 랭킹 페이지에서 쓴다. 로그인하지 않았거나 불러오지 못하면 '-'로 표시한다. */
export function MyRankingCard() {
  const { data: myRanking } = useQuery(myRankingQueryOptions);
  const text = useText();

  return (
    <div className="card card--center">
      <p className="card-label">{text.ranking.myRank}</p>
      <p className="my-rank">
        {myRanking
          ? text.ranking.myRankValue(myRanking.rank, myRanking.bestScore)
          : myRanking === null
            ? text.ranking.noRecord
            : '-'}
      </p>
    </div>
  );
}
