import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

import type { ClassNameProps, ModalControlProps } from '@/types/common';

import { CloseIcon } from './CloseIcon';

interface ModalProps extends ModalControlProps, ClassNameProps {
  label: string;
  children: ReactNode;
}

/** 창 바깥(어두운 영역)에서 생긴 마우스·터치인지. 창 안쪽 여백도 target은 dialog라 좌표로 가린다. */
function isOutsideDialog({
  target,
  currentTarget,
  clientX,
  clientY,
}: MouseEvent<HTMLDialogElement>) {
  if (target !== currentTarget) return false;
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}

/** 모달 창 (<dialog>). 바깥을 누르거나 Esc를 누르면 닫힌다. */
export function Modal({ open, onClose, className, label, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // 창 안에서 글자를 끌어 선택하다 바깥에서 떼도 click이 생기므로, 누르기 시작한 곳을 기억한다.
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onClick={(e) => {
        if (pressedOutsideRef.current && isOutsideDialog(e)) e.currentTarget.close();
        pressedOutsideRef.current = false;
      }}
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
