/**
 * itch.io 빌드에서 쓰는 로그인 토큰 저장소.
 * 웹 사이트는 HttpOnly 쿠키를 쓰므로 이 저장소를 쓰지 않는다.
 *
 * localStorage는 스크립트로 읽을 수 있어 XSS에 노출될 수 있다. itch.io 빌드는 비회원
 * 계정만 만들 수 있어 피해 범위가 작고, iframe 안에서는 쿠키를 쓸 수 없어 이 방식을 택했다.
 * iframe에서는 브라우저 설정에 따라 localStorage 접근이 막힐 수 있어, 그때는 메모리에만 둔다.
 */
const STORAGE_KEY = 'dessertgame:access-token';

let memoryToken: string | null = null;

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setAccessToken(token: string | null): void {
  memoryToken = token;
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장이 막힌 환경이면 메모리 값만 쓴다. (새로고침하면 로그아웃된다)
  }
}
