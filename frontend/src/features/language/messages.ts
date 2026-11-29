/** 화면에 보이는 문구 (한국어·영어). 컴포넌트에서는 useText()로 현재 언어의 문구를 꺼내 쓴다. */

import type { ChatKind, EndReason, JoinErrorCode } from '@/features/battle/protocol';

import { useLanguageStore, type Language } from './store';

type RoomStatus = 'playing' | 'waiting' | 'empty';
type Outcome = 'win' | 'lose' | 'draw';

const ko = {
  app: {
    logo: '디저트게임',
    switchLanguage: '언어 바꾸기',
  },
  lobby: {
    singlePlay: '혼자 하기',
    battle: '1:1 대전',
    ranking: '랭킹',
    allRankings: '전체 랭킹',
    introTitle: '게임 방법',
    introSteps: [
      '디저트를 떨어뜨려요',
      '같은 디저트끼리 부딪히면 다음 단계로 합쳐져요',
      '2단 케이크까지 완성해 보세요',
      '기준선을 넘으면 게임 끝!',
    ],
  },
  login: {
    title: '로그인',
    kakao: '카카오로 시작하기',
    guest: '비회원으로 시작하기',
    error: '로그인하지 못했어요. 다시 시도해 주세요.',
    close: '닫기',
  },
  profile: {
    title: '내 프로필',
    close: '닫기',
    nickname: '닉네임',
    change: '변경',
    changed: '닉네임을 바꿨어요!',
    changeError: '닉네임을 바꾸지 못했어요. 다시 확인해 주세요.',
    battleRecord: '멀티플레이 전적',
    wins: '승',
    losses: '패',
    winRate: '승률',
    logout: '로그아웃',
  },
  battlePage: {
    connecting: '대전 서버에 연결하는 중…',
    loginRequired: '로그인이 필요해요.',
    loginFromLobby: '로비에서 로그인하기',
    disconnected: '대전 서버와 연결이 끊겼어요.',
    reconnect: '다시 연결',
  },
  roomList: {
    title: '1:1 대전',
    hint: '실시간 5분 타임어택 대결',
    roomName: (roomId: number) => `${roomId}번 방`,
    seats: (playerCount: number, seatCount: number) => `${playerCount}/${seatCount}명`,
    emptySeat: (seatNumber: number) => `Player ${seatNumber}`,
    spectators: (spectatorCount: number) => `관전 ${spectatorCount}명`,
    status: {
      playing: '플레이 중',
      waiting: '대기 중',
      empty: '빈 방',
    } satisfies Record<RoomStatus, string>,
    joinError: {
      already_in_room: '이미 방에 들어가 있어요.',
      in_other_window: '다른 창에서 이미 방에 들어가 있어요.',
      spectators_full: '관전자가 가득 찼어요.',
    } satisfies Record<JoinErrorCode, string>,
  },
  battleRoom: {
    endReason: {
      timeout: '시간 종료',
      leave: '상대가 나갔어요',
    } satisfies Record<EndReason, string>,
    outcome: {
      win: '승리!',
      lose: '패배',
      draw: '무승부',
    } satisfies Record<Outcome, string>,
    leaveConfirm: '지금 나가면 패배로 기록돼요. 나갈까요?',
    overflow: '넘쳐서 통을 비웠어요',
    emptySeat: '빈 자리',
    readyBadge: '준비',
    remainingTime: '남은 시간 ',
    myScore: '내 점수',
    startsWhenReady: '두 명 모두 준비하면 시작해요',
    waitingForRival: '상대를 기다리는 중…',
    spectating: '관전 중',
    seatOpen: '빈자리가 있어요. 준비를 누르면 참가해요',
    ready: '준비',
    cancelReady: '준비 취소',
    playAgain: '다시 하기',
    exit: '나가기',
  },
  chat: {
    placeholder: '메시지 입력',
    input: '채팅 메시지',
    send: '보내기',
    notice: {
      join: (nickname: string) => `${nickname}님이 들어왔어요.`,
      leave: (nickname: string) => `${nickname}님이 나갔어요.`,
    } satisfies Record<Exclude<ChatKind, 'message'>, (nickname: string) => string>,
  },
  game: {
    score: '점수',
    next: '다음',
    order: '순서',
    gameOver: '게임 오버',
    finalScore: (score: number) => `점수 ${score}`,
    playAgain: '다시 하기',
  },
  ranking: {
    title: '랭킹',
    myRank: '내 순위',
    noRecord: '기록 없음',
    loading: '불러오는 중입니다.',
    loadError: '랭킹을 불러오지 못했습니다.',
    empty: '아직 기록이 없습니다.',
    loadingShort: '불러오는 중',
    loadErrorShort: '불러오지 못했습니다',
    rank: '순위',
    nickname: '닉네임',
    bestScore: '최고 점수',
    date: '날짜',
  },
  sound: {
    random: '랜덤',
    track: (trackNumber: number) => `배경음악${trackNumber}`,
    chooseMusic: '배경음악 고르기',
    musicOn: '배경음악 켜기',
    musicOff: '배경음악 끄기',
    effectsOn: '효과음 켜기',
    effectsOff: '효과음 끄기',
  },
  visits: {
    today: (count: string) => `오늘 ${count}`,
    total: (count: string) => `누적 ${count}`,
  },
  board: {
    title: '버그 제보 및 문의',
    submit: '등록',
    commentPlaceholder: '버그나 궁금한 점을 남겨 주세요',
    replyPlaceholder: '답글',
    replies: (count: number) => `답글 ${count}`,
    loading: '불러오는 중입니다.',
    loadError: '불러오지 못했습니다.',
    submitError: '등록하지 못했습니다.',
    empty: '아직 댓글이 없습니다.',
    guest: '비회원',
  },
  notFound: {
    title: '페이지를 찾을 수 없습니다',
    backToLobby: '로비로 돌아가기',
  },
};

type Messages = typeof ko;

const en: Messages = {
  app: {
    logo: 'Dessert Game',
    switchLanguage: 'Change language',
  },
  lobby: {
    singlePlay: 'Single play',
    battle: '1:1 Battle',
    ranking: 'Ranking',
    allRankings: 'View all',
    introTitle: 'How to play',
    introSteps: [
      'Drop desserts into the box',
      'Two matching desserts merge into the next one',
      'Try to build the two-tier cake',
      'Cross the line and the game is over!',
    ],
  },
  login: {
    title: 'Log in',
    kakao: 'Continue with Kakao',
    guest: 'Play as guest',
    error: "Couldn't log in. Please try again.",
    close: 'Close',
  },
  profile: {
    title: 'My profile',
    close: 'Close',
    nickname: 'Nickname',
    change: 'Change',
    changed: 'Nickname updated!',
    changeError: "Couldn't change your nickname. Please check it.",
    battleRecord: 'Battle record',
    wins: 'Wins',
    losses: 'Losses',
    winRate: 'Win rate',
    logout: 'Log out',
  },
  battlePage: {
    connecting: 'Connecting to the battle server…',
    loginRequired: 'You need to log in.',
    loginFromLobby: 'Log in from the lobby',
    disconnected: 'Lost connection to the battle server.',
    reconnect: 'Reconnect',
  },
  roomList: {
    title: '1:1 Battle',
    hint: 'Real-time 5-minute time attack',
    roomName: (roomId) => `Room ${roomId}`,
    seats: (playerCount, seatCount) => `${playerCount}/${seatCount} players`,
    emptySeat: (seatNumber) => `Player ${seatNumber}`,
    spectators: (spectatorCount) => `${spectatorCount} watching`,
    status: {
      playing: 'Playing',
      waiting: 'Waiting',
      empty: 'Empty',
    },
    joinError: {
      already_in_room: "You're already in a room.",
      in_other_window: "You're already in a room in another window.",
      spectators_full: 'This room has too many spectators.',
    },
  },
  battleRoom: {
    endReason: {
      timeout: "Time's up",
      leave: 'Your rival left',
    },
    outcome: {
      win: 'WIN!',
      lose: 'LOSE',
      draw: 'DRAW',
    },
    leaveConfirm: 'Leaving now counts as a loss. Leave anyway?',
    overflow: 'Overflowed! The board was cleared.',
    emptySeat: 'Empty seat',
    readyBadge: 'Ready',
    remainingTime: 'Time left ',
    myScore: 'MY SCORE',
    startsWhenReady: 'Starts when both players are ready',
    waitingForRival: 'Waiting for a rival…',
    spectating: 'Spectating',
    seatOpen: 'A seat is open. Press READY to join',
    ready: 'READY',
    cancelReady: 'CANCEL',
    playAgain: 'PLAY AGAIN',
    exit: 'EXIT',
  },
  chat: {
    placeholder: 'Type a message',
    input: 'Chat message',
    send: 'Send',
    notice: {
      join: (nickname) => `${nickname} joined.`,
      leave: (nickname) => `${nickname} left.`,
    },
  },
  game: {
    score: 'Score',
    next: 'Next',
    order: 'Sequence',
    gameOver: 'Game Over',
    finalScore: (score) => `Score ${score}`,
    playAgain: 'Play again',
  },
  ranking: {
    title: 'Ranking',
    myRank: 'My rank',
    noRecord: 'No record',
    loading: 'Loading…',
    loadError: "Couldn't load the rankings.",
    empty: 'No records yet.',
    loadingShort: 'Loading',
    loadErrorShort: "Couldn't load",
    rank: 'Rank',
    nickname: 'Nickname',
    bestScore: 'Best score',
    date: 'Date',
  },
  sound: {
    random: 'Random',
    track: (trackNumber) => `Track ${trackNumber}`,
    chooseMusic: 'Choose music',
    musicOn: 'Turn music on',
    musicOff: 'Turn music off',
    effectsOn: 'Turn sound effects on',
    effectsOff: 'Turn sound effects off',
  },
  visits: {
    today: (count) => `Today ${count}`,
    total: (count) => `Total ${count}`,
  },
  board: {
    title: 'Bugs & questions',
    submit: 'Post',
    commentPlaceholder: 'Report a bug or ask a question',
    replyPlaceholder: 'Reply',
    replies: (count) => `Replies ${count}`,
    loading: 'Loading…',
    loadError: "Couldn't load.",
    submitError: "Couldn't post.",
    empty: 'No comments yet.',
    guest: 'Guest',
  },
  notFound: {
    title: 'Page not found',
    backToLobby: 'Back to lobby',
  },
};

const MESSAGES: Record<Language, Messages> = { ko, en };

/** 현재 언어의 문구. 언어를 바꾸면 이 훅을 쓰는 컴포넌트가 다시 그려진다. */
export function useText(): Messages {
  return MESSAGES[useLanguageStore((state) => state.language)];
}
