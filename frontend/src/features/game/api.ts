import { apiFetch } from '@/shared/api/client';

/** 게임 시작을 서버에 알리고 이번 판의 id를 받는다. */
export function startGame() {
  return apiFetch<{ gameId: string }>('/games', { method: 'POST' });
}

/** 게임 종료 점수를 제출한다. 최고 점수를 넘으면 랭킹에 반영된다. */
export function finishGame(gameId: string, score: number, maxStage: number) {
  return apiFetch<null>(`/games/${gameId}/finish`, {
    method: 'POST',
    body: JSON.stringify({ score, maxStage }),
  });
}
