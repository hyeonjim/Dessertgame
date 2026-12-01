import { useText } from '@/features/language/messages';
import { withModifier } from '@/shared/utils/className';
import type { JoinErrorCode, RoomStatus, RoomSummary } from '@/types/battle';

import { SEAT_COUNT } from '../protocol';

import { CrossedSwordsIcon } from './CrossedSwordsIcon';

function roomStatus(room: RoomSummary): RoomStatus {
  if (room.playing) return 'playing';
  return room.playerCount > 0 ? 'waiting' : 'empty';
}

interface RoomListProps {
  rooms: RoomSummary[];
  /** 방에 못 들어갔을 때 서버가 알려 준 이유 */
  error: JoinErrorCode | null;
  onJoin: (roomId: number) => void;
}

/**
 * 대전 첫 화면: 방 10개와 인원·상태. 방을 누르면 페이지 이동 없이 대전 방 화면으로 바뀐다.
 * 자리가 다 찼거나 게임 중인 방을 누르면 관전자로 들어간다.
 * 게임 UI 느낌: 보라 테두리 창(제목줄 + 연보라 본문), 자리마다 닉네임(빈 자리는 Player 1·2), 상태 알약.
 */
export function RoomList({ rooms, error, onJoin }: RoomListProps) {
  const text = useText();

  return (
    <section className="room-lobby">
      <div className="play-background play-background--battle" aria-hidden />
      <header className="room-lobby-header">
        <h1 className="room-lobby-title">
          <CrossedSwordsIcon />
          {text.roomList.title}
          <CrossedSwordsIcon />
        </h1>
        <p className="room-lobby-hint">{text.roomList.hint}</p>
      </header>
      {error && <p className="room-lobby-error">{text.roomList.joinError[error]}</p>}
      <ul className="room-list">
        {rooms.map((room) => {
          const status = roomStatus(room);
          return (
            <li key={room.id}>
              <button
                type="button"
                onClick={() => onJoin(room.id)}
                className="game-window room-card"
              >
                <span className="game-window-bar room-card-bar">
                  <span className="room-card-name">{text.roomList.roomName(room.id)}</span>
                  <span className="room-card-dots" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                </span>
                <span className="room-card-body">
                  <span
                    className="room-card-seats"
                    aria-label={text.roomList.seats(room.playerCount, SEAT_COUNT)}
                  >
                    {room.nicknames.map((nickname, seat) => (
                      <span key={seat} className={withModifier('room-seat', nickname && 'filled')}>
                        {nickname ?? text.roomList.emptySeat(seat + 1)}
                      </span>
                    ))}
                  </span>
                  <span className={withModifier('room-card-status', status)}>
                    {text.roomList.status[status]}
                  </span>
                  {room.spectatorCount > 0 && (
                    <span className="room-card-spectators">
                      {text.roomList.spectators(room.spectatorCount)}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
