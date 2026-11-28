import { useQuery } from '@tanstack/react-query';

import rank1Image from '@/assets/ranking/rank-1.webp';
import rank2Image from '@/assets/ranking/rank-2.webp';
import rank3Image from '@/assets/ranking/rank-3.webp';

import { getRankings } from '../api';

/** 1~3등 별 메달 이미지 (금·은·동) */
const RANK_MEDALS: Record<number, string> = {
  1: rank1Image,
  2: rank2Image,
  3: rank3Image,
};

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
          <th>순위</th>
          <th className="col-score">최고 점수</th>
          <th>닉네임</th>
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
            <tr key={entry.userId}>
              <td>
                {RANK_MEDALS[entry.rank] ? (
                  <img
                    src={RANK_MEDALS[entry.rank]}
                    alt={`${entry.rank}위`}
                    className="rank-medal"
                  />
                ) : (
                  <span className="rank-number">{entry.rank}</span>
                )}
              </td>
              <td className="col-score">{entry.bestScore}</td>
              <td>
                {entry.nickname}
                {entry.provider === 'guest' && <span className="ranking-badge">비회원</span>}
              </td>
              <td className="col-date">{formatMonthDay(entry.bestScoreAt)}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
