/** 실시간 대전 WebSocket(/ws/battle)의 상수와 주소. 메시지 타입은 types/battle.ts에 있다. */

/** 대전 시간. 판이 시작되기 전 타이머에 보여 준다. (실제 시간은 서버가 game.start로 보낸다: battle_room.py) */
export const BATTLE_DURATION_SECONDS = 300;
/** 방 하나의 자리 수 */
export const SEAT_COUNT = 2;
/** 채팅 한 번에 보낼 수 있는 글자 수 */
export const CHAT_MAX_LENGTH = 100;
/** 내 보드 상태를 보내는 횟수 (초당) */
export const STATE_SEND_RATE_HZ = 10;
/** 로그인하지 않았을 때 서버가 연결을 닫는 코드 */
export const CLOSE_CODE_UNAUTHORIZED = 4401;

/**
 * 운영에서는 백엔드(Render)에 직접 연결한다. Vercel의 rewrite는 WebSocket을 넘겨주지 못한다.
 * 로컬은 vite.config.ts의 '/ws' 프록시가 백엔드로 넘겨준다.
 */
const PRODUCTION_SOCKET_ORIGIN = 'wss://dessertgame-moon.onrender.com';

/** ticket: POST /api/auth/battle-ticket 으로 받은 접속권. 도메인이 달라 로그인 쿠키 대신 쓴다. */
export function battleSocketUrl(ticket: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const origin = import.meta.env.PROD
    ? PRODUCTION_SOCKET_ORIGIN
    : `${protocol}//${window.location.host}`;
  return `${origin}/ws/battle?ticket=${encodeURIComponent(ticket)}`;
}
