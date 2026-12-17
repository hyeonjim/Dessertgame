import { Analytics } from '@vercel/analytics/react';
import { Link, Outlet, useLocation } from 'react-router';

import logoImage from '@/assets/logo/dessertgame.webp';
import { UserMenu } from '@/features/auth/components/UserMenu';
import { LanguageSwitch } from '@/features/language/components/LanguageSwitch';
import { useText } from '@/features/language/messages';
import { SoundControls } from '@/features/sound/components/SoundControls';
import { useClickSound } from '@/features/sound/useClickSound';
import { VisitorCount } from '@/features/visits/components/VisitorCount';
import { BackIcon } from '@/shared/components/BackIcon';
import { IS_ITCH_BUILD } from '@/shared/config/itch';
import { withModifier } from '@/shared/utils/className';

/** 소리 버튼을 보여 줄 페이지 (배경음악·효과음이 나오는 곳) */
const SOUND_PAGES = ['/play', '/battle'];

/** 모든 페이지가 공유하는 레이아웃: 방문자 수, 상단(로고·소리 설정, 사용자 메뉴·한/영 스위치)과 본문 */
export function App() {
  const { pathname } = useLocation();
  const text = useText();
  const hasSound = SOUND_PAGES.includes(pathname);
  useClickSound();

  return (
    <div className="app-shell">
      <VisitorCount />
      <header className="app-header">
        <div className="app-header-title">
          {/* 모바일 플레이·방 목록 화면에서는 로고 자리에 뒤로 가기 버튼을 둔다 (보이는 화면은 CSS에서 정한다) */}
          {hasSound && (
            <Link
              to="/"
              aria-label={text.app.back}
              title={text.app.back}
              className="round-button round-button--back"
            >
              <BackIcon />
            </Link>
          )}
          <Link to="/" className="app-logo">
            <img src={logoImage} alt={text.app.logo} className="app-logo-image" />
          </Link>
          {/* 화면을 옮기면 열려 있던 메뉴가 닫히도록 key로 새로 그린다 */}
          {hasSound && (
            <SoundControls
              key={pathname}
              musicMode={pathname === '/battle' ? 'battle' : 'single'}
            />
          )}
        </div>
        <div className="app-header-actions">
          <UserMenu />
          <LanguageSwitch />
          {/* 대전 화면에서는 보이지 않게 자리만 차지해, 사용자 메뉴·한/영 스위치가 메인 화면과 같은 위치에 온다 */}
          {(pathname === '/' || pathname === '/battle') && <BoardButton place="header" />}
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      {/* 모바일 메인 화면의 버그 제보 버튼은 랭킹 아래에 둔다. 데스크톱은 헤더의 버튼이 보인다 */}
      {pathname === '/' && <BoardButton place="bottom" />}
      {/* Vercel 방문자 집계. itch.io 빌드는 Vercel에서 서빙되지 않아 넣지 않는다 */}
      {!IS_ITCH_BUILD && <Analytics />}
    </div>
  );
}

/** 버그 제보 및 문의 게시판으로 가는 버튼. 메인(로비) 화면에서만 보인다 */
function BoardButton({ place }: { place: 'header' | 'bottom' }) {
  const text = useText();

  return (
    <Link to="/board" className={withModifier('board-button', place)}>
      <PixelBubbleIcon />
      {text.board.title}
    </Link>
  );
}

/** 버그 제보 버튼의 픽셀 말풍선 아이콘 (8×8 칸, 각진 픽셀로 그린다) */
function PixelBubbleIcon() {
  return (
    <svg viewBox="0 0 8 8" className="board-button-icon" shapeRendering="crispEdges" aria-hidden>
      <path d="M1 0h6v1h1v4h-1v1H4v1H3v1H2V6H1V5H0V1h1Z" fill="#fff" />
      <path d="M2 2h1v1H2ZM5 2h1v1H5ZM3.5 2h1v1h-1Z" fill="#8f72d6" />
    </svg>
  );
}
