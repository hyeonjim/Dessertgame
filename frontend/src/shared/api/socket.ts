/**
 * 운영에서는 백엔드(Render)에 직접 연결한다. Vercel의 rewrite는 WebSocket을 넘겨주지 못한다.
 * 로컬은 vite.config.ts의 '/ws' 프록시가 백엔드로 넘겨준다.
 */
const PRODUCTION_SOCKET_ORIGIN = 'wss://dessertgame-moon.onrender.com';

/** path: '/ws/…' 로 시작하는 WebSocket 경로 */
export function socketUrl(path: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const origin = import.meta.env.PROD
    ? PRODUCTION_SOCKET_ORIGIN
    : `${protocol}//${window.location.host}`;
  return `${origin}${path}`;
}
