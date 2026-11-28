import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';
import type { RankingEntry } from '@/shared/api/types';

export function getRankings(limit = 100) {
  return apiFetch<RankingEntry[]>(`/rankings?limit=${limit}`);
}

export function getMyRanking() {
  return apiFetch<RankingEntry | null>('/rankings/me');
}

/** 내 순위 조회. 로그인하지 않았으면 실패하므로 다시 시도하지 않는다. */
export const myRankingQueryOptions = queryOptions({
  queryKey: ['rankings', 'me'],
  queryFn: () => getMyRanking(),
  retry: false,
});
