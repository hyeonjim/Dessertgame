import { apiFetch } from '@/shared/api/client';
import type { RankingEntry } from '@/shared/api/types';

export function getRankings(limit = 100) {
  return apiFetch<RankingEntry[]>(`/rankings?limit=${limit}`);
}

export function getMyRanking() {
  return apiFetch<RankingEntry | null>('/rankings/me');
}
