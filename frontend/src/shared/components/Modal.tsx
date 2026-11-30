import { useEffect, useRef, type ReactNode } from 'react';

import type { ClassNameProps, ModalControlProps } from '@/types/common';

import { CloseIcon } from './CloseIcon';

interface ModalProps extends ModalControlProps, ClassNameProps {
  label: string;
  children: ReactNode;
}

/** 모달 창 (<dialog>). 바깥을 누르거나 Esc를 누르면 닫힌다. */
export function Modal({ open, onClose, className, label, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={className}
      aria-label={label}
    >
      {children}
    </dialog>
  );
}

interface MacaronModalProps extends Omit<ModalProps, 'className'> {
  closeLabel: string;
}

/** 오른쪽 위에 X 버튼이 있는 마카롱 모달 (로그인, 프로필, 게시판 글 삭제) */
export function MacaronModal({ closeLabel, children, ...modalProps }: MacaronModalProps) {
  return (
    <Modal {...modalProps} className="modal macaron-modal">
      <button
        type="button"
        onClick={(e) => e.currentTarget.closest('dialog')?.close()}
        className="macaron-close"
        aria-label={closeLabel}
      >
        <CloseIcon className="macaron-close-icon" />
      </button>
      {children}
    </Modal>
  );
}
