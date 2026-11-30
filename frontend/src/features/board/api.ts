import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';
import type { BoardComment, BoardCommentPage, BoardReply } from '@/types/api';

/** 모든 페이지의 댓글과 대댓글을 한 번에 새로 고칠 때 쓰는 키 */
export const COMMENTS_QUERY_KEY = ['board', 'comments'];

export function commentsQueryOptions(page: number) {
  return queryOptions({
    queryKey: [...COMMENTS_QUERY_KEY, 'page', page],
    queryFn: () => apiFetch<BoardCommentPage>(`/board/comments?page=${page}`),
    // 페이지를 넘기는 동안 이전 목록을 그대로 보여 준다.
    placeholderData: keepPreviousData,
  });
}

export function repliesQueryOptions(commentId: number) {
  return queryOptions({
    queryKey: [...COMMENTS_QUERY_KEY, commentId, 'replies'],
    queryFn: () => apiFetch<BoardReply[]>(`/board/comments/${commentId}/replies`),
  });
}

export function createComment(content: string) {
  return apiFetch<BoardComment>('/board/comments', {
    method: 'POST',
    body: { content },
  });
}

export function deleteComment(commentId: number) {
  return apiFetch<null>(`/board/comments/${commentId}`, { method: 'DELETE' });
}

export function createReply(commentId: number, content: string) {
  return apiFetch<BoardReply>(`/board/comments/${commentId}/replies`, {
    method: 'POST',
    body: { content },
  });
}
