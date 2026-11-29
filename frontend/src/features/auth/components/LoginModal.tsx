import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useText } from '@/features/language/messages';
import { useLanguageStore } from '@/features/language/store';
import { KakaoIcon } from '@/shared/components/KakaoIcon';

import { KAKAO_LOGIN_URL, loginAsGuest, meQueryOptions } from '../api';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  /** 비회원 로그인에 성공했을 때 */
  onLoggedIn: () => void;
}

/** 로그인 모달. 카카오 로그인은 페이지 이동, 비회원은 서버가 정한 랜덤 닉네임으로 바로 로그인한다. */
export function LoginModal({ open, onClose, onLoggedIn }: LoginModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const text = useText();
  const language = useLanguageStore((state) => state.language);

  const guestLogin = useMutation({
    mutationFn: loginAsGuest,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      // 게시판에서 지울 수 있는 글이 달라진다.
      void queryClient.invalidateQueries({ queryKey: ['board'] });
      onLoggedIn();
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    guestLogin.reset();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      // 바깥(배경)을 누르면 닫는다.
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      className="modal"
    >
      <div className="login">
        <h2 className="page-title">{text.login.title}</h2>

        <div className="login-form">
          <a href={KAKAO_LOGIN_URL} className="button button-block button-kakao">
            <KakaoIcon className="button-kakao-icon" />
            {text.login.kakao}
          </a>
          <button
            type="button"
            onClick={() => guestLogin.mutate(language)}
            disabled={guestLogin.isPending}
            className="button button-block button-primary"
          >
            {text.login.guest}
          </button>
          {guestLogin.isError && <p className="form-error">{text.login.error}</p>}
        </div>

        <button type="button" onClick={() => dialogRef.current?.close()} className="modal-close">
          {text.login.close}
        </button>
      </div>
    </dialog>
  );
}
