import { useRef } from 'react';
import { Link } from 'react-router';

import { BattleRoom } from '@/features/battle/components/BattleRoom';
import { RoomList } from '@/features/battle/components/RoomList';
import { useBattle } from '@/features/battle/useBattle';
import { useText } from '@/features/language/messages';
import type { BoardItem } from '@/features/game/engine/board';

/**
 * 1:1 대전. 주소(/battle)는 그대로 두고, 방에 들어가 있는지에 따라 방 목록 ↔ 대전 방 화면을 바꿔 보여 준다.
 * WebSocket 연결은 이 페이지에 있는 동안 하나로 계속 쓴다.
 */
export function BattlePage() {
  const snapshotRef = useRef<(() => BoardItem[]) | null>(null);
  const battle = useBattle(snapshotRef);
  const text = useText();

  if (battle.connection === 'connecting') {
    return <p className="battle-notice text-muted">{text.battlePage.connecting}</p>;
  }
  if (battle.connection === 'unauthorized') {
    return (
      <div className="battle-notice">
        <p className="form-error">{text.battlePage.loginRequired}</p>
        <Link to="/" className="link">
          {text.battlePage.loginFromLobby}
        </Link>
      </div>
    );
  }
  if (battle.connection === 'closed') {
    return (
      <div className="battle-notice">
        <p className="form-error">{text.battlePage.disconnected}</p>
        <button type="button" onClick={battle.reconnect} className="button button-primary">
          {text.battlePage.reconnect}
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
