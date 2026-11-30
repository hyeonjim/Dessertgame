/** REST API 응답 타입. 백엔드 app/schemas 의 Pydantic 모델(camelCase로 응답)과 맞춘다. */

/** 로그인한 사용자. 백엔드 schemas/user.py 의 UserResponse 와 맞춘다. */
export interface User {
  id: number;
  provider: 'kakao' | 'guest';
  nickname: string;
  bestScore: number;
  wins: number;
  losses: number;
}

/** 순위표 한 줄. 백엔드 schemas/ranking.py 의 RankingEntry 와 맞춘다. */
export interface RankingEntry {
  rank: number;
  userId: number;
  nickname: string;
  bestScore: number;
  bestScoreAt: string;
}

/** 게시판 대댓글. 백엔드 schemas/board.py 의 ReplyResponse 와 맞춘다. */
export interface BoardReply {
  id: number;
  /** 카카오 회원만 닉네임이 있다. 비회원은 null */
  nickname: string | null;
  content: string;
  /** 보는 사람이 지울 수 있는 글인지 (본인이 쓴 글, 관리자는 전부) */
  canDelete: boolean;
}

/** 게시판 댓글. 백엔드 schemas/board.py 의 CommentResponse 와 맞춘다. */
export interface BoardComment extends BoardReply {
  replyCount: number;
}

/** 오늘·누적 방문 수. 백엔드 schemas/visit.py 의 VisitResponse 와 맞춘다. */
export interface VisitCount {
  today: number;
  total: number;
}
