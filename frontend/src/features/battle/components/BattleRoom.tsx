import { useState, type RefObject } from 'react';

import crownImage from '@/assets/icons/crown.webp';
import { GameCanvas } from '@/features/game/components/GameCanvas';
import { NextDessert } from '@/features/game/components/NextDessert';
import { StageChain } from '@/features/game/components/StageChain';
import type { BoardItem } from '@/features/game/engine/board';
import { useGameStore } from '@/features/game/store';
import { useText } from '@/features/language/messages';
import { useBackgroundMusic } from '@/features/sound/useBackgroundMusic';
import { BackIcon } from '@/shared/components/BackIcon';

import { BATTLE_DURATION_SECONDS, type RoomState } from '../protocol';
import type { Battle } from '../useBattle';

import { BoardSnapshot } from './BoardSnapshot';
import { ChatPanel } from './ChatPanel';

/** 0 = 왼쪽 자리, 1 = 오른쪽 자리 */
type SeatIndex = 0 | 1;

/** 남은 시간이 이보다 적으면 시계를 빨갛게 바꾼다(ms) */
const HURRY_MS = 60_000;

function formatTime(milliseconds: number) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * 닉네임을 자르지 않고 다 보여 주되, 길수록 글자를 작게 한다 (닉네임은 최대 12자).
 * className에 --sm·--xs를 붙인 클래스로 글자 크기를 줄인다.
 */
function nicknameSizeClass(className: string, nickname: string) {
  if (nickname.length > 9) return `${className} ${className}--xs`;
  if (nickname.length > 6) return `${className} ${className}--sm`;
  return className;
}

interface BattleRoomProps {
  battle: Battle;
  room: RoomState;
  snapshotRef: RefObject<(() => BoardItem[]) | null>;
}

/**
 * 대전 방. 왼쪽 보드(자리 0) / 가운데 시간·점수·다음 재료 / 오른쪽 보드(자리 1) / 채팅.
 * 내 자리 보드만 직접 플레이하고, 상대 자리는 서버가 전달한 스냅샷을 그린다.
 * 관전자는 두 자리 모두 스냅샷으로 보고, 빈자리가 생기면 준비를 눌러 앉는다.
 */
export function BattleRoom({ battle, room, snapshotRef }: BattleRoomProps) {
  const myScore = useGameStore((state) => state.score);
  const text = useText();
  /** 내 보드가 넘친 판의 시드. 넘치면 보드가 멈추고, 그 판이 끝날 때까지 안내를 띄운다. */
  const [overflowedSeed, setOverflowedSeed] = useState<number | null>(null);
  const isOverflowed = battle.isPlaying && overflowedSeed === battle.seed;
  const mySeat = room.seats[battle.mySeatIndex];
  const isFull = room.seats.every((seat) => seat !== null);
  // 방에 들어와 있는 동안(대기·카운트다운·대전·결과) 계속 배경음악을 튼다.
  useBackgroundMusic(true);

  const seatScore = (seatIndex: SeatIndex) => {
    if (battle.result) return battle.result.scores[seatIndex];
    if (!battle.isPlaying) return 0;
    return seatIndex === battle.mySeatIndex ? myScore : battle.boards[seatIndex].score;
  };

  const seatBoard = (seatIndex: SeatIndex) => {
    if (seatIndex !== battle.mySeatIndex) {
      return <BoardSnapshot items={battle.boards[seatIndex].items} />;
    }
    if (!battle.isPlaying) return <BoardSnapshot items={battle.myFinalItems} />;
    return (
      <GameCanvas
        seed={battle.seed}
        snapshotRef={snapshotRef}
        onOverflow={() => setOverflowedSeed(battle.seed)}
      />
    );
  };

  const leave = () => {
    if (room.playing && !battle.isSpectator && !window.confirm(text.battleRoom.leaveConfirm)) {
      return;
    }
    battle.leaveRoom();
  };

  /** 판이 끝난 뒤 이 자리의 결과. 판이 끝나지 않았으면 null */
  const seatOutcome = (seatIndex: number) => {
    if (!battle.result || room.playing) return null;
    if (battle.result.winnerSeat === null) return 'draw';
    return battle.result.winnerSeat === seatIndex ? 'win' : 'lose';
  };

  const renderSeat = (seatIndex: SeatIndex) => {
    const seat = room.seats[seatIndex];
    const isMine = seatIndex === battle.mySeatIndex;
    const outcome = seatOutcome(seatIndex);
    const seatClassName = battle.isSpectator
      ? 'battle-seat'
      : isMine
        ? 'battle-seat battle-seat--mine'
        : 'battle-seat battle-seat--rival';
    return (
      <div className={seatClassName}>
        <div className="battle-board">
          {seatBoard(seatIndex)}
          {(isMine || battle.isSpectator) && battle.isCountingDown && (
            <p className="battle-board-notice battle-board-notice--countdown">
              {battle.countdownSeconds}
            </p>
          )}
          {isMine && isOverflowed && (
            <p className="battle-board-notice">{text.battleRoom.overflow}</p>
          )}
          {outcome === 'lose' && <div className="battle-board-dim" aria-hidden />}
          {outcome === 'win' && (
            <>
              <div className="battle-confetti" aria-hidden />
              <div className="battle-confetti battle-confetti--second" aria-hidden />
            </>
          )}
          {outcome && (
            <p className={`battle-outcome battle-outcome--${outcome}`}>
              {text.battleRoom.outcome[outcome]}
            </p>
          )}
        </div>
        {/* 내 자리는 닉네임 앞 왕관으로 표시한다 */}
        <p className="battle-seat-name">
          {isMine && <img src={crownImage} alt="" className="battle-crown" />}
          <span
            className={nicknameSizeClass(
              'battle-seat-nickname',
              seat?.nickname ?? text.battleRoom.emptySeat,
            )}
          >
            {seat ? seat.nickname : text.battleRoom.emptySeat}
          </span>
          {seat?.ready && !room.playing && (
            <span className="battle-ready-badge">{text.battleRoom.readyBadge}</span>
          )}
        </p>
      </div>
    );
  };

  const remainingMs = battle.remainingMs ?? BATTLE_DURATION_SECONDS * 1000;
  const isHurry = room.playing && remainingMs < HURRY_MS;
  const myOutcome = battle.isSpectator ? null : seatOutcome(battle.mySeatIndex);
  // 점수 상자 순서: 내 자리 먼저
  const scoreOrder: SeatIndex[] = battle.mySeatIndex === 1 ? [1, 0] : [0, 1];

  return (
    <>
      {/* 배경은 battle-layout 바깥에 둔다. battle-layout의 transform(-translate-x-1/2) 안에 있으면
          fixed가 화면이 아니라 battle-layout 기준이 되어 배경이 잘린다. */}
      <div className="play-background" aria-hidden />
      {/* 모바일: 헤더의 소리 버튼 왼쪽에 두는 뒤로 가기. 나가기 버튼과 똑같이 방 목록으로 돌아간다 */}
      <button
        type="button"
        onClick={leave}
        aria-label={text.app.back}
        title={text.app.back}
        className="round-button round-button--back round-button--battle-room"
      >
        <BackIcon />
      </button>
      <section
        className={battle.isSpectator ? 'battle-layout battle-layout--spectating' : 'battle-layout'}
      >
        {renderSeat(0)}

        <div className="battle-center">
          {/* 모바일에서는 헤더 줄 오른쪽에 뜬다 */}
          <div className="card card--center battle-timer-card">
            <p className={isHurry ? 'battle-timer battle-timer--hurry' : 'battle-timer'}>
              <TimerIcon />
              <span className="sr-only">{text.battleRoom.remainingTime}</span>
              {formatTime(remainingMs)}
            </p>
          </div>

          <div className="card card--center battle-score-card">
            {/* 데스크톱: 위아래(내 점수 위) / 모바일: 왼쪽(내 점수)·오른쪽 */}
            <div className="battle-scores">
              {scoreOrder.map((seatIndex) => {
                const isMine = seatIndex === battle.mySeatIndex;
                // 관전자는 자리 주인 닉네임, 선수는 내 점수·상대 점수
                const label = battle.isSpectator
                  ? (room.seats[seatIndex]?.nickname ?? text.battleRoom.emptySeat)
                  : isMine
                    ? text.battleRoom.myScore
                    : text.battleRoom.rivalScore;
                return (
                  <div
                    key={seatIndex}
                    className={
                      isMine ? 'battle-score-box battle-score-box--mine' : 'battle-score-box'
                    }
                  >
                    <p className={nicknameSizeClass('battle-score-label', label)}>{label}</p>
                    <p className="battle-score">{seatScore(seatIndex)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 다음 재료: 내 것만 보여 준다 (판이 진행 중일 때) */}
          {battle.isPlaying && !battle.isSpectator && (
            <div className="battle-next">
              <NextDessert />
            </div>
          )}

          <div className="card card--center battle-status">
            {myOutcome && (
              <>
                <p className={`battle-result battle-result--${myOutcome}`}>
                  {text.battleRoom.outcome[myOutcome]}
                </p>
                {battle.result && (
                  <p className="battle-result-reason">
                    {text.battleRoom.endReason[battle.result.reason]}
                  </p>
                )}
              </>
            )}
            {battle.isSpectator && (
              <p className="battle-result-reason">{text.battleRoom.spectating}</p>
            )}
            {/* 관전자는 빈자리가 있을 때만 준비(= 자리에 앉기)를 누를 수 있다 */}
            {!room.playing && !(battle.isSpectator && isFull) && (
              <>
                {!myOutcome && (
                  <p className="battle-result-reason">
                    {battle.isSpectator
                      ? text.battleRoom.seatOpen
                      : isFull
                        ? text.battleRoom.startsWhenReady
                        : text.battleRoom.waitingForRival}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => battle.setReady(!mySeat?.ready)}
                  className={
                    mySeat?.ready
                      ? 'battle-button battle-button--pink'
                      : 'battle-button battle-button--purple'
                  }
                >
                  {mySeat?.ready
                    ? text.battleRoom.cancelReady
                    : battle.result && !battle.isSpectator
                      ? text.battleRoom.playAgain
                      : text.battleRoom.ready}
                </button>
              </>
            )}
            <button type="button" onClick={leave} className="battle-button">
              {text.battleRoom.exit}
            </button>
          </div>
        </div>

        {renderSeat(1)}

        {/* 오른쪽 열: 위에 합체 순서, 아래에 채팅 */}
        <div className="battle-side">
          <StageChain />
          <ChatPanel
            messages={battle.chat}
            myNickname={battle.myNickname}
            onSend={battle.sendChat}
          />
        </div>
      </section>
    </>
  );
}

/** 시간 숫자 앞의 타이머 (글자색을 따른다: 1분 미만이면 빨강) */
function TimerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="battle-timer-icon" aria-hidden>
      <circle cx="12" cy="13.5" r="7.5" fill="#fff" stroke="currentColor" strokeWidth="2.4" />
      <path
        d="M12 9.5v4.2l2.6 1.6M9.5 3h5M12 3v3M18.2 6.6l1.4-1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
