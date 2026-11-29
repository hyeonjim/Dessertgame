import { Link, Outlet, useLocation } from 'react-router';

import logoImage from '@/assets/logo/dessertgame.webp';
import { UserMenu } from '@/features/auth/components/UserMenu';
import { LanguageSwitch } from '@/features/language/components/LanguageSwitch';
import { useText } from '@/features/language/messages';
import { SoundControls } from '@/features/sound/components/SoundControls';
import { useClickSound } from '@/features/sound/useClickSound';
import { VisitorCount } from '@/features/visits/components/VisitorCount';

/** 모든 페이지가 공유하는 레이아웃: 화면 오른쪽 위 끝 방문자 수, 상단(로고·소리 설정, 사용자 메뉴·한/영 스위치)과 본문 */
/** 소리 버튼을 보여 줄 페이지 (배경음악·효과음이 나오는 곳) */
const SOUND_PAGES = ['/play', '/battle'];

export function App() {
  const { pathname } = useLocation();
  const text = useText();
  useClickSound();

  return (
    <div className="app-shell">
      <VisitorCount />
      <header className="app-header">
        <div className="app-header-title">
          <Link to="/" className="app-logo">
            <img src={logoImage} alt={text.app.logo} className="app-logo-image" />
          </Link>
          {SOUND_PAGES.includes(pathname) && <SoundControls />}
        </div>
        <div className="app-header-actions">
          <UserMenu />
          <LanguageSwitch />
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
