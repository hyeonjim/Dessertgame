import { useRef } from 'react';
import { Link } from 'react-router';

import { BattleRoom } from '@/features/battle/components/BattleRoom';
import { RoomList } from '@/features/battle/components/RoomList';
import { useBattle } from '@/features/battle/useBattle';
import type { BoardItem } from '@/features/game/engine/board';

/**
 * 1:1 대전. 주소(/battle)는 그대로 두고, 방에 들어가 있는지에 따라 방 목록 ↔ 대전 방 화면을 바꿔 보여 준다.
 * WebSocket 연결은 이 페이지에 있는 동안 하나로 계속 쓴다.
 */
export function BattlePage() {
  const snapshotRef = useRef<(() => BoardItem[]) | null>(null);
  const battle = useBattle(snapshotRef);

  if (battle.connection === 'connecting') {
    return <p className="battle-notice text-muted">대전 서버에 연결하는 중…</p>;
  }
  if (battle.connection === 'unauthorized') {
    return (
      <div className="battle-notice">
        <p className="form-error">로그인이 필요해요.</p>
        <Link to="/" className="link">
          로비에서 로그인하기
        </Link>
      </div>
    );
  }
  if (battle.connection === 'closed') {
    return (
      <div className="battle-notice">
        <p className="form-error">대전 서버와 연결이 끊겼어요.</p>
        <button type="button" onClick={battle.reconnect} className="button button-primary">
          다시 연결
        </button>
      </div>
    );
  }

  return battle.room ? (
    <BattleRoom battle={battle} room={battle.room} snapshotRef={snapshotRef} />
  ) : (
    <RoomList rooms={battle.rooms} error={battle.roomError} onJoin={battle.joinRoom} />
  );
}
