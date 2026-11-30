import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';

import { useText } from '@/features/language/messages';

interface CommentFormProps {
  placeholder: string;
  /** 내용을 받아 등록한다. 성공하면 입력 칸을 비운다. */
  onSubmit: (content: string) => Promise<unknown>;
}

/** 댓글·대댓글 입력 칸. 로그인하지 않아도 쓸 수 있다. */
export function CommentForm({ placeholder, onSubmit }: CommentFormProps) {
  const submission = useMutation({ mutationFn: onSubmit });
  const text = useText();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    submission.mutate(String(new FormData(form).get('content')), {
      onSuccess: () => form.reset(),
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="board-comment-form">
        <input
          name="content"
          required
          maxLength={300}
          placeholder={placeholder}
          aria-label={placeholder}
          className="input board-input"
        />
        <button
          type="submit"
          disabled={submission.isPending}
          className="action-button action-button--ocean"
        >
          {text.board.submit}
        </button>
      </form>
      {submission.isError && <p className="form-error">{text.board.submitError}</p>}
    </>
  );
}
