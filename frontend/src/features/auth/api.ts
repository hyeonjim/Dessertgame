import { apiFetch } from '@/shared/api/client';
import type { User } from '@/shared/api/types';

/** 카카오 로그인은 페이지 이동으로 시작한다. (서버가 카카오 인가 페이지로 리다이렉트) */
export const KAKAO_LOGIN_URL = '/api/auth/kakao/login';

export function loginAsGuest(nickname: string) {
  return apiFetch<User>('/auth/guest', { method: 'POST', body: JSON.stringify({ nickname }) });
}

export function logout() {
  return apiFetch<null>('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return apiFetch<User>('/users/me');
}
