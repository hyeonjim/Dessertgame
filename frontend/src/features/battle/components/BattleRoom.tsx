import { useEffect } from 'react';

import crownImage from '@/assets/icons/crown.webp';
import { GameCanvas } from '@/features/game/components/GameCanvas';
import { NextDessert } from '@/features/game/components/NextDessert';
import { StageChain } from '@/features/game/components/StageChain';
import { useGameStore } from '@/features/game/store';
import { useText } from '@/features/language/messages';
import { playEffect, stopEffect } from '@/features/sound/sounds';
import { useBackgroundMusic } from '@/features/sound/useBackgroundMusic';
import { BackIcon } from '@/shared/components/BackIcon';
import { withModifier } from '@/shared/utils/className';
import { padTwoDigits } from '@/shared/utils/number';
import type { Outcome, RoomState, SeatIndex } from '@/types/battle';
import type { SnapshotRef } from '@/types/game';

import { BATTLE_DURATION_SECONDS } from '../protocol';
import type { Battle } from '../useBattle';

import { BoardSnapshot } from './BoardSnapshot';
import { ChatPanel } from './ChatPanel';

/** 남은 시간이 이보다 적으면 시계를 빨갛게 바꾼다(ms) */
const HURRY_MS = 60_000;

/** 남은 시간이 이 이하이면 배경음악을 2배속으로 튼다(ms) */
const MUSIC_SPEED_UP_MS = 30_000;

/** 남은 시간이 이 초가 되면 알림 효과음을 낸다 */
const WARNING_SECONDS = 60;

/** 남은 시간이 이 초가 되면 초침 소리를 시작한다 */
const COUNTDOWN_SECONDS = 5;

function formatTime(milliseconds: number) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  return `${padTwoDigits(Math.floor(totalSeconds / 60))}:${padTwoDigits(totalSeconds % 60)}`;
}

/**
 * 닉네임을 자르지 않고 다 보여 주되, 길수록 글자를 작게 한다 (닉네임은 최대 12자).
 * className에 --sm·--xs를 붙인 클래스로 글자 크기를 줄인다.
 */
function nicknameSizeClass(className: string, nickname: string) {
  if (nickname.length > 9) return withModifier(className, 'xs');
  return withModifier(className, nickname.length > 6 && 'sm');
}

interface BattleRoomProps {
  battle: Battle;
  room: RoomState;
  snapshotRef: SnapshotRef;
}

/**
 * 대전 방. 왼쪽 보드(자리 0) / 가운데 시간·점수·다음 재료 / 오른쪽 보드(자리 1) / 채팅.
 * 내 자리 보드만 직접 플레이하고, 상대 자리는 서버가 전달한 스냅샷을 그린다.
 * 관전자는 두 자리 모두 스냅샷으로 보고, 빈자리가 생기면 준비를 눌러 앉는다.
 */
export function BattleRoom({ battle, room, snapshotRef }: BattleRoomProps) {
  const myScore = useGameStore((state) => state.score);
  const text = useText();
  const mySeat = room.seats[battle.mySeatIndex];
  const isFull = room.seats.every((seat) => seat !== null);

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
      <GameCanvas seed={battle.seed} snapshotRef={snapshotRef} onOverflow={battle.markOverflowed} />
    );
  };

  const leave = () => {
    if (room.playing && !battle.isSpectator && !window.confirm(text.battleRoom.leaveConfirm)) {
      return;
    }
    battle.leaveRoom();
  };

  /** 판이 끝난 뒤 이 자리의 결과. 판이 끝나지 않았으면 null */
  const seatOutcome = (seatIndex: number): Outcome | null => {
    if (!battle.result || room.playing) return null;
    if (battle.result.winnerSeat === null) return 'draw';
    return battle.result.winnerSeat === seatIndex ? 'win' : 'lose';
  };

  const renderSeat = (seatIndex: SeatIndex) => {
    const seat = room.seats[seatIndex];
    const isMine = seatIndex === battle.mySeatIndex;
    const outcome = seatOutcome(seatIndex);
    const nickname = seat?.nickname ?? text.battleRoom.emptySeat;
    const seatOwner = isMine ? 'mine' : 'rival';
    const isOverflowed = isMine
      ? battle.isOverflowed
      : battle.isPlaying && battle.boards[seatIndex].overflowed;
    return (
      <div className={withModifier('battle-seat', !battle.isSpectator && seatOwner)}>
        <div className="game-board battle-board">
          {seatBoard(seatIndex)}
          {battle.isCountingDown && (
            <p className="battle-board-notice battle-board-notice--countdown">
              {battle.countdownSeconds}
            </p>
          )}
          {isOverflowed && (
            <p className="battle-board-notice">
              {isMine ? text.battleRoom.overflow : text.battleRoom.rivalOverflow}
            </p>
          )}
          {(isOverflowed || outcome === 'lose') && <div className="battle-board-dim" aria-hidden />}
          {outcome === 'win' && (
            <>
              <div className="battle-confetti" aria-hidden />
              <div className="battle-confetti battle-confetti--second" aria-hidden />
            </>
          )}
          {outcome && (
            <p className={withModifier('battle-outcome', outcome)}>
              {text.battleRoom.outcome[outcome]}
            </p>
          )}
        </div>
        {/* 내 자리는 닉네임 앞 왕관으로 표시한다 */}
        <p className="battle-seat-name">
          {isMine && <img src={crownImage} alt="" className="battle-crown" />}
          <span className={nicknameSizeClass('battle-seat-nickname', nickname)}>{nickname}</span>
          {seat?.ready && !room.playing && (
            <span className="battle-ready-badge">{text.battleRoom.readyBadge}</span>
          )}
        </p>
      </div>
    );
  };

  const remainingMs = battle.remainingMs ?? BATTLE_DURATION_SECONDS * 1000;
  const isHurry = room.playing && remainingMs < HURRY_MS;
  // 방에 들어와 있는 동안(대기·카운트다운·대전·결과) 계속 배경음악을 틀고, 끝나기 30초 전부터 2배속으로 튼다.
  useBackgroundMusic(true, 'battle', room.playing && remainingMs <= MUSIC_SPEED_UP_MS);

  // 남은 시간이 1분이 되는 순간 알림 효과음을 낸다. (화면에 보이는 초 기준)
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  useEffect(() => {
    if (room.playing && remainingSeconds === WARNING_SECONDS) playEffect('battleTimeWarning');
  }, [room.playing, remainingSeconds]);

  // 끝나기 5초 전부터 초침 소리를 낸다. 대전이 끝나거나(일찍 끝나는 경우 포함) 방을 나가면 멈춘다.
  useEffect(() => {
    if (room.playing && remainingSeconds === COUNTDOWN_SECONDS) playEffect('battleCountdown');
  }, [room.playing, remainingSeconds]);
  useEffect(() => {
    if (!room.playing) return;
    return () => stopEffect('battleCountdown');
  }, [room.playing]);
  const myOutcome = battle.isSpectator ? null : seatOutcome(battle.mySeatIndex);
  // 점수 상자 순서: 내 자리 먼저
  const scoreOrder: SeatIndex[] = battle.mySeatIndex === 1 ? [1, 0] : [0, 1];

  return (
    <>
      {/* 배경은 battle-layout 바깥에 둔다. battle-layout의 transform(-translate-x-1/2) 안에 있으면
          fixed가 화면이 아니라 battle-layout 기준이 되어 배경이 잘린다. */}
      <div className="play-background play-background--battle" aria-hidden />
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
      <section className={withModifier('battle-layout', battle.isSpectator && 'spectating')}>
        {renderSeat(0)}

        <div className="battle-center">
          {/* 모바일에서는 헤더 줄 오른쪽에 뜬다 */}
          <div className="card card--center battle-timer-card">
            <p className={withModifier('battle-timer', isHurry && 'hurry')}>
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
                    className={withModifier('battle-score-box', isMine && 'mine')}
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
                <p className={withModifier('battle-result', myOutcome)}>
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
                {battle.isSpectator ? (
                  <button
                    type="button"
                    onClick={battle.sit}
                    className={withModifier('game-button', 'purple')}
                  >
                    {text.battleRoom.join}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => battle.setReady(!mySeat?.ready)}
                    className={withModifier('game-button', mySeat?.ready ? 'pink' : 'purple')}
                  >
                    {mySeat?.ready
                      ? text.battleRoom.cancelReady
                      : battle.result
                        ? text.battleRoom.playAgain
                        : text.battleRoom.ready}
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={leave} className="game-button">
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
            memberCount={battle.memberCount}
            onSend={battle.sendChat}
          />
        </div>
      </section>
    </>
  );
}

/** 시간 숫자 앞의 모래시계: 보라 틀 + 흰 유리 + 분홍 모래 */
function TimerIcon() {
  return (
    <svg
      className="battle-timer-icon"
      viewBox="2 2 44 44"
      stroke="#8f72d6"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M13 8h22v4c0 6-8 9-8 12s8 6 8 12v4H13v-4c0-6 8-9 8-12s-8-6-8-12z" fill="#fff" />
      <path
        d="M17 15h14c-2 4-6 5-7 8-1-3-5-4-7-8zM16 39c1-5 5-7 8-7s7 2 8 7z"
        fill="#ff9fcb"
        stroke="none"
      />
      <path d="M24 25v5" stroke="#ff9fcb" strokeWidth="2" />
      <rect x="9" y="4" width="30" height="6" rx="3" fill="#c3adf4" />
      <rect x="9" y="38" width="30" height="6" rx="3" fill="#c3adf4" />
    </svg>
  );
}
