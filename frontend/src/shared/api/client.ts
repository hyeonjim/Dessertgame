/** API 호출 공통 래퍼. 같은 도메인이라 인증 쿠키가 자동으로 함께 전송된다. */

export class ApiError extends Error {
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
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
  });

  const result: unknown = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(response.status, `요청에 실패했습니다. (${response.status})`);
  }
  return result as T;
}
