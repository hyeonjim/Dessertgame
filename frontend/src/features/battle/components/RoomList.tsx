import { useText } from '@/features/language/messages';

import { SEAT_COUNT, type JoinErrorCode, type RoomSummary } from '../protocol';

type RoomStatus = 'playing' | 'full' | 'waiting' | 'empty';

function roomStatus(room: RoomSummary): RoomStatus {
  if (room.playing) return 'playing';
  if (room.playerCount >= SEAT_COUNT) return 'full';
  return room.playerCount > 0 ? 'waiting' : 'empty';
}

interface RoomListProps {
  rooms: RoomSummary[];
  /** 방에 못 들어갔을 때 서버가 알려 준 이유 */
  error: JoinErrorCode | null;
  onJoin: (roomId: number) => void;
}

/**
 * 대전 첫 화면: 방 5개와 인원·상태. 방을 누르면 페이지 이동 없이 대전 방 화면으로 바뀐다.
 * 게임 UI 느낌: 보라 테두리 창(제목줄 + 연보라 본문), 자리마다 하트, 상태 알약.
 */
export function RoomList({ rooms, error, onJoin }: RoomListProps) {
  const text = useText();

  return (
    <section className="room-lobby">
      <div className="play-background" aria-hidden />
      <header className="room-lobby-header">
        <h1 className="room-lobby-title">{text.roomList.title}</h1>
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
                disabled={status === 'playing' || status === 'full'}
                onClick={() => onJoin(room.id)}
                className="room-card"
              >
                <span className="room-card-bar">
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
                    {Array.from({ length: SEAT_COUNT }, (_, seat) => (
                      <SeatHeart key={seat} filled={seat < room.playerCount} />
                    ))}
                  </span>
                  <span className="room-card-count" aria-hidden>
                    {room.playerCount}/{SEAT_COUNT}
                  </span>
                  <span className={`room-card-status room-card-status--${status}`}>
                    {text.roomList.status[status]}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SeatHeart({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={filled ? 'room-seat room-seat--filled' : 'room-seat'}
      aria-hidden
    >
      <path
        d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
