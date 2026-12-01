import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import kakaoButtonEnglishImage from '@/assets/kakao/kakao-sync-en.svg';
import kakaoButtonKoreanImage from '@/assets/kakao/kakao-sync-ko.svg';
import { COMMENTS_QUERY_KEY } from '@/features/board/api';
import { useText } from '@/features/language/messages';
import { useLanguageStore } from '@/features/language/store';
import { isApiError } from '@/shared/api/client';
import { MacaronModal } from '@/shared/components/Modal';
import type { Language, ModalControlProps } from '@/types/common';

import { IS_ITCH_BUILD } from '@/shared/config/itch';

import { KAKAO_LOGIN_URL, loginAsGuest, meQueryOptions, suggestGuestNickname } from '../api';

import { NicknameInput } from './NicknameInput';
import { WarningIcon } from './WarningIcon';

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

/** 로그인 모달. 카카오 로그인은 페이지 이동, 비회원은 닉네임을 정하는 단계를 거쳐 로그인한다. */
export function LoginModal({ open, onClose, onLoggedIn }: LoginModalProps) {
  /** 닉네임 입력 칸에 미리 채울 값. 값이 있으면 비회원 닉네임을 정하는 단계다. */
  const [defaultNickname, setDefaultNickname] = useState<string | null>(null);
  /** 이미 있는 비회원의 닉네임을 입력했을 때 그 닉네임. 값이 있으면 이전 기록을 이어서 할지 묻는다. */
  const [existingNickname, setExistingNickname] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const text = useText();
  const language = useLanguageStore((state) => state.language);

  const guestLogin = useMutation({
    mutationFn: loginAsGuest,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      // 게시판에서 지울 수 있는 글이 달라진다.
      void queryClient.invalidateQueries({ queryKey: COMMENTS_QUERY_KEY });
      onLoggedIn();
    },
    onError: (error, { nickname }) => {
      if (!nickname || !isApiError(error, 409)) return;
      // '아니요'를 누르면 입력했던 닉네임을 고칠 수 있게 남겨 둔다.
      setDefaultNickname(nickname);
      setExistingNickname(nickname);
    },
  });

  const suggestion = useMutation({
    mutationFn: suggestGuestNickname,
    onSuccess: ({ nickname }) => setDefaultNickname(nickname),
    // 추천을 받지 못해도 빈 칸으로 넘어간다. 비워 두면 서버가 랜덤 닉네임을 붙인다.
    onError: () => setDefaultNickname(''),
  });

  const cancelContinue = () => {
    guestLogin.reset();
    setExistingNickname(null);
  };

  const handleClose = () => {
    cancelContinue();
    setDefaultNickname(null);
    onClose();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nickname = String(new FormData(e.currentTarget).get('nickname')).trim();
    guestLogin.mutate({ language, nickname: nickname || undefined });
  };

  const loginErrorMessage = isApiError(guestLogin.error, 403)
    ? text.profile.nicknameTaken
    : text.login.error;

  return (
    <MacaronModal
      open={open}
      onClose={handleClose}
      label={text.login.title}
      closeLabel={text.login.close}
    >
      <div className="login">
        <h2 className="page-title">{text.login.title}</h2>

        {existingNickname !== null ? (
          <div className="login-form">
            <p className="login-question">{text.login.continueQuestion(existingNickname)}</p>
            {guestLogin.isError && !isApiError(guestLogin.error, 409) && (
              <p className="form-error">{loginErrorMessage}</p>
            )}
            <div className="login-answers">
              <button
                type="button"
                onClick={cancelContinue}
                className="action-button action-button--coral"
              >
                {text.login.continueNo}
              </button>
              <button
                type="button"
                onClick={() =>
                  guestLogin.mutate({
                    language,
                    nickname: existingNickname,
                    continueExisting: true,
                  })
                }
                disabled={guestLogin.isPending}
                className="action-button action-button--sky"
              >
                {text.login.continueYes}
              </button>
            </div>
            <p className="login-warning">
              <WarningIcon className="login-warning-icon" />
              {text.login.continueWarning}
            </p>
          </div>
        ) : defaultNickname !== null ? (
          <form onSubmit={handleSubmit} className="login-form">
            <NicknameInput
              placeholder={text.login.nicknamePlaceholder}
              aria-label={text.profile.nickname}
              defaultValue={defaultNickname}
              autoFocus
            />
            <p className="login-hint">{text.login.continueHint}</p>
            <button
              type="submit"
              disabled={guestLogin.isPending}
              className="game-button game-button--purple"
            >
              {text.login.start}
            </button>
            {guestLogin.isError && <p className="form-error">{loginErrorMessage}</p>}
          </form>
        ) : (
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
              onClick={() => suggestion.mutate(language)}
              disabled={suggestion.isPending}
              className="button login-guest login-guest--gray"
            >
              {text.login.guest}
            </button>
          </div>
        )}
      </div>
    </MacaronModal>
  );
}
