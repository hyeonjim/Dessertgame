import { apiFetch } from '@/shared/api/client';

/** 대전 WebSocket 접속권. 수십 초 안에 연결에 써야 하므로 연결할 때마다 새로 받는다. */
export function getBattleTicket() {
  return apiFetch<{ ticket: string }>('/auth/battle-ticket', { method: 'POST' });
}
