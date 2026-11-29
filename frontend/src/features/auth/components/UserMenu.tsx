import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useText } from '@/features/language/messages';

import { logout, meQueryOptions } from '../api';

import { ProfileModal } from './ProfileModal';

/**
 * 오른쪽 상단 사용자 영역: 프로필(카카오 사진, 없으면 닉네임 첫 글자) · 닉네임 · 로그아웃. 로그인하지 않았으면 보이지 않는다.
 * 프로필을 누르면 닉네임 변경·멀티플레이 전적 창이 열린다.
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

  const handleLogout = async () => {
    await logout();
    // 내 정보·내 순위 등 로그인 사용자 기준 데이터를 처음 상태로 되돌리고 다시 불러온다.
    await queryClient.resetQueries();
    void navigate('/');
  };

  return (
    <div className="user-menu">
      <button
        type="button"
        onClick={openProfile}
        className="user-profile-button"
        title={text.profile.title}
      >
        {me.profileImageUrl ? (
          <img
            src={me.profileImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="user-avatar user-avatar-image"
          />
        ) : (
          <span className="user-avatar" aria-hidden>
            {me.nickname.slice(0, 1)}
          </span>
        )}
        <span className="user-nickname">{me.nickname}</span>
      </button>
      <button
        type="button"
        onClick={handleLogout}
        className="user-logout"
        aria-label={text.profile.logout}
        title={text.profile.logout}
      >
        {/* 게임 버튼 느낌의 연분홍 사각 젤리 버튼: 밝은 테두리 + 그라데이션 면 + 광택 + 굵은 화살표 */}
        <svg viewBox="0 0 48 48" className="user-logout-icon" aria-hidden="true">
          <defs>
            <linearGradient id="user-logout-rim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffeaea" />
              <stop offset="1" stopColor="#ffc6c9" />
            </linearGradient>
            <linearGradient id="user-logout-face" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffbcbc" />
              <stop offset="1" stopColor="#f78e95" />
            </linearGradient>
          </defs>
          <rect
            x="2"
            y="2"
            width="44"
            height="44"
            rx="13"
            fill="url(#user-logout-rim)"
            stroke="#ee8f97"
            strokeWidth="2"
          />
          <rect
            x="7.5"
            y="7.5"
            width="33"
            height="33"
            rx="9"
            fill="url(#user-logout-face)"
            stroke="#ec8690"
            strokeWidth="1.2"
          />
          {/* 윗면 광택과 왼쪽 위 반짝임 */}
          <path
            d="M10 15c0-3.3 2.2-5 5-5h18c2.4 0 4 1 4.6 2.6C31 11.5 18 12 10 15Z"
            fill="#fff"
            opacity="0.35"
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
          <g className="user-logout-arrow">
            <path
              d="M13.5 20.5h10.5v-6l11 9.5-11 9.5v-6H13.5Z"
              fill="#d9606b"
              stroke="#b9505b"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M15 22h10.5v-4"
              fill="none"
              stroke="#f29aa2"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </button>
      <ProfileModal me={me} open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
