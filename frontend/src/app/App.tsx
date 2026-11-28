import { Link, Outlet } from 'react-router';

import logoImage from '@/assets/logo/dessertgame.webp';
import { UserMenu } from '@/features/auth/components/UserMenu';

/** 모든 페이지가 공유하는 레이아웃: 상단(로고, 사용자 메뉴)과 본문 */
export function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="app-logo">
          <img src={logoImage} alt="디저트게임" className="app-logo-image" />
        </Link>
        <UserMenu />
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
