import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import multiplayButtonImage from '@/assets/buttons/multiplay.webp';
import startButtonImage from '@/assets/buttons/start.webp';
import trophyImage from '@/assets/ranking/trophy.webp';
import { meQueryOptions } from '@/features/auth/api';
import { LoginModal } from '@/features/auth/components/LoginModal';
import { RankingTable } from '@/features/ranking/components/RankingTable';

const MENUS = [
  { path: '/play', title: '혼자 하기', image: startButtonImage },
  { path: '/battle', title: '1:1 대전', image: multiplayButtonImage },
] as const;

/** 로비에 보여 줄 랭킹 인원 */
const LOBBY_RANKING_LIMIT = 10;

/** 로비. 게임 메뉴와 랭킹을 보여 주고, 로그인하지 않았으면 메뉴를 누를 때 로그인 모달을 띄운다. */
export function LobbyPage() {
  const navigate = useNavigate();
  const { data: me } = useQuery(meQueryOptions);
  /** 로그인 후 이동할 경로. 값이 있으면 로그인 모달이 열린다. */
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const openMenu = (path: string) => (me ? navigate(path) : setPendingPath(path));

  return (
    <section className="lobby">
      <div className="lobby-background" aria-hidden />
      <div className="lobby-menu">
        {MENUS.map((menu) => (
          <button
            key={menu.path}
            type="button"
            onClick={() => openMenu(menu.path)}
            className="lobby-menu-item"
          >
            <img src={menu.image} alt={menu.title} className="lobby-menu-image" />
          </button>
        ))}
      </div>

      <div className="lobby-ranking">
        <div className="page-header">
          <h2 className="lobby-menu-title ranking-title">
            <img src={trophyImage} alt="" className="ranking-trophy" />
            랭킹
          </h2>
          <Link to="/ranking" className="ranking-more-link">
            전체 랭킹
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ranking-more-icon"
              aria-hidden="true"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>
        </div>
        <RankingTable limit={LOBBY_RANKING_LIMIT} />
      </div>

      <LoginModal
        open={pendingPath !== null}
        onClose={() => setPendingPath(null)}
        onLoggedIn={() => pendingPath && navigate(pendingPath)}
      />
    </section>
  );
}
