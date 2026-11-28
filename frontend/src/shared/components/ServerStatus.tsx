import { useQuery } from '@tanstack/react-query';

import { getHealth } from '@/shared/api/health';

/** 화면 하단에 서버·DB 연결 상태를 표시한다. */
export function ServerStatus() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: 60_000,
  });

  const [color, label] = isPending
    ? ['bg-amber-400', '서버 확인 중']
    : isError || data.status !== 'ok'
      ? ['bg-red-500', '서버 연결 안 됨']
      : ['bg-emerald-500', '서버 정상'];

  return (
    <span className="inline-flex items-center gap-2 text-xs text-cocoa/70" role="status">
      <span className={`size-2 rounded-full ${color}`} aria-hidden />
      {label}
    </span>
  );
}
