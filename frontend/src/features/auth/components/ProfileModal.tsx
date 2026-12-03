import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import kakaoSymbolImage from '@/assets/kakao/kakao-symbol.svg';
import { useText } from '@/features/language/messages';
import { RANKINGS_QUERY_KEY } from '@/features/ranking/api';
import { isApiError } from '@/shared/api/client';
import { MacaronModal } from '@/shared/components/Modal';
import type { User } from '@/types/api';
import type { ModalControlProps } from '@/types/common';

import { deleteAccount, meQueryOptions, updateNickname } from '../api';

import { NicknameInput } from './NicknameInput';

interface ProfileModalProps extends ModalControlProps {
  me: User;
  /** 탈퇴에 성공했을 때 */
  onDeleted: () => void;
}

/** 내 프로필 창: 로그인 방식, 닉네임 변경, 멀티플레이 전적(승·패), 탈퇴(카카오 회원만) */
export function ProfileModal({ me, open, onClose, onDeleted }: ProfileModalProps) {
  const [confirmingWithdrawal, setConfirmingWithdrawal] = useState(false);
  // 닫을 때마다 늘려서, 저장하지 않고 입력하던 닉네임이 다시 열 때 남지 않게 한다.
  const [closeCount, setCloseCount] = useState(0);
  const queryClient = useQueryClient();
  const text = useText();

  const nicknameUpdate = useMutation({
    mutationFn: updateNickname,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      // 랭킹에 보이는 닉네임도 새로 불러온다.
      void queryClient.invalidateQueries({ queryKey: RANKINGS_QUERY_KEY });
    },
  });

  const withdrawal = useMutation({ mutationFn: deleteAccount, onSuccess: onDeleted });

  const handleClose = () => {
    nicknameUpdate.reset();
    withdrawal.reset();
    setConfirmingWithdrawal(false);
    setCloseCount((count) => count + 1);
    onClose();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nickname = new FormData(e.currentTarget).get('nickname');
    if (typeof nickname === 'string') nicknameUpdate.mutate(nickname.trim());
  };

  const totalGames = me.wins + me.losses;

  return (
    <MacaronModal
      open={open}
      onClose={handleClose}
      label={text.profile.title}
      closeLabel={text.profile.close}
    >
      <header className="macaron-header">
        {me.provider === 'kakao' ? (
          <p className="profile-provider">
            <img src={kakaoSymbolImage} alt="" className="profile-provider-icon" />
            {text.profile.kakaoLogin}
          </p>
        ) : (
          <p className="profile-provider profile-provider--guest">{text.profile.guest}</p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="profile-section profile-nickname">
        <label className="profile-label" htmlFor="profile-nickname">
          {text.profile.nickname}
        </label>
        <div className="profile-nickname-row">
          {/* 저장에 성공해 닉네임이 바뀌거나 창을 닫으면 key가 바뀌어 입력칸이 새 값으로 다시 그려진다. */}
          <NicknameInput
            key={`${me.nickname}-${closeCount}`}
            id="profile-nickname"
            required
            defaultValue={me.nickname}
          />
          <button
            type="submit"
            disabled={nicknameUpdate.isPending}
            className="action-button action-button--soft-sky"
          >
            {text.profile.change}
          </button>
        </div>
        {nicknameUpdate.isError && (
          <p className="form-error">
            {isApiError(nicknameUpdate.error, 409)
              ? text.profile.nicknameTaken
              : text.profile.changeError}
          </p>
        )}
        {nicknameUpdate.isSuccess && <p className="profile-success">{text.profile.changed}</p>}
      </form>

      <section className="profile-section">
        <p className="profile-label">{text.profile.battleRecord}</p>
        <div className="profile-record">
          <div className="profile-stat profile-stat--aqua">
            <p className="profile-stat-label">{text.profile.wins}</p>
            <p className="profile-stat-value">{me.wins}</p>
          </div>
          <div className="profile-stat profile-stat--coral">
            <p className="profile-stat-label">{text.profile.losses}</p>
            <p className="profile-stat-value">{me.losses}</p>
          </div>
          <div className="profile-stat profile-stat--sky">
            <p className="profile-stat-label">{text.profile.winRate}</p>
            <p className="profile-stat-value">
              {totalGames ? `${Math.round((me.wins / totalGames) * 100)}%` : '-'}
            </p>
          </div>
        </div>
      </section>

      {/* 탈퇴는 카카오 회원에게만 보여 준다. */}
      {me.provider === 'kakao' && (
        <section className="profile-section profile-withdrawal">
          {confirmingWithdrawal ? (
            <>
              <p className="multiline-text">{text.profile.withdrawDescription}</p>
              {withdrawal.isError && <p className="form-error">{text.profile.withdrawError}</p>}
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setConfirmingWithdrawal(false)}
                  className="action-button action-button--sky"
                >
                  {text.profile.withdrawCancel}
                </button>
                <button
                  type="button"
                  onClick={() => withdrawal.mutate()}
                  disabled={withdrawal.isPending}
                  className="action-button action-button--coral"
                >
                  {text.profile.withdraw}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingWithdrawal(true)}
              className="action-button action-button--gray"
            >
              {text.profile.withdraw}
            </button>
          )}
        </section>
      )}
    </MacaronModal>
  );
}
