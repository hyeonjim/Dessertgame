import { queryOptions } from '@tanstack/react-query';

import type { Language } from '@/features/language/store';
import { apiFetch } from '@/shared/api/client';
import type { User } from '@/shared/api/types';

/** 카카오 로그인은 페이지 이동으로 시작한다. (서버가 카카오 인가 페이지로 리다이렉트) */
export const KAKAO_LOGIN_URL = '/api/auth/kakao/login';

/** 내 정보 조회. 실패하면(로그인 안 함) 다시 시도하지 않는다. 로그인하면 이 쿼리 값을 채워 로그인 상태로 만든다. */
export const meQueryOptions = queryOptions({
  queryKey: ['me'],
  queryFn: () => getMe(),
  retry: false,
});

/** 비회원 로그인. 닉네임은 서버가 이 언어로 랜덤하게 정한다. */
export function loginAsGuest(language: Language) {
  return apiFetch<User>('/auth/guest', { method: 'POST', body: JSON.stringify({ language }) });
}

export function logout() {
  return apiFetch<null>('/auth/logout', { method: 'POST' });
}

/** 닉네임 변경 */
export function updateNickname(nickname: string) {
  return apiFetch<User>('/users/me', { method: 'PATCH', body: JSON.stringify({ nickname }) });
}

/** 탈퇴. 내 기록이 모두 지워지고 로그아웃된다. */
export function deleteAccount() {
  return apiFetch<null>('/users/me', { method: 'DELETE' });
}

export function getMe() {
  return apiFetch<User>('/users/me');
}
