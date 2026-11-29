import { useQuery } from '@tanstack/react-query';

import { useText } from '@/features/language/messages';

import { visitQueryOptions } from '../api';

/** 오른쪽 상단: 오늘 방문 수 · 누적 방문 수. 사이트를 열 때마다 1씩 오른다. */
export function VisitorCount() {
  const { data } = useQuery(visitQueryOptions);
  const text = useText();
  if (!data) return null;

  return (
    <p className="visitor-count">
      <span>{text.visits.today(data.today.toLocaleString())}</span>
      <span>{text.visits.total(data.total.toLocaleString())}</span>
    </p>
  );
}
