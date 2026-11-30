import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';
import { setAccessToken } from '@/shared/api/token';
import { IS_ITCH_BUILD } from '@/shared/config/itch';
import type { User } from '@/types/api';
import type { Language } from '@/types/common';

/** 카카오 로그인은 페이지 이동으로 시작한다. (서버가 카카오 인가 페이지로 리다이렉트) */
export const KAKAO_LOGIN_URL = '/api/auth/kakao/login';

/** 내 정보 조회. 실패하면(로그인 안 함) 다시 시도하지 않는다. 로그인하면 이 쿼리 값을 채워 로그인 상태로 만든다. */
export const meQueryOptions = queryOptions({
  queryKey: ['me'],
  queryFn: () => apiFetch<User>('/users/me'),
  retry: false,
});

/** 비회원 닉네임 입력 칸에 미리 채울 랜덤 닉네임 */
export function suggestGuestNickname(language: Language) {
  return apiFetch<{ nickname: string }>(`/auth/guest/nickname?language=${language}`);
}

/**
 * 비회원 로그인. 닉네임을 정하지 않으면 서버가 이 언어로 랜덤하게 정한다.
 * 이미 있는 비회원의 닉네임이면 409 오류가 나고, continueExisting을 켜서 보내면 그 기록을 이어서 쓴다.
 * 카카오 회원이나 관리자의 닉네임이면 403 오류가 난다.
 * itch.io 빌드는 쿠키를 쓸 수 없어 토큰을 받아 저장한다.
 */
export async function loginAsGuest(body: {
  language: Language;
  nickname?: string;
  continueExisting?: boolean;
}): Promise<User> {
  if (!IS_ITCH_BUILD) {
    return apiFetch<User>('/auth/guest', { method: 'POST', body });
  }
  const { accessToken, user } = await apiFetch<{ accessToken: string; user: User }>(
    '/auth/guest/token',
    { method: 'POST', body },
  );
  setAccessToken(accessToken);
  return user;
}

export async function logout() {
  if (IS_ITCH_BUILD) {
    setAccessToken(null);
    return null;
  }
  return apiFetch<null>('/auth/logout', { method: 'POST' });
}

/** 닉네임 변경. 이미 쓰는 닉네임이면 409 오류가 난다. */
export function updateNickname(nickname: string) {
  return apiFetch<User>('/users/me', { method: 'PATCH', body: { nickname } });
}

/** 탈퇴. 내 기록이 모두 지워지고 로그아웃된다. */
export async function deleteAccount() {
  const result = await apiFetch<null>('/users/me', { method: 'DELETE' });
  setAccessToken(null);
  return result;
}
