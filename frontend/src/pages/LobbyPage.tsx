import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import multiplayButtonImage from '@/assets/buttons/multiplay.webp';
import startButtonImage from '@/assets/buttons/start.webp';
import trophyImage from '@/assets/ranking/trophy.webp';
import gameplayPreviewVideo from '@/assets/videos/gameplay-preview.mp4';
import { meQueryOptions } from '@/features/auth/api';
import { LoginModal } from '@/features/auth/components/LoginModal';
import { HowToPlay } from '@/features/game/components/HowToPlay';
import { useText } from '@/features/language/messages';
import { PatchNotes } from '@/features/patch-notes/components/PatchNotes';
import { RankingTable } from '@/features/ranking/components/RankingTable';
import { RankingToast } from '@/features/ranking/components/RankingToast';
import { Icon } from '@/shared/components/Icon';

const MENUS = [
  { path: '/play', titleKey: 'singlePlay', image: startButtonImage },
  { path: '/battle', titleKey: 'battle', image: multiplayButtonImage },
] as const;

/** 로비에 보여 줄 랭킹 인원 */
const LOBBY_RANKING_LIMIT = 20;

/** 로비. 게임 메뉴와 랭킹을 보여 주고, 로그인하지 않았으면 메뉴를 누를 때 로그인 모달을 띄운다. */
export function LobbyPage() {
  const navigate = useNavigate();
  const { data: me } = useQuery(meQueryOptions);
  const text = useText();
  /** 로그인 후 이동할 경로. 값이 있으면 로그인 모달이 열린다. */
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const openMenu = (path: string) => (me ? navigate(path) : setPendingPath(path));

  return (
    <section className="lobby">
      <div className="lobby-background" aria-hidden />
      <div className="lobby-preview">
        <video
          src={gameplayPreviewVideo}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden
          className="lobby-preview-video"
        />
        {/* 패치노트 버튼과 게임 방법. 모바일은 영상 위에 버튼 두 개로, 그보다 넓으면 영상 오른쪽에 둔다 */}
        <div className="lobby-intro-area">
          <PatchNotes />
          <HowToPlay />
        </div>
      </div>
      <div className="lobby-menu">
        {MENUS.map((menu) => (
          <button
            key={menu.path}
            type="button"
            onClick={() => openMenu(menu.path)}
            className="lobby-menu-item"
          >
            <img src={menu.image} alt={text.lobby[menu.titleKey]} className="lobby-menu-image" />
          </button>
        ))}
      </div>

      <div className="lobby-ranking">
        <div className="lobby-ranking-header">
          <h2 className="ranking-title">
            <img src={trophyImage} alt="" className="ranking-trophy" />
            {text.lobby.ranking}
          </h2>
          <Link to="/ranking" className="ranking-more-link">
            {text.lobby.allRankings}
            <Icon className="ranking-more-icon">
              <path d="m9 6 6 6-6 6" strokeWidth="2.5" />
            </Icon>
          </Link>
        </div>
        <RankingTable limit={LOBBY_RANKING_LIMIT} />
      </div>

      <RankingToast />

      <LoginModal
        open={pendingPath !== null}
        onClose={() => setPendingPath(null)}
        onLoggedIn={() => pendingPath && navigate(pendingPath)}
      />
    </section>
  );
}
