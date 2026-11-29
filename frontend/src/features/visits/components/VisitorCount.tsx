import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router';

import { useText } from '@/features/language/messages';

import { visitQueryOptions } from '../api';

/**
 * 메인 페이지 오른쪽 상단: 오늘 방문 수 · 누적 방문 수. 브라우저당 하루 한 번만 오른다.
 * 방문 기록은 어느 페이지로 들어와도 남도록 항상 요청하고, 숫자는 메인 페이지에서만 보여 준다.
 */
export function VisitorCount() {
  const { data } = useQuery(visitQueryOptions);
  const { pathname } = useLocation();
  const text = useText();
  if (!data || pathname !== '/') return null;

  return (
    <p className="visitor-count">
      <span>{text.visits.today(data.today.toLocaleString())}</span>
      <span>{text.visits.total(data.total.toLocaleString())}</span>
    </p>
  );
}
