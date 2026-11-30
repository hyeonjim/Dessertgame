import { createBrowserRouter, createHashRouter } from 'react-router';

import { App } from '@/app/App';
import { BattlePage } from '@/pages/BattlePage';
import { BoardPage } from '@/pages/BoardPage';
import { LobbyPage } from '@/pages/LobbyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlayPage } from '@/pages/PlayPage';
import { RankingPage } from '@/pages/RankingPage';
import { IS_ITCH_BUILD } from '@/shared/config/itch';

// itch.io는 서브 경로의 index.html 하나로 서빙해서 주소 경로를 쓸 수 없다. (#/play 형태로 이동)
const createRouter = IS_ITCH_BUILD ? createHashRouter : createBrowserRouter;

export const router = createRouter([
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
