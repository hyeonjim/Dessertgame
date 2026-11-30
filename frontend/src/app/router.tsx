import { createBrowserRouter } from 'react-router';

import { App } from '@/app/App';
import { BattlePage } from '@/pages/BattlePage';
import { BoardPage } from '@/pages/BoardPage';
import { LobbyPage } from '@/pages/LobbyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlayPage } from '@/pages/PlayPage';
import { RankingPage } from '@/pages/RankingPage';

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: '/', element: <LobbyPage /> },
      { path: '/play', element: <PlayPage /> },
      { path: '/battle', element: <BattlePage /> },
      { path: '/ranking', element: <RankingPage /> },
      { path: '/board', element: <BoardPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
