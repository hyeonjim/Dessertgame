/**
 * 실시간 대전 WebSocket 메시지 규격 (/ws/battle).
 * 모든 메시지는 { type, payload } 형태의 JSON이다.
 * 백엔드 schemas/battle.py(받는 쪽)·services/battle_room.py(보내는 쪽)와 맞춘다.
 */

import type { BoardItem } from '@/features/game/engine/board';

/** timeout: 시간이 끝남 / leave: 한 명이 나가거나 연결이 끊김 */
export type EndReason = 'timeout' | 'leave';

/** 방에 못 들어간 이유. 화면 문구는 언어에 맞게 프론트엔드가 고른다. */
export type JoinErrorCode = 'already_in_room' | 'in_other_window' | 'spectators_full';

/** message: 사용자가 보낸 채팅 / join·leave: 입장·퇴장 알림 (text는 빈 문자열) */
export type ChatKind = 'message' | 'join' | 'leave';

export interface RoomSummary {
  id: number;
  playerCount: number;
  playing: boolean;
  spectatorCount: number;
  /** 자리 순서대로 닉네임. 빈 자리는 null */
  nicknames: (string | null)[];
}

export interface Seat {
  userId: number;
  nickname: string;
  ready: boolean;
}

/** seats[0] = 왼쪽, seats[1] = 오른쪽. 빈 자리는 null */
export interface RoomState {
  roomId: number;
  playing: boolean;
  seats: [Seat | null, Seat | null];
}

export interface GameStart {
  seed: number;
  /** 몇 ms 뒤에 시작하는지 (카운트다운). 게임 중에 들어온 관전자는 음수(이미 시작한 지 몇 ms)를 받는다. */
  startsInMs: number;
  durationMs: number;
}

export interface GameEnd {
  /** null이면 무승부 */
  winnerSeat: 0 | 1 | null;
  scores: [number, number];
  reason: EndReason;
}

/** 한 자리의 보드와 점수. 선수가 보내면 방의 다른 사람(상대·관전자)에게 전달된다. */
export interface BoardState {
  seat: 0 | 1;
  items: BoardItem[];
  score: number;
}

export interface ChatMessage {
  kind: ChatKind;
  /** 보낸 사람. 입장·퇴장 알림이면 들어오거나 나간 사람 */
  nickname: string;
  text: string;
  sentAt: string;
}

export type ClientMessage =
  | { type: 'room.join'; payload: { roomId: number } }
  | { type: 'room.leave'; payload?: undefined }
  | { type: 'room.ready'; payload: { ready: boolean } }
  | { type: 'game.state'; payload: { items: BoardItem[]; score: number } }
  | { type: 'chat.send'; payload: { text: string } };

export type ServerMessage =
  | { type: 'lobby.rooms'; payload: { rooms: RoomSummary[] } }
  | { type: 'room.state'; payload: RoomState }
  | { type: 'room.error'; payload: { code: JoinErrorCode } }
  | { type: 'game.start'; payload: GameStart }
  | { type: 'board.state'; payload: BoardState }
  | { type: 'game.end'; payload: GameEnd }
  | { type: 'chat.message'; payload: ChatMessage };

/** 대전 시간. 판이 시작되기 전 타이머에 보여 준다. (실제 시간은 서버가 game.start로 보낸다: battle_room.py) */
export const BATTLE_DURATION_SECONDS = 300;
/** 방 하나의 자리 수 */
export const SEAT_COUNT = 2;
/** 채팅 한 번에 보낼 수 있는 글자 수 */
export const CHAT_MAX_LENGTH = 100;
/** 내 보드 상태를 보내는 횟수 (초당) */
export const STATE_SEND_RATE_HZ = 10;
/** 로그인하지 않았을 때 서버가 연결을 닫는 코드 */
export const CLOSE_CODE_UNAUTHORIZED = 4401;

/**
 * 운영에서는 백엔드(Render)에 직접 연결한다. Vercel의 rewrite는 WebSocket을 넘겨주지 못한다.
 * 로컬은 vite.config.ts의 '/ws' 프록시가 백엔드로 넘겨준다.
 */
const PRODUCTION_SOCKET_ORIGIN = 'wss://dessertgame-moon.onrender.com';

/** ticket: POST /api/auth/battle-ticket 으로 받은 접속권. 도메인이 달라 로그인 쿠키 대신 쓴다. */
export function battleSocketUrl(ticket: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const origin = import.meta.env.PROD
    ? PRODUCTION_SOCKET_ORIGIN
    : `${protocol}//${window.location.host}`;
  return `${origin}/ws/battle?ticket=${encodeURIComponent(ticket)}`;
}
