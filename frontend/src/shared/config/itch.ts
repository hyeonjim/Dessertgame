/**
 * itch.io 전용 빌드 설정. `pnpm build:itch`(vite --mode itch)로 빌드할 때만 켜진다.
 *
 * itch.io는 게임을 다른 도메인(*.itch.zone)의 iframe 안에서 실행한다. 그래서
 * - Vercel rewrite(같은 도메인 /api 프록시)가 없으므로 백엔드(Render)를 직접 부른다.
 * - 백엔드 쿠키가 서드파티 쿠키로 막히므로 토큰을 Authorization 헤더로 보낸다.
 * - 카카오 로그인 화면은 iframe 안에서 열리지 않으므로 비회원 로그인만 지원한다.
 * - 서브 경로(/html/1234/index.html)에서 서빙되므로 해시 라우터를 쓴다.
 */
export const IS_ITCH_BUILD = import.meta.env.MODE === 'itch';

/** API 주소 앞부분. 웹 사이트는 같은 도메인이라 비워 둔다. */
export const API_ORIGIN = IS_ITCH_BUILD ? 'https://dessertgame-moon.onrender.com' : '';
