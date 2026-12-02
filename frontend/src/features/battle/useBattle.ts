import { useQuery } from '@tanstack/react-query';
import { useEffect, useReducer, useRef, useState } from 'react';

import { meQueryOptions } from '@/features/auth/api';
import { useGameStore } from '@/features/game/store';
import { playEffect } from '@/features/sound/sounds';
import { isApiError } from '@/shared/api/client';
import type {
  ChatMessage,
  ClientMessage,
  GameEnd,
  JoinErrorCode,
  RoomState,
  RoomSummary,
  SeatPair,
  ServerMessage,
} from '@/types/battle';
import type { BoardItem, PlayerBoard, SnapshotRef } from '@/types/game';

import { getBattleTicket } from './api';
import { CLOSE_CODE_UNAUTHORIZED, STATE_SEND_RATE_HZ, battleSocketUrl } from './protocol';

export type Battle = ReturnType<typeof useBattle>;

/** connecting: 연결 중 / open: 연결됨 / unauthorized: 로그인 필요 / closed: 연결 끊김 */
type ConnectionStatus = 'connecting' | 'open' | 'unauthorized' | 'closed';

/** 자리별 보드. 선수는 상대 자리만, 관전자는 두 자리 모두 서버가 보내 준 것으로 채운다. */
type SeatBoards = SeatPair<PlayerBoard>;

/** 이번 판 일정. 서버가 보낸 "몇 ms 뒤"를 받은 순간의 내 컴퓨터 시각 기준으로 바꿔 둔다. */
interface GameSchedule {
  seed: number;
  startsAt: number;
  endsAt: number;
}

interface BattleState {
  connection: ConnectionStatus;
  rooms: RoomSummary[];
  /** 들어가 있는(또는 들어가려는) 방 번호. 방을 나간 뒤 늦게 도착한 방 메시지를 거르는 데 쓴다. */
  roomId: number | null;
  room: RoomState | null;
  roomError: JoinErrorCode | null;
  game: GameSchedule | null;
  boards: SeatBoards;
  /** 판이 끝났을 때 내 보드 모습. 결과 화면에서 멈춘 보드로 보여 준다. */
  myFinalItems: BoardItem[];
  result: GameEnd | null;
  chat: ChatMessage[];
}

/** 서버 메시지 대부분은 그대로 넘기고, 시각·내 보드가 필요한 것만 소켓 쪽에서 채워서 넘긴다. */
type BattleAction =
  | { type: 'connection'; status: ConnectionStatus }
  | { type: 'room.joining'; roomId: number }
  | { type: 'room.left' }
  | { type: 'game.scheduled'; game: GameSchedule }
  | { type: 'game.ended'; result: GameEnd; myFinalItems: BoardItem[] }
  | Exclude<ServerMessage, { type: 'game.start' | 'game.end' }>;

const EMPTY_BOARDS: SeatBoards = [
  { items: [], score: 0, overflowed: false },
  { items: [], score: 0, overflowed: false },
];
/** 채팅은 최근 이만큼만 보관한다. */
const CHAT_HISTORY_LIMIT = 100;

const INITIAL_STATE: BattleState = {
  connection: 'connecting',
  rooms: [],
  roomId: null,
  room: null,
  roomError: null,
  game: null,
  boards: EMPTY_BOARDS,
  myFinalItems: [],
  result: null,
  chat: [],
};

/** 방에서 생긴 상태를 모두 지운 상태 (방을 나가거나 연결이 끊겼을 때) */
function withoutRoom(state: BattleState): BattleState {
  return { ...INITIAL_STATE, connection: state.connection, rooms: state.rooms };
}

function battleReducer(state: BattleState, action: BattleAction): BattleState {
  switch (action.type) {
    case 'connection':
      return action.status === 'open'
        ? { ...state, connection: 'open' }
        : { ...withoutRoom(state), connection: action.status };
    case 'room.joining':
      return { ...withoutRoom(state), roomId: action.roomId };
    case 'room.left':
      return withoutRoom(state);
    case 'lobby.rooms':
      return { ...state, rooms: action.payload.rooms };
    case 'room.state': {
      if (action.payload.roomId !== state.roomId) return state;
      // 새 사람이 들어오면 지난 판 결과와 보드를 지운다. (나간 사람만 있을 때는 결과를 남겨 둔다)
      const previousUserIds = state.room?.seats.map((seat) => seat?.userId) ?? [];
      const someoneJoined = action.payload.seats.some(
        (seat) => seat && !previousUserIds.includes(seat.userId),
      );
      return someoneJoined
        ? {
            ...state,
            room: action.payload,
            boards: EMPTY_BOARDS,
            myFinalItems: [],
            result: null,
          }
        : { ...state, room: action.payload };
    }
    case 'room.error':
      return { ...state, roomId: null, roomError: action.payload.code };
    case 'game.scheduled':
      return { ...state, game: action.game, boards: EMPTY_BOARDS, myFinalItems: [], result: null };
    case 'board.state': {
      const { seat, items, score, overflowed } = action.payload;
      const boards: SeatBoards = [...state.boards];
      boards[seat] = { items, score, overflowed };
      return { ...state, boards };
    }
    case 'game.ended':
      return { ...state, game: null, result: action.result, myFinalItems: action.myFinalItems };
    case 'chat.message':
      return { ...state, chat: [...state.chat, action.payload].slice(-CHAT_HISTORY_LIMIT) };
  }
}

function sendMessage(socket: WebSocket | null, message: ClientMessage) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

/**
 * 대전 WebSocket 연결 하나로 방 목록 → 방 → 대전 → 결과 → 채팅을 모두 관리한다. (메시지 규격: types/battle.ts)
 * snapshotRef는 내 보드(GameCanvas)의 현재 상태를 읽는 함수로, 대전 중 초당 STATE_SEND_RATE_HZ번 보낸다.
 */
export function useBattle(snapshotRef: SnapshotRef) {
  const { data: me } = useQuery(meQueryOptions);
  const socketRef = useRef<WebSocket | null>(null);
  const [state, dispatch] = useReducer(battleReducer, INITIAL_STATE);
  /** 값이 바뀌면 다시 연결한다. */
  const [connectionAttempt, setConnectionAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);
  /** 내 보드가 넘친 판의 시드 */
  const [overflowedSeed, setOverflowedSeed] = useState<number | null>(null);

  useEffect(() => {
    const handleMessage = (message: ServerMessage) => {
      switch (message.type) {
        case 'game.start': {
          // 게임 중에 들어온 관전자(이미 시작한 판)에게는 시작음을 틀지 않는다.
          if (message.payload.startsInMs > 0) playEffect('battleStart');
          const startsAt = Date.now() + message.payload.startsInMs;
          const endsAt = startsAt + message.payload.durationMs;
          dispatch({
            type: 'game.scheduled',
            game: { seed: message.payload.seed, startsAt, endsAt },
          });
          break;
        }
        case 'game.end':
          playEffect('battleEnd');
          // 내 보드(GameCanvas)가 사라지기 전에 마지막 모습을 남겨 둔다.
          dispatch({
            type: 'game.ended',
            result: message.payload,
            myFinalItems: snapshotRef.current?.() ?? [],
          });
          break;
        default:
          dispatch(message);
      }
    };

    /** 접속권을 받는 사이에 페이지를 떠나면 연결하지 않는다. */
    let isCancelled = false;
    let socket: WebSocket | null = null;

    const connect = async () => {
      let ticket: string;
      try {
        ({ ticket } = await getBattleTicket());
      } catch (error) {
        if (isCancelled) return;
        const isUnauthorized = isApiError(error, 401);
        dispatch({ type: 'connection', status: isUnauthorized ? 'unauthorized' : 'closed' });
        return;
      }
      if (isCancelled) return;

      socket = new WebSocket(battleSocketUrl(ticket));
      socketRef.current = socket;
      socket.onopen = () => dispatch({ type: 'connection', status: 'open' });
      socket.onmessage = (event) =>
        handleMessage(JSON.parse(event.data as string) as ServerMessage);
      socket.onclose = (event) => {
        socketRef.current = null;
        const status = event.code === CLOSE_CODE_UNAUTHORIZED ? 'unauthorized' : 'closed';
        dispatch({ type: 'connection', status });
      };
    };
    void connect();

    // 페이지를 떠나면 연결을 끊는다. 일부러 끊는 것이므로 onclose(연결 끊김 표시)는 떼고 닫는다.
    return () => {
      isCancelled = true;
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
      socketRef.current = null;
    };
  }, [connectionAttempt, snapshotRef]);

  const { game } = state;
  const isPlaying = game !== null && now >= game.startsAt;
  const mySeatIndex = state.room?.seats.findIndex((seat) => seat?.userId === me?.id) ?? -1;
  /** 방에 있지만 자리에 앉지 않았으면 관전자 */
  const isSpectator = state.room !== null && mySeatIndex === -1;

  const isOverflowed = isPlaying && overflowedSeed === game.seed;

  // 카운트다운·남은 시간 표시용 시계
  useEffect(() => {
    if (!game) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [game]);

  // 대전 중 내 보드 상태 전송 (관전자는 보내지 않는다)
  useEffect(() => {
    if (!isPlaying || isSpectator) return;
    const timer = setInterval(() => {
      const items = snapshotRef.current?.() ?? [];
      sendMessage(socketRef.current, {
        type: 'game.state',
        payload: { items, score: useGameStore.getState().score, overflowed: isOverflowed },
      });
    }, 1000 / STATE_SEND_RATE_HZ);
    return () => clearInterval(timer);
  }, [isPlaying, isSpectator, isOverflowed, snapshotRef]);

  // 방에 있는 사람 수(선수 + 관전자)는 방 목록에 담겨 온다.
  const roomSummary = state.rooms.find((summary) => summary.id === state.roomId);
  const memberCount = roomSummary ? roomSummary.playerCount + roomSummary.spectatorCount : 0;

  return {
    connection: state.connection,
    rooms: state.rooms,
    room: state.room,
    /** 내 자리 (0 = 왼쪽, 1 = 오른쪽). 방에 없거나 관전 중이면 -1 */
    mySeatIndex,
    isSpectator,
    memberCount,
    /** 채팅에서 내 메시지를 구분하는 데 쓴다 (관전자도 채팅한다) */
    myNickname: me?.nickname ?? null,
    roomError: state.roomError,
    isPlaying,
    /** 내 보드가 넘쳤는지. 그 판이 끝날 때까지 유지된다. */
    isOverflowed,
    markOverflowed: () => setOverflowedSeed(game?.seed ?? null),
    isCountingDown: game !== null && !isPlaying,
    seed: game?.seed ?? 0,
    countdownSeconds: game ? Math.max(0, Math.ceil((game.startsAt - now) / 1000)) : 0,
    /** 남은 시간. 판이 없으면 null */
    remainingMs: game
      ? Math.max(0, Math.min(game.endsAt - game.startsAt, game.endsAt - now))
      : null,
    boards: state.boards,
    myFinalItems: state.myFinalItems,
    result: state.result,
    chat: state.chat,
    joinRoom: (roomId: number) => {
      dispatch({ type: 'room.joining', roomId });
      sendMessage(socketRef.current, { type: 'room.join', payload: { roomId } });
    },
    leaveRoom: () => {
      sendMessage(socketRef.current, { type: 'room.leave' });
      dispatch({ type: 'room.left' });
    },
    sit: () => sendMessage(socketRef.current, { type: 'room.sit' }),
    setReady: (ready: boolean) =>
      sendMessage(socketRef.current, { type: 'room.ready', payload: { ready } }),
    sendChat: (text: string) =>
      sendMessage(socketRef.current, { type: 'chat.send', payload: { text } }),
    reconnect: () => {
      dispatch({ type: 'connection', status: 'connecting' });
      setConnectionAttempt((attempt) => attempt + 1);
    },
  };
}
