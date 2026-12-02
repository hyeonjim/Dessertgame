/**
 * 실시간 대전 WebSocket 메시지 규격 (/ws/battle).
 * 모든 메시지는 { type, payload } 형태의 JSON이다.
 * 백엔드 schemas/battle.py(받는 쪽)·services/battle_room.py(보내는 쪽)와 맞춘다.
 */

import type { PlayerBoard } from './game';

/** timeout: 시간이 끝남 / overflow: 두 사람 모두 통이 넘침 / leave: 한 명이 나가거나 연결이 끊김 */
export type EndReason = 'timeout' | 'overflow' | 'leave';

/** 방에 못 들어간 이유. 화면 문구는 언어에 맞게 프론트엔드가 고른다. */
export type JoinErrorCode = 'already_in_room' | 'in_other_window' | 'spectators_full';

/** 판이 끝난 뒤 한 자리의 결과 */
export type Outcome = 'win' | 'lose' | 'draw';

/** 방 목록에 보이는 방 상태 */
export type RoomStatus = 'playing' | 'waiting' | 'empty';

/** 0 = 왼쪽 자리, 1 = 오른쪽 자리 */
export type SeatIndex = 0 | 1;

/** 자리마다 하나씩 있는 값. SeatIndex로 꺼낸다. */
export type SeatPair<Value> = [left: Value, right: Value];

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

interface Seat {
  userId: number;
  nickname: string;
  ready: boolean;
}

export interface RoomState {
  roomId: number;
  playing: boolean;
  /** 빈 자리는 null */
  seats: SeatPair<Seat | null>;
}

interface GameStart {
  seed: number;
  /** 몇 ms 뒤에 시작하는지 (카운트다운). 게임 중에 들어온 관전자는 음수(이미 시작한 지 몇 ms)를 받는다. */
  startsInMs: number;
  durationMs: number;
}

export interface GameEnd {
  /** null이면 무승부 */
  winnerSeat: SeatIndex | null;
  scores: SeatPair<number>;
  reason: EndReason;
}

/** 한 자리의 보드와 점수. 선수가 보내면 방의 다른 사람(상대·관전자)에게 전달된다. */
interface BoardState extends PlayerBoard {
  seat: SeatIndex;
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
  | { type: 'room.sit'; payload?: undefined }
  | { type: 'room.ready'; payload: { ready: boolean } }
  | { type: 'game.state'; payload: PlayerBoard }
  | { type: 'chat.send'; payload: { text: string } };

export type ServerMessage =
  | { type: 'lobby.rooms'; payload: { rooms: RoomSummary[] } }
  | { type: 'room.state'; payload: RoomState }
  | { type: 'room.error'; payload: { code: JoinErrorCode } }
  | { type: 'game.start'; payload: GameStart }
  | { type: 'board.state'; payload: BoardState }
  | { type: 'game.end'; payload: GameEnd }
  | { type: 'chat.message'; payload: ChatMessage };
