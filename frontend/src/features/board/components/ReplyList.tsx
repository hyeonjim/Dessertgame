import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useText } from '@/features/language/messages';

import { commentsQueryOptions, createReply, repliesQueryOptions } from '../api';
import { CommentForm } from './CommentForm';
import { DeleteCommentButton } from './DeleteCommentButton';

/** 펼친 댓글 아래의 대댓글과 답글 입력 칸 */
export function ReplyList({ commentId }: { commentId: number }) {
  const { data: replies, isPending, isError } = useQuery(repliesQueryOptions(commentId));
  const queryClient = useQueryClient();
  const text = useText();

  const handleSubmit = async (content: string) => {
    await createReply(commentId, content);
    // 대댓글 목록과 댓글의 답글 수를 함께 새로 고친다.
    await queryClient.invalidateQueries({ queryKey: commentsQueryOptions.queryKey });
  };

  return (
    <div className="board-replies">
      {isPending && <p className="board-notice">{text.board.loading}</p>}
      {isError && <p className="form-error">{text.board.loadError}</p>}
      {replies?.map((reply) => (
        <div
          key={reply.id}
          className={
            reply.canDelete ? 'board-item board-reply board-reply--deletable' : 'board-reply'
          }
        >
          <p className="board-nickname">{reply.nickname ?? text.board.guest}</p>
          <p className="board-text">{reply.content}</p>
          {reply.canDelete && (
            <DeleteCommentButton
              commentId={reply.id}
              description={text.board.deleteReplyDescription}
            />
          )}
        </div>
      ))}
      <CommentForm placeholder={text.board.replyPlaceholder} onSubmit={handleSubmit} />
    </div>
  );
}
