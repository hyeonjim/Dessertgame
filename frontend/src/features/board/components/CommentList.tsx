import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useText } from '@/features/language/messages';
import { withModifier } from '@/shared/utils/className';

import { commentsQueryOptions } from '../api';
import { DeleteCommentButton } from './DeleteCommentButton';
import { Pagination } from './Pagination';
import { ReplyList } from './ReplyList';

interface CommentListProps {
  page: number;
  onPageChange: (page: number) => void;
}

/** 댓글 목록 한 페이지. 댓글을 누르면 그 아래에 대댓글이 펼쳐진다. */
export function CommentList({ page, onPageChange }: CommentListProps) {
  const { data, isPending, isError } = useQuery(commentsQueryOptions(page));
  const [openCommentId, setOpenCommentId] = useState<number | null>(null);
  const text = useText();

  if (isPending) return <p className="board-notice">{text.board.loading}</p>;
  if (isError) return <p className="form-error">{text.board.loadError}</p>;
  const { comments } = data;
  if (comments.length === 0) return <p className="board-notice">{text.board.empty}</p>;

  return (
    <>
      <ul className="board-list">
        {comments.map((comment) => {
          const isOpen = comment.id === openCommentId;
          return (
            <li key={comment.id}>
              <div className="board-item">
                <button
                  type="button"
                  onClick={() => setOpenCommentId(isOpen ? null : comment.id)}
                  aria-expanded={isOpen}
                  className={withModifier('board-comment', comment.canDelete && 'deletable')}
                >
                  <span className="board-comment-header">
                    <span className="board-nickname">{comment.nickname ?? text.board.guest}</span>
                    <span className="board-reply-count">
                      {text.board.replies(comment.replyCount)} {isOpen ? '▲' : '▼'}
                    </span>
                  </span>
                  <span className="multiline-text">{comment.content}</span>
                </button>
                {comment.canDelete && (
                  <DeleteCommentButton
                    commentId={comment.id}
                    description={text.board.deleteCommentDescription}
                  />
                )}
              </div>
              {isOpen && <ReplyList commentId={comment.id} />}
            </li>
          );
        })}
      </ul>
      {data.totalPages > 1 && (
        <Pagination page={data.page} totalPages={data.totalPages} onPageChange={onPageChange} />
      )}
    </>
  );
}
