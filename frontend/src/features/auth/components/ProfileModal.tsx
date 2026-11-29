import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type FormEvent } from 'react';

import { useText } from '@/features/language/messages';
import type { User } from '@/shared/api/types';

import { meQueryOptions, updateNickname } from '../api';

interface ProfileModalProps {
  me: User;
  open: boolean;
  onClose: () => void;
}

/** 내 프로필 창: 닉네임 변경, 멀티플레이 전적(승·패) */
export function ProfileModal({ me, open, onClose }: ProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    nicknameUpdate.reset();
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
      className="modal profile-modal"
      aria-label={text.profile.title}
    >
      {/* 오른쪽 위 X 닫기 버튼 */}
      <button
        type="button"
        onClick={() => dialogRef.current?.close()}
        className="profile-close"
        aria-label={text.profile.close}
      >
        <svg viewBox="0 0 24 24" className="profile-close-icon" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <header className="profile-header">
        <div className="profile-avatar">
          {me.profileImageUrl ? (
            <img src={me.profileImageUrl} alt="" className="profile-avatar-image" />
          ) : (
            me.nickname.charAt(0)
          )}
        </div>
        <h2 className="profile-name">{me.nickname}</h2>
      </header>

      <form onSubmit={handleSubmit} className="profile-card profile-card--lilac">
        <label className="profile-label" htmlFor="profile-nickname">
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
            className="profile-input"
          />
          <button type="submit" disabled={nicknameUpdate.isPending} className="profile-submit">
            {text.profile.change}
          </button>
        </div>
        {nicknameUpdate.isError && <p className="form-error">{text.profile.changeError}</p>}
        {nicknameUpdate.isSuccess && <p className="profile-success">{text.profile.changed}</p>}
      </form>

      <section className="profile-section">
        <p className="profile-label">{text.profile.battleRecord}</p>
        <div className="profile-record">
          <div className="profile-stat profile-stat--sky">
            <p className="profile-stat-label">{text.profile.wins}</p>
            <p className="profile-record-value">{me.wins}</p>
          </div>
          <div className="profile-stat profile-stat--rose">
            <p className="profile-stat-label">{text.profile.losses}</p>
            <p className="profile-record-value">{me.losses}</p>
          </div>
          <div className="profile-stat profile-stat--aqua">
            <p className="profile-stat-label">{text.profile.winRate}</p>
            <p className="profile-record-value">
              {totalGames ? `${Math.round((me.wins / totalGames) * 100)}%` : '-'}
            </p>
          </div>
        </div>
      </section>
    </dialog>
  );
}
