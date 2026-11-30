import { queryOptions } from '@tanstack/react-query';

import { apiFetch } from '@/shared/api/client';
import type { BoardComment, BoardReply } from '@/types/api';

export const commentsQueryOptions = queryOptions({
  queryKey: ['board', 'comments'],
  queryFn: () => apiFetch<BoardComment[]>('/board/comments'),
});

export function repliesQueryOptions(commentId: number) {
  return queryOptions({
    queryKey: ['board', 'comments', commentId, 'replies'],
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
