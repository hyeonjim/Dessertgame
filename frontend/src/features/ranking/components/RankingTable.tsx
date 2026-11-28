import { useQuery } from '@tanstack/react-query';

import { getRankings } from '../api';

import { RankBadge } from './RankBadge';

/** 최고 점수를 달성한 날짜를 월-일(예: 11-29)로 표시한다. */
function formatMonthDay(dateText: string) {
  const date = new Date(dateText);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
}

/** 전체 기간 최고 점수 순위표. 로비(상위 일부)와 랭킹 페이지(상위 100명)에서 쓴다. */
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
          <th className="col-rank">순위</th>
          <th className="col-name">닉네임</th>
          <th className="col-score">최고 점수</th>
          <th className="col-date">날짜</th>
        </tr>
      </thead>
      <tbody>
        {message ? (
          <tr>
            <td colSpan={4} className="ranking-empty">
              {message}
            </td>
          </tr>
        ) : (
          rankings?.map((entry) => (
            <tr
              key={entry.userId}
              className={
                entry.rank <= 3 ? `ranking-row ranking-row--top${entry.rank}` : 'ranking-row'
              }
            >
              <td className="col-rank">
                <RankBadge rank={entry.rank} />
              </td>
              <td className="col-name">
                <span className="ranking-player">
                  {entry.provider === 'kakao' && entry.profileImageUrl && (
                    <img
                      src={entry.profileImageUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="ranking-avatar"
                    />
                  )}
                  <span className="ranking-nickname">{entry.nickname}</span>
                </span>
              </td>
              <td className="col-score">{entry.bestScore.toLocaleString()}</td>
              <td className="col-date">{formatMonthDay(entry.bestScoreAt)}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
