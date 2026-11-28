import { useRef, type ReactNode } from 'react';

import { OpponentBoard } from '@/features/battle/components/OpponentBoard';
import type { EndReason } from '@/features/battle/protocol';
import { useBattle } from '@/features/battle/useBattle';
import { GameCanvas } from '@/features/game/components/GameCanvas';
import type { BoardItem } from '@/features/game/engine/board';
import { useGameStore } from '@/features/game/store';

const WINNER_TEXT = { me: '승리', opponent: '패배', draw: '무승부' } as const;

const END_REASON_TEXT: Record<EndReason, string> = {
  overflow: '보드가 넘쳐서 끝났습니다.',
  timeout: '시간이 끝났습니다.',
  disconnect: '연결이 끊어져서 끝났습니다.',
};

/** 1:1 대전. 대기 → 매칭 중 → 카운트다운 → 대전 → 결과 순서로 진행한다. */
export function BattlePage() {
  const snapshotRef = useRef<(() => BoardItem[]) | null>(null);
  const battle = useBattle(snapshotRef);
  const myScore = useGameStore((state) => state.score);
  const myStatus = useGameStore((state) => state.status);

  return (
    <section className="page">
      <header className="page-header">
        <h1 className="page-title">1:1 대전</h1>
        <p className="battle-timer">남은 시간 {battle.remainingSeconds}초</p>
      </header>

      <div className="card card--center battle-match">
        {battle.phase === 'idle' && (
          <>
            <p className="text-muted">상대를 찾고 있지 않습니다.</p>
            <button type="button" onClick={battle.joinQueue} className="button button-primary">
              매칭 시작
            </button>
          </>
        )}
        {battle.phase === 'queueing' && (
          <>
            <p className="text-muted">상대를 찾는 중입니다…</p>
            <button type="button" onClick={battle.leaveQueue} className="button button-light">
              취소
            </button>
          </>
        )}
        {battle.phase === 'matched' && (
          <p className="text-muted">
            상대: {battle.opponentNickname}
            {!battle.isPlaying && ` · ${battle.countdownSeconds}초 뒤 시작`}
          </p>
        )}
        {battle.phase === 'ended' && battle.result && (
          <>
            <p className="page-title">{WINNER_TEXT[battle.result.winner]}</p>
            <p className="text-muted">
              {battle.result.myScore} : {battle.result.opponentScore} ·{' '}
              {END_REASON_TEXT[battle.result.reason]}
            </p>
            <button type="button" onClick={battle.joinQueue} className="button button-primary">
              다시 매칭
            </button>
          </>
        )}
        {battle.phase === 'error' && (
          <>
            <p className="form-error">대전 서버에 연결하지 못했습니다.</p>
            <button type="button" onClick={battle.joinQueue} className="button button-primary">
              다시 시도
            </button>
          </>
        )}
      </div>

      <div className="battle-boards">
        <BoardSlot title="나" score={battle.isPlaying ? myScore : 0}>
          {battle.isPlaying ? (
            <div className="battle-board">
              <GameCanvas seed={battle.seed} snapshotRef={snapshotRef} />
              {myStatus === 'over' && <p className="game-over">넘쳤습니다! 결과를 기다리는 중</p>}
            </div>
          ) : (
            <div className="board-placeholder">
              {battle.phase === 'matched' ? battle.countdownSeconds : '보드'}
            </div>
          )}
        </BoardSlot>
        <BoardSlot title={battle.opponentNickname ?? '상대'} score={battle.opponent.score}>
          {battle.phase === 'matched' || battle.phase === 'ended' ? (
            <OpponentBoard items={battle.opponent.items} />
          ) : (
            <div className="board-placeholder">보드</div>
          )}
        </BoardSlot>
      </div>
    </section>
  );
}

function BoardSlot({
  title,
  score,
  children,
}: {
  title: string;
  score: number;
  children: ReactNode;
}) {
  return (
    <div className="board-slot">
      <div className="board-slot-header">
        <span className="board-slot-name">{title}</span>
        <span className="board-slot-score">점수 {score}</span>
      </div>
      {children}
    </div>
  );
}
