import { useQuery } from '@tanstack/react-query';

import { visitQueryOptions } from '../api';

/** 오른쪽 상단: 오늘 방문 수 · 누적 방문 수. 사이트를 열 때마다 1씩 오른다. */
export function VisitorCount() {
  const { data } = useQuery(visitQueryOptions);
  if (!data) return null;

  return (
    <p className="visitor-count">
      <span>오늘 {data.today.toLocaleString()}</span>
      <span>누적 {data.total.toLocaleString()}</span>
    </p>
  );
}
