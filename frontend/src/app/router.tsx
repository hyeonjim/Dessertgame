import { createBrowserRouter } from 'react-router';

import { App } from '@/app/App';
import { BattlePage } from '@/pages/BattlePage';
import { LobbyPage } from '@/pages/LobbyPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlayPage } from '@/pages/PlayPage';
import { RankingPage } from '@/pages/RankingPage';

// 로그인이 필요한 페이지 보호는 3단계(인증)에서 추가한다.
export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: '/', element: <LoginPage /> },
      { path: '/lobby', element: <LobbyPage /> },
      { path: '/play', element: <PlayPage /> },
      { path: '/battle', element: <BattlePage /> },
      { path: '/ranking', element: <RankingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
