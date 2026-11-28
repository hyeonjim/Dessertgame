import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { logout, meQueryOptions } from '../api';

/** 오른쪽 상단 사용자 영역: 프로필(카카오 사진, 없으면 닉네임 첫 글자) · 닉네임 · 로그아웃. 로그인하지 않았으면 보이지 않는다. */
export function UserMenu() {
  const { data: me } = useQuery(meQueryOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  if (!me) return null;

  const handleLogout = async () => {
    await logout();
    // 내 정보·내 순위 등 로그인 사용자 기준 데이터를 처음 상태로 되돌리고 다시 불러온다.
    await queryClient.resetQueries();
    void navigate('/');
  };

  return (
    <div className="user-menu">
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
      <button type="button" onClick={handleLogout} className="user-logout">
        로그아웃
      </button>
    </div>
  );
}
