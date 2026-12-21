import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { playEffect } from '@/features/sound/sounds';
import { socketUrl } from '@/shared/api/socket';
import type { RankingNotice } from '@/types/api';

import { RANKINGS_QUERY_KEY } from './api';

/** 알림창을 띄워 두는 시간 */
const TOAST_DURATION_MS = 10000;
/** 연결이 끊겼을 때 다시 연결하기까지 기다리는 시간 */
const RECONNECT_DELAY_MS = 3000;

/**
 * 누군가 최고 점수를 갱신하면 랭킹을 새로 불러온다.
 * 돌려주는 값은 지금 알림창에 띄울 1~3등 소식 (없으면 null).
 */
export function useRankingNotice() {
  const queryClient = useQueryClient();
  const [leader, setLeader] = useState<RankingNotice['leader']>(null);

  useEffect(() => {
    let socket: WebSocket;
    let reconnectTimer: number | undefined;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: RANKINGS_QUERY_KEY });

    const connect = () => {
      socket = new WebSocket(socketUrl('/ws/rankings'));
      // 연결이 없던 동안 바뀐 순위도 반영한다.
      socket.onopen = refresh;
      socket.onmessage = (event) => {
        const notice = JSON.parse(event.data as string) as RankingNotice;
        refresh();
        if (!notice.leader) return;
        setLeader(notice.leader);
        playEffect('rankChange');
      };
      socket.onclose = () => {
        reconnectTimer = window.setTimeout(connect, RECONNECT_DELAY_MS);
      };
    };
    connect();

    return () => {
      window.clearTimeout(reconnectTimer);
      // 일부러 끊는 것이므로 다시 연결하지 않는다.
      socket.onclose = null;
      socket.close();
    };
  }, [queryClient]);

  useEffect(() => {
    if (!leader) return;
    const timer = window.setTimeout(() => setLeader(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [leader]);

  return leader;
}
