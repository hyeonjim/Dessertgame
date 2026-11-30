/**
 * API 호출 공통 래퍼.
 * 웹 사이트는 같은 도메인이라 인증 쿠키가 자동으로 함께 전송된다.
 * itch.io 빌드는 백엔드를 직접 부르고, 토큰을 Authorization 헤더로 보낸다. (shared/config/itch.ts)
 */

import { API_ORIGIN, IS_ITCH_BUILD } from '@/shared/config/itch';

import { getAccessToken } from './token';

/** error가 이 상태 코드의 API 오류인지 */
export function isApiError(error: unknown, status: number) {
  return error instanceof ApiError && error.status === status;
}

class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'POST' | 'PATCH' | 'DELETE';
  /** JSON으로 바꿔 보낼 값 */
  body?: object;
}

export async function apiFetch<T>(path: string, { method, body }: RequestOptions = {}): Promise<T> {
  const token = IS_ITCH_BUILD ? getAccessToken() : null;
  const response = await fetch(`${API_ORIGIN}/api${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body && JSON.stringify(body),
  });

  const result: unknown = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(response.status, `요청에 실패했습니다. (${response.status})`);
  }
  return result as T;
}
