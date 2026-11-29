import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';

/** 백엔드 schemas/board.py 와 맞춘다. */
interface Reply {
  id: number;
  /** 카카오 회원만 닉네임이 있다. 비회원은 null */
  nickname: string | null;
  content: string;
  /** 보는 사람이 지울 수 있는 글인지 (본인이 쓴 글, 관리자는 전부) */
  canDelete: boolean;
}

interface Comment extends Reply {
  replyCount: number;
}

export const commentsQueryOptions = queryOptions({
  queryKey: ['board', 'comments'],
  queryFn: () => apiFetch<Comment[]>('/board/comments'),
});

export function repliesQueryOptions(commentId: number) {
  return queryOptions({
    queryKey: ['board', 'comments', commentId, 'replies'],
    queryFn: () => apiFetch<Reply[]>(`/board/comments/${commentId}/replies`),
  });
}

export function createComment(content: string) {
  return apiFetch<Comment>('/board/comments', {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function deleteComment(commentId: number) {
  return apiFetch<null>(`/board/comments/${commentId}`, { method: 'DELETE' });
}

export function createReply(commentId: number, content: string) {
  return apiFetch<Reply>(`/board/comments/${commentId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}
