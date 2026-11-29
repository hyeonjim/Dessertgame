import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { useText } from '@/features/language/messages';
import { CloseIcon, ModalCloseButton } from '@/shared/components/ModalCloseButton';

import { commentsQueryOptions, deleteComment, repliesQueryOptions } from '../api';

interface DeleteCommentButtonProps {
  commentId: number;
  /** 모달에서 보여 줄, 삭제하면 어떻게 되는지에 대한 안내 */
  description: string;
}

/** 댓글·대댓글의 X 버튼. 누르면 삭제를 확인하는 모달이 열린다. */
export function DeleteCommentButton({ commentId, description }: DeleteCommentButtonProps) {
  const [open, setOpen] = useState(false);
  const text = useText();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="board-delete"
        aria-label={text.board.delete}
      >
        <CloseIcon className="board-delete-icon" />
      </button>
      {open && (
        <DeleteConfirmModal
          commentId={commentId}
          description={description}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function DeleteConfirmModal({
  commentId,
  description,
  onClose,
}: DeleteCommentButtonProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const text = useText();

  const deletion = useMutation({
    mutationFn: () => deleteComment(commentId),
    // 목록에서 사라지면 이 모달도 함께 사라진다. 대댓글 목록과 답글 수도 새로 고쳐진다.
    onSuccess: () => {
      // 지운 댓글의 대댓글 목록은 다시 불러오지 않는다. (404가 난다)
      queryClient.removeQueries({ queryKey: repliesQueryOptions(commentId).queryKey });
      return queryClient.invalidateQueries({ queryKey: commentsQueryOptions.queryKey });
    },
  });

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // 바깥(배경)을 누르면 닫는다.
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      className="modal macaron-modal"
      aria-label={text.board.deleteTitle}
    >
      <ModalCloseButton label={text.board.cancel} />

      <header className="macaron-header">
        <h2 className="macaron-title">{text.board.deleteTitle}</h2>
      </header>

      <p className="board-text">{description}</p>
      {deletion.isError && <p className="form-error">{text.board.deleteError}</p>}

      <div className="board-delete-actions">
        <button type="button" onClick={() => dialogRef.current?.close()} className="macaron-submit">
          {text.board.cancel}
        </button>
        <button
          type="button"
          onClick={() => deletion.mutate()}
          disabled={deletion.isPending}
          className="board-delete-confirm"
        >
          {text.board.delete}
        </button>
      </div>
    </dialog>
  );
}
