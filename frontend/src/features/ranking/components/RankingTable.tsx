import { useQuery } from '@tanstack/react-query';

import { getRankings } from '../api';

/** 최고 점수 순위표. 로비(상위 일부)와 랭킹 페이지(상위 100명)에서 쓴다. */
export function RankingTable({ limit }: { limit: number }) {
  const {
    data: rankings,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['rankings', limit],
    queryFn: () => getRankings(limit),
  });

  const message = isPending
    ? '불러오는 중입니다.'
    : isError
      ? '랭킹을 불러오지 못했습니다.'
      : rankings.length === 0
        ? '아직 기록이 없습니다.'
        : null;

  return (
    <table className="ranking-table">
      <thead>
        <tr>
          <th>순위</th>
          <th>닉네임</th>
          <th className="col-score">최고 점수</th>
        </tr>
      </thead>
      <tbody>
        {message ? (
          <tr>
            <td colSpan={3} className="ranking-empty">
              {message}
            </td>
          </tr>
        ) : (
          rankings?.map((entry) => (
            <tr key={entry.userId}>
              <td>{entry.rank}</td>
              <td>
                {entry.nickname}
                {entry.provider === 'guest' && <span className="ranking-badge">비회원</span>}
              </td>
              <td className="col-score">{entry.bestScore}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
