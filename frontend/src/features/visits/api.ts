import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';

/** 백엔드 schemas/visit.py 의 VisitResponse 와 맞춘다. */
interface VisitCount {
  today: number;
  total: number;
}

/**
 * 방문을 알리고 오늘·누적 방문 수를 받는다. (서버가 브라우저당 하루 한 번만 센다)
 * 사이트를 열 때 한 번만 부르도록 쿼리로 두고 다시 불러오지 않는다.
 * (쿼리로 두면 StrictMode에서 컴포넌트가 두 번 마운트돼도 요청은 한 번만 간다)
 */
export const visitQueryOptions = queryOptions({
  queryKey: ['visits'],
  queryFn: () => apiFetch<VisitCount>('/visits', { method: 'POST' }),
  staleTime: Infinity,
  retry: false,
});
