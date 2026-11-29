import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useText } from '@/features/language/messages';
import { useLanguageStore } from '@/features/language/store';

import { KAKAO_LOGIN_URL, loginAsGuest, meQueryOptions } from '../api';
import { createRandomNickname } from '../randomNickname';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  /** 비회원 로그인에 성공했을 때 */
  onLoggedIn: () => void;
}

/** 로그인 모달. 카카오 로그인은 페이지 이동, 비회원은 닉네임(랜덤 기본값)을 받아 바로 로그인한다. */
export function LoginModal({ open, onClose, onLoggedIn }: LoginModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** 비회원 닉네임 입력칸의 기본값. 값이 있으면 닉네임 입력 단계다. */
  const [defaultNickname, setDefaultNickname] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const text = useText();
  const language = useLanguageStore((state) => state.language);

  const guestLogin = useMutation({
    mutationFn: loginAsGuest,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      onLoggedIn();
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    setDefaultNickname(null);
    guestLogin.reset();
    onClose();
  };

  const handleGuestSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nickname = new FormData(e.currentTarget).get('nickname');
    if (typeof nickname === 'string') guestLogin.mutate(nickname.trim());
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

        {defaultNickname !== null ? (
          <form className="login-form" onSubmit={handleGuestSubmit}>
            <input
              name="nickname"
              placeholder={text.login.nicknamePlaceholder}
              required
              minLength={2}
              maxLength={12}
              pattern="[가-힣a-zA-Z0-9]+"
              defaultValue={defaultNickname}
              autoFocus
              onFocus={(e) => e.currentTarget.select()}
              className="input"
            />
            {guestLogin.isError && <p className="form-error">{text.login.error}</p>}
            <button
              type="submit"
              disabled={guestLogin.isPending}
              className="button button-block button-primary"
            >
              {text.login.start}
            </button>
          </form>
        ) : (
          <div className="login-form">
            <a href={KAKAO_LOGIN_URL} className="button button-block button-kakao">
              {text.login.kakao}
            </a>
            <button
              type="button"
              onClick={() => setDefaultNickname(createRandomNickname(language))}
              className="button button-block button-primary"
            >
              {text.login.guest}
            </button>
          </div>
        )}

        <button type="button" onClick={() => dialogRef.current?.close()} className="modal-close">
          {text.login.close}
        </button>
      </div>
    </dialog>
  );
}
