import { Link, Outlet } from 'react-router';

import { ServerStatus } from '@/shared/components/ServerStatus';

/** 모든 페이지가 공유하는 레이아웃: 상단 로고, 본문, 하단 서버 상태 */
export function App() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4">
      <header className="py-5">
        <Link to="/lobby" className="text-xl font-bold tracking-tight">
          🎂 Cakegame
        </Link>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="flex justify-end py-4">
        <ServerStatus />
      </footer>
    </div>
  );
}
