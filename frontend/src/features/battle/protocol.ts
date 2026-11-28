/**
 * 실시간 대전 WebSocket 메시지 규격 (/ws/battle).
 * 모든 메시지는 { type, payload } 형태의 JSON이다. 백엔드 battle_ws.py 와 맞춘다.
 */

/** 보드 위 아이템 하나: [단계, x, y, 각도(rad)] */
export type BoardItem = [level: number, x: number, y: number, angle: number];

export type EndReason = 'overflow' | 'timeout' | 'disconnect';

export type ClientMessage =
  | { type: 'queue.join'; payload?: undefined }
  | { type: 'queue.leave'; payload?: undefined }
  | { type: 'game.state'; payload: { items: BoardItem[]; score: number } }
  | { type: 'game.over'; payload: { score: number } }
  | { type: 'pong'; payload?: undefined };

export type ServerMessage =
  | {
      type: 'match.found';
      payload: { matchId: string; opponent: { nickname: string }; seed: number; startsAt: string };
    }
  | { type: 'opponent.state'; payload: { items: BoardItem[]; score: number } }
  | {
      type: 'match.end';
      payload: {
        winner: 'me' | 'opponent' | 'draw';
        myScore: number;
        opponentScore: number;
        reason: EndReason;
      };
    }
  | { type: 'ping'; payload?: undefined };

/** 대전 규칙 상수 */
export const BATTLE_COUNTDOWN_SECONDS = 3;
export const BATTLE_DURATION_SECONDS = 120;
/** 내 보드 상태를 보내는 횟수 (초당) */
export const STATE_SEND_RATE_HZ = 10;

export function battleSocketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/battle`;
}
