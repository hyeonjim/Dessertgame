import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { useText } from '@/features/language/messages';

import { logout, meQueryOptions } from '../api';

import { ProfileModal } from './ProfileModal';

/**
 * 오른쪽 상단 사용자 영역: 닉네임 · 프로필 변경 · 로그아웃. 로그인하지 않았으면 보이지 않는다.
 * 프로필 변경 버튼을 누르면 닉네임 변경·멀티플레이 전적 창이 열린다.
 */
export function UserMenu() {
  const { data: me } = useQuery(meQueryOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const text = useText();
  const [profileOpen, setProfileOpen] = useState(false);

  if (!me) return null;

  const openProfile = () => {
    // 대전이 끝나 승패가 바뀌었을 수 있으니 최신 정보를 다시 불러온다.
    void queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
    setProfileOpen(true);
  };

  /** 로그아웃·탈퇴 뒤에 로그인하지 않은 상태의 로비로 돌아간다. */
  const leaveAccount = async () => {
    setProfileOpen(false);
    // 내 정보·내 순위 등 로그인 사용자 기준 데이터를 처음 상태로 되돌리고 다시 불러온다.
    await queryClient.resetQueries();
    void navigate('/');
  };

  const handleLogout = async () => {
    await logout();
    await leaveAccount();
  };

  return (
    <div className="user-menu">
      <span className="user-nickname">{me.nickname}</span>
      <button
        type="button"
        onClick={openProfile}
        className="jelly-button jelly-button--profile"
        aria-label={text.profile.title}
        title={text.profile.title}
      >
        {/* 사람 + 연필 */}
        <JellyIcon name="profile" colors={PROFILE_COLORS}>
          <circle cx="21" cy="19" r="5" fill="#5f9bd6" />
          <path d="M12.5 34c0-5 3.8-8 8.5-8s6 1.2 7 2.5" fill="#5f9bd6" />
          <path d="M27 33.5l7.5-7.5 3 3-7.5 7.5h-3z" fill="#fff" />
        </JellyIcon>
      </button>
      <button
        type="button"
        onClick={handleLogout}
        className="jelly-button jelly-button--logout"
        aria-label={text.profile.logout}
        title={text.profile.logout}
      >
        {/* 오른쪽 화살표 */}
        <JellyIcon name="logout" colors={LOGOUT_COLORS}>
          <path d="M13.5 20.5h10.5v-6l11 9.5-11 9.5v-6H13.5Z" fill="#e57d87" />
          <path
            d="M15 22h10.5v-4"
            fill="none"
            stroke="#f8b4ba"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </JellyIcon>
      </button>
      <ProfileModal
        me={me}
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onDeleted={() => void leaveAccount()}
      />
    </div>
  );
}

interface JellyColors {
  /** 바깥 테두리 면 (위, 아래) */
  rim: [string, string];
  rimStroke: string;
  /** 안쪽 면 (위, 아래) */
  face: [string, string];
  faceStroke: string;
  glossOpacity: number;
  figureStroke: string;
}

/** 프로필 변경: 연한 하늘색 */
const PROFILE_COLORS: JellyColors = {
  rim: ['#fafcff', '#ebf4fe'],
  rimStroke: '#b3d3f2',
  face: ['#f0f7ff', '#d9e9fb'],
  faceStroke: '#aecff0',
  glossOpacity: 0.45,
  figureStroke: '#3f78b3',
};

/** 로그아웃: 연분홍 */
const LOGOUT_COLORS: JellyColors = {
  rim: ['#ffeaea', '#ffc6c9'],
  rimStroke: '#ee8f97',
  face: ['#ffbcbc', '#f78e95'],
  faceStroke: '#ec8690',
  glossOpacity: 0.35,
  figureStroke: '#d06b76',
};

interface JellyIconProps {
  /** 그라데이션 id를 버튼마다 다르게 만드는 이름 */
  name: string;
  colors: JellyColors;
  /** 가운데 그림 */
  children: ReactNode;
}

/** 게임 버튼 느낌의 사각 젤리 버튼 그림: 밝은 테두리 + 그라데이션 면 + 광택 */
function JellyIcon({ name, colors, children }: JellyIconProps) {
  return (
    <svg viewBox="0 0 48 48" className="jelly-button-icon" aria-hidden>
      <defs>
        {(['rim', 'face'] as const).map((part) => (
          <linearGradient key={part} id={`${name}-${part}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={colors[part][0]} />
            <stop offset="1" stopColor={colors[part][1]} />
          </linearGradient>
        ))}
      </defs>
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="13"
        fill={`url(#${name}-rim)`}
        stroke={colors.rimStroke}
        strokeWidth="2"
      />
      <rect
        x="7.5"
        y="7.5"
        width="33"
        height="33"
        rx="9"
        fill={`url(#${name}-face)`}
        stroke={colors.faceStroke}
        strokeWidth="1.2"
      />
      {/* 윗면 광택과 왼쪽 위 반짝임 */}
      <path
        d="M10 15c0-3.3 2.2-5 5-5h18c2.4 0 4 1 4.6 2.6C31 11.5 18 12 10 15Z"
        fill="#fff"
        opacity={colors.glossOpacity}
      />
      <ellipse
        cx="7.5"
        cy="7.5"
        rx="2.6"
        ry="1.7"
        transform="rotate(-40 7.5 7.5)"
        fill="#fff"
        opacity="0.9"
      />
      <g
        stroke={colors.figureStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
        className="jelly-button-figure"
      >
        {children}
      </g>
    </svg>
  );
}
