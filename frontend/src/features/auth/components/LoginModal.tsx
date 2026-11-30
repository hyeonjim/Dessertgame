import { useMutation, useQueryClient } from '@tanstack/react-query';

import kakaoButtonEnglishImage from '@/assets/kakao/kakao-sync-en.svg';
import kakaoButtonKoreanImage from '@/assets/kakao/kakao-sync-ko.svg';
import { commentsQueryOptions } from '@/features/board/api';
import { useText } from '@/features/language/messages';
import { useLanguageStore } from '@/features/language/store';
import { Modal } from '@/shared/components/Modal';
import type { Language, ModalControlProps } from '@/types/common';

import { IS_ITCH_BUILD } from '@/shared/config/itch';

import { KAKAO_LOGIN_URL, loginAsGuest, meQueryOptions } from '../api';

/**
 * 카카오싱크 공식 버튼 이미지. 비율·색·문구를 바꾸면 안 된다.
 * 가이드: https://developers.kakao.com/docs/ko/kakaosync/design-guide
 */
const KAKAO_BUTTON_IMAGES: Record<Language, string> = {
  ko: kakaoButtonKoreanImage,
  en: kakaoButtonEnglishImage,
};

interface LoginModalProps extends ModalControlProps {
  /** 비회원 로그인에 성공했을 때 */
  onLoggedIn: () => void;
}

/** 로그인 모달. 카카오 로그인은 페이지 이동, 비회원은 서버가 정한 랜덤 닉네임으로 바로 로그인한다. */
export function LoginModal({ open, onClose, onLoggedIn }: LoginModalProps) {
  const queryClient = useQueryClient();
  const text = useText();
  const language = useLanguageStore((state) => state.language);

  const guestLogin = useMutation({
    mutationFn: loginAsGuest,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      // 게시판에서 지울 수 있는 글이 달라진다.
      void queryClient.invalidateQueries({ queryKey: commentsQueryOptions.queryKey });
      onLoggedIn();
    },
  });

  const handleClose = () => {
    guestLogin.reset();
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} className="modal" label={text.login.title}>
      <div className="login">
        <h2 className="page-title">{text.login.title}</h2>

        <div className="login-form">
          {/* 카카오 로그인은 iframe 안에서 열리지 않아 itch.io 빌드에서는 숨긴다. */}
          {!IS_ITCH_BUILD && (
            <a href={KAKAO_LOGIN_URL} className="login-kakao">
              <img
                src={KAKAO_BUTTON_IMAGES[language]}
                alt={text.login.kakao}
                className="login-kakao-image"
              />
            </a>
          )}
          <button
            type="button"
            onClick={() => guestLogin.mutate(language)}
            disabled={guestLogin.isPending}
            className="button button-primary login-guest"
          >
            {text.login.guest}
          </button>
          {guestLogin.isError && <p className="form-error">{text.login.error}</p>}
        </div>

        <button type="button" onClick={handleClose} className="login-close">
          {text.login.close}
        </button>
      </div>
    </Modal>
  );
}
