import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { meQueryOptions } from '@/features/auth/api';
import { useText } from '@/features/language/messages';
import { withModifier } from '@/shared/utils/className';
import { padTwoDigits } from '@/shared/utils/number';

import { rankingsQueryOptions } from '../api';

import { RankBadge } from './RankBadge';

/** 최고 점수를 달성한 날짜를 월-일(예: 11-29)로 표시한다. */
function formatMonthDay(dateText: string) {
  const date = new Date(dateText);
  return `${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`;
}

/**
 * 전체 기간 최고 점수 순위표. 로비(상위 일부)와 랭킹 페이지(상위 100명)에서 쓰며, 내 줄은 강조한다.
 * pageSize를 주면 그 인원씩 나눠 보여 주고 아래에 페이지 번호를 둔다.
 */
export function RankingTable({ limit, pageSize }: { limit: number; pageSize?: number }) {
  const text = useText();
  const [page, setPage] = useState(0);
  const { data: me } = useQuery(meQueryOptions);
  const { data: rankings, isPending, isError } = useQuery(rankingsQueryOptions(limit));

  const message = isPending
    ? text.ranking.loading
    : isError
      ? text.ranking.loadError
      : rankings.length === 0
        ? text.ranking.empty
        : null;

  const pageCount = pageSize && rankings ? Math.ceil(rankings.length / pageSize) : 1;
  const shownRankings =
    pageSize && rankings ? rankings.slice(page * pageSize, (page + 1) * pageSize) : rankings;

  return (
    <>
      <table className="ranking-table">
        <thead>
          <tr>
            <th className="col-rank">{text.ranking.rank}</th>
            <th className="col-name">{text.ranking.nickname}</th>
            <th className="col-score">{text.ranking.bestScore}</th>
            <th className="col-date">{text.ranking.date}</th>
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
            shownRankings?.map((entry) => (
              <tr
                key={entry.userId}
                className={`${withModifier('ranking-row', entry.rank <= 3 && `top${entry.rank}`)}${
                  entry.userId === me?.id ? ' ranking-row--mine' : ''
                }`}
              >
                <td className="col-rank">
                  <RankBadge rank={entry.rank} />
                </td>
                <td className="col-name">
                  <span className="ranking-nickname">{entry.nickname}</span>
                </td>
                <td className="col-score">{entry.bestScore.toLocaleString()}</td>
                <td className="col-date">{formatMonthDay(entry.bestScoreAt)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {pageCount > 1 && (
        <nav className="ranking-pager">
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setPage(index)}
              aria-current={index === page ? 'page' : undefined}
              className={withModifier('ranking-pager-button', index === page && 'active')}
            >
              {index + 1}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
