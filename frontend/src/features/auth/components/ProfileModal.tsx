import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useText } from '@/features/language/messages';
import type { User } from '@/shared/api/types';
import { KakaoIcon } from '@/shared/components/KakaoIcon';
import { ModalCloseButton } from '@/shared/components/ModalCloseButton';

import { deleteAccount, meQueryOptions, updateNickname } from '../api';

interface ProfileModalProps {
  me: User;
  open: boolean;
  onClose: () => void;
  /** 탈퇴에 성공했을 때 */
  onDeleted: () => void;
}

/** 내 프로필 창: 로그인 방식, 닉네임 변경, 멀티플레이 전적(승·패), 탈퇴(카카오 회원만) */
export function ProfileModal({ me, open, onClose, onDeleted }: ProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirmingWithdrawal, setConfirmingWithdrawal] = useState(false);
  const queryClient = useQueryClient();
  const text = useText();

  const nicknameUpdate = useMutation({
    mutationFn: updateNickname,
    onSuccess: (user) => {
      queryClient.setQueryData(meQueryOptions.queryKey, user);
      // 랭킹에 보이는 닉네임도 새로 불러온다.
      void queryClient.invalidateQueries({ queryKey: ['rankings'] });
    },
  });

  const withdrawal = useMutation({ mutationFn: deleteAccount, onSuccess: onDeleted });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    nicknameUpdate.reset();
    withdrawal.reset();
    setConfirmingWithdrawal(false);
    onClose();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nickname = new FormData(e.currentTarget).get('nickname');
    if (typeof nickname === 'string') nicknameUpdate.mutate(nickname.trim());
  };

  const totalGames = me.wins + me.losses;

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      // 바깥(배경)을 누르면 닫는다.
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      className="modal macaron-modal"
      aria-label={text.profile.title}
    >
      <ModalCloseButton label={text.profile.close} />

      <header className="macaron-header">
        {me.provider === 'kakao' ? (
          <p className="profile-provider profile-provider--kakao">
            <KakaoIcon className="profile-provider-icon" />
            {text.profile.kakaoLogin}
          </p>
        ) : (
          <p className="profile-provider profile-provider--guest">{text.profile.guest}</p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="macaron-card">
        <label className="macaron-label" htmlFor="profile-nickname">
          {text.profile.nickname}
        </label>
        <div className="profile-nickname-row">
          {/* 저장에 성공해 닉네임이 바뀌면 key가 바뀌어 입력칸이 새 값으로 다시 그려진다. */}
          <input
            key={me.nickname}
            id="profile-nickname"
            name="nickname"
            required
            minLength={2}
            maxLength={12}
            pattern="[가-힣a-zA-Z0-9]+"
            defaultValue={me.nickname}
            className="macaron-input"
          />
          <button
            type="submit"
            disabled={nicknameUpdate.isPending}
            className="macaron-submit macaron-submit--soft"
          >
            {text.profile.change}
          </button>
        </div>
        {nicknameUpdate.isError && <p className="form-error">{text.profile.changeError}</p>}
        {nicknameUpdate.isSuccess && <p className="profile-success">{text.profile.changed}</p>}
      </form>

      <section className="profile-section">
        <p className="macaron-label">{text.profile.battleRecord}</p>
        <div className="profile-record">
          <div className="profile-stat profile-stat--aqua">
            <p className="profile-stat-label">{text.profile.wins}</p>
            <p className="profile-record-value">{me.wins}</p>
          </div>
          <div className="profile-stat profile-stat--rose">
            <p className="profile-stat-label">{text.profile.losses}</p>
            <p className="profile-record-value">{me.losses}</p>
          </div>
          <div className="profile-stat profile-stat--sky">
            <p className="profile-stat-label">{text.profile.winRate}</p>
            <p className="profile-record-value">
              {totalGames ? `${Math.round((me.wins / totalGames) * 100)}%` : '-'}
            </p>
          </div>
        </div>
      </section>

      {/* 탈퇴는 카카오 회원에게만 보여 준다. */}
      {me.provider === 'kakao' && (
        <section className="profile-withdrawal">
          {confirmingWithdrawal ? (
            <>
              <p className="board-text">{text.profile.withdrawDescription}</p>
              {withdrawal.isError && <p className="form-error">{text.profile.withdrawError}</p>}
              <div className="board-delete-actions">
                <button
                  type="button"
                  onClick={() => setConfirmingWithdrawal(false)}
                  className="macaron-submit"
                >
                  {text.profile.withdrawCancel}
                </button>
                <button
                  type="button"
                  onClick={() => withdrawal.mutate()}
                  disabled={withdrawal.isPending}
                  className="board-delete-confirm"
                >
                  {text.profile.withdraw}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingWithdrawal(true)}
              className="profile-withdraw"
            >
              {text.profile.withdraw}
            </button>
          )}
        </section>
      )}
    </dialog>
  );
}
