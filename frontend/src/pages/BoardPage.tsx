import { useQueryClient } from '@tanstack/react-query';

import { commentsQueryOptions, createComment } from '@/features/board/api';
import { CommentForm } from '@/features/board/components/CommentForm';
import { CommentList } from '@/features/board/components/CommentList';
import { useText } from '@/features/language/messages';

/** 버그 제보 및 문의. 보라 게임 창 안에 댓글 입력 칸과 댓글 목록을 보여 준다. */
export function BoardPage() {
  const queryClient = useQueryClient();
  const text = useText();

  const handleSubmit = async (content: string) => {
    await createComment(content);
    await queryClient.invalidateQueries({ queryKey: commentsQueryOptions.queryKey });
  };

  return (
    <section className="page board-page">
      <div className="game-window board-window">
        <header className="game-window-bar board-window-bar">
          <h1 className="board-window-title">{text.board.title}</h1>
        </header>
        <div className="board-window-body">
          <CommentForm placeholder={text.board.commentPlaceholder} onSubmit={handleSubmit} />
          <CommentList />
        </div>
      </div>
    </section>
  );
}
