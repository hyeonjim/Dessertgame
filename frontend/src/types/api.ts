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

/** /ws/rankings 메시지: 누군가 최고 점수를 갱신했다. 백엔드 schemas/ranking.py 의 RankingNotice 와 맞춘다. */
export interface RankingNotice {
  /** 최고 점수를 갱신해 1~3등이 된 사람 (등수가 그대로여도 포함). 해당이 없으면 null */
  leader: Pick<RankingEntry, 'rank' | 'nickname'> | null;
}

/** 게시판 대댓글. 백엔드 schemas/board.py 의 ReplyResponse 와 맞춘다. */
export interface BoardReply {
  id: number;
  /** 로그인하지 않고 쓴 글은 null */
  nickname: string | null;
  content: string;
  /** 보는 사람이 지울 수 있는 글인지 (본인이 쓴 글, 관리자는 전부) */
  canDelete: boolean;
}

/** 게시판 댓글. 백엔드 schemas/board.py 의 CommentResponse 와 맞춘다. */
export interface BoardComment extends BoardReply {
  replyCount: number;
}

/** 게시판 댓글 한 페이지. 백엔드 schemas/board.py 의 CommentPageResponse 와 맞춘다. */
export interface BoardCommentPage {
  comments: BoardComment[];
  /** 실제로 받은 페이지 번호 (1부터) */
  page: number;
  totalPages: number;
}

/** 오늘·누적 방문 수. 백엔드 schemas/visit.py 의 VisitResponse 와 맞춘다. */
export interface VisitCount {
  today: number;
  total: number;
}
