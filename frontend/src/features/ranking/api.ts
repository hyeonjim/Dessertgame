import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';
import type { RankingEntry } from '@/types/api';

/** 랭킹 쿼리의 공통 키. 점수·닉네임이 바뀌면 이 키로 순위표와 내 순위를 함께 새로 불러온다. */
export const RANKINGS_QUERY_KEY = ['rankings'];

/** 상위 limit명 순위표 */
export function rankingsQueryOptions(limit: number) {
  return queryOptions({
    queryKey: [...RANKINGS_QUERY_KEY, limit],
    queryFn: () => apiFetch<RankingEntry[]>(`/rankings?limit=${limit}`),
  });
}

/** 내 순위 조회. 로그인하지 않았으면 실패하므로 다시 시도하지 않는다. */
export const myRankingQueryOptions = queryOptions({
  queryKey: [...RANKINGS_QUERY_KEY, 'me'],
  queryFn: () => apiFetch<RankingEntry | null>('/rankings/me'),
  retry: false,
});
