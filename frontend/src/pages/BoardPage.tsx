import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { COMMENTS_QUERY_KEY, createComment } from '@/features/board/api';
import { CommentForm } from '@/features/board/components/CommentForm';
import { CommentList } from '@/features/board/components/CommentList';
import { useText } from '@/features/language/messages';

/** 버그 제보 및 문의. 보라 게임 창 안에 댓글 입력 칸과 댓글 목록을 보여 준다. */
export function BoardPage() {
  const queryClient = useQueryClient();
  const text = useText();
  const [page, setPage] = useState(1);

  const handleSubmit = async (content: string) => {
    await createComment(content);
    await queryClient.invalidateQueries({ queryKey: COMMENTS_QUERY_KEY });
    // 새 글은 첫 페이지 맨 위에 있다.
    setPage(1);
  };

  return (
    <section className="page board-page">
      <div className="game-window board-window">
        <header className="game-window-bar board-window-bar">
          <h1 className="board-window-title">{text.board.title}</h1>
        </header>
        <div className="board-window-body">
          <CommentForm placeholder={text.board.commentPlaceholder} onSubmit={handleSubmit} />
          <CommentList page={page} onPageChange={setPage} />
        </div>
      </div>
    </section>
  );
}
