import { useEffect, useRef, useState, type RefObject } from 'react';

import type { BoardItem } from '@/features/game/engine/board';
import { useGameStore } from '@/features/game/store';

import {
  BATTLE_DURATION_SECONDS,
  STATE_SEND_RATE_HZ,
  battleSocketUrl,
  type ClientMessage,
  type ServerMessage,
} from './protocol';

type MatchFound = Extract<ServerMessage, { type: 'match.found' }>['payload'];
type MatchEnd = Extract<ServerMessage, { type: 'match.end' }>['payload'];

/** idle: 대기 / queueing: 매칭 중 / matched: 카운트다운·대전 / ended: 결과 / error: 연결 실패 */
export type BattlePhase = 'idle' | 'queueing' | 'matched' | 'ended' | 'error';

interface OpponentBoard {
  items: BoardItem[];
  score: number;
}

const EMPTY_OPPONENT: OpponentBoard = { items: [], score: 0 };

/**
 * 대전 WebSocket 연결과 진행 상태를 관리한다. (규격: protocol.ts)
 * snapshotRef는 내 보드(GameCanvas)의 현재 상태를 읽는 함수로, 대전 중 초당 STATE_SEND_RATE_HZ번 보낸다.
 */
export function useBattle(snapshotRef: RefObject<(() => BoardItem[]) | null>) {
  const socketRef = useRef<WebSocket | null>(null);
  const [phase, setPhase] = useState<BattlePhase>('idle');
  const [match, setMatch] = useState<MatchFound | null>(null);
  const [opponent, setOpponent] = useState<OpponentBoard>(EMPTY_OPPONENT);
  const [result, setResult] = useState<MatchEnd | null>(null);
  const [now, setNow] = useState(Date.now);
  const gameStatus = useGameStore((state) => state.status);

  const send = (message: ClientMessage) => socketRef.current?.send(JSON.stringify(message));

  /** 우리가 일부러 끊을 때는 연결 실패로 보지 않도록 onclose를 떼고 닫는다. */
  const closeSocket = () => {
    if (!socketRef.current) return;
    socketRef.current.onclose = null;
    socketRef.current.close();
    socketRef.current = null;
  };

  const handleMessage = (message: ServerMessage) => {
    switch (message.type) {
      case 'match.found':
        setMatch(message.payload);
        setPhase('matched');
        break;
      case 'opponent.state':
        setOpponent(message.payload);
        break;
      case 'match.end':
        setResult(message.payload);
        setPhase('ended');
        closeSocket();
        break;
      case 'ping':
        send({ type: 'pong' });
        break;
    }
  };

  const joinQueue = () => {
    closeSocket();
    setMatch(null);
    setOpponent(EMPTY_OPPONENT);
    setResult(null);
    setPhase('queueing');

    const socket = new WebSocket(battleSocketUrl());
    socketRef.current = socket;
    socket.onopen = () => send({ type: 'queue.join' });
    socket.onmessage = (event) => handleMessage(JSON.parse(event.data as string) as ServerMessage);
    socket.onclose = () => {
      socketRef.current = null;
      setPhase('error');
    };
  };

  const leaveQueue = () => {
    send({ type: 'queue.leave' });
    closeSocket();
    setPhase('idle');
  };

  const startsAt = match ? Date.parse(match.startsAt) : 0;
  const isPlaying = phase === 'matched' && now >= startsAt;

  // 카운트다운·남은 시간 표시용 시계
  useEffect(() => {
    if (phase !== 'matched') return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [phase]);

  // 대전 중 내 보드 상태 전송
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      const items = snapshotRef.current?.() ?? [];
      send({ type: 'game.state', payload: { items, score: useGameStore.getState().score } });
    }, 1000 / STATE_SEND_RATE_HZ);
    return () => clearInterval(timer);
  }, [isPlaying, snapshotRef]);

  // 내 보드가 넘치면 알린다. 직전 판의 'over'가 남아 있을 수 있어 효과 실행 시점의 최신 값을 다시 읽는다.
  useEffect(() => {
    if (isPlaying && useGameStore.getState().status === 'over') {
      send({ type: 'game.over', payload: { score: useGameStore.getState().score } });
    }
  }, [isPlaying, gameStatus]);

  // 페이지를 떠나면 연결을 끊는다.
  useEffect(() => closeSocket, []);

  return {
    phase,
    isPlaying,
    opponentNickname: match?.opponent.nickname ?? null,
    seed: match?.seed ?? 0,
    countdownSeconds: Math.max(0, Math.ceil((startsAt - now) / 1000)),
    remainingSeconds: isPlaying
      ? Math.max(0, Math.ceil((startsAt + BATTLE_DURATION_SECONDS * 1000 - now) / 1000))
      : BATTLE_DURATION_SECONDS,
    opponent,
    result,
    joinQueue,
    leaveQueue,
  };
}
