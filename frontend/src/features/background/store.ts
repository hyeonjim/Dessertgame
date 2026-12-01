import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { PLAY_BACKGROUNDS, type PlayBackground } from './backgrounds';

interface BackgroundSettings {
  /** 고른 배경 id. null이면 랜덤(판마다 새로 뽑는다) */
  backgroundId: PlayBackground['id'] | null;
  selectBackground: (backgroundId: PlayBackground['id'] | null) => void;
}

/** 플레이 배경 설정. 다음에 들어와도 유지되도록 이 브라우저(localStorage)에 저장한다. */
export const useBackgroundStore = create<BackgroundSettings>()(
  persist(
    (set) => ({
      backgroundId: null,
      selectBackground: (backgroundId) => set({ backgroundId }),
    }),
    {
      name: 'dessertgame-background',
      // 목록에서 사라진 배경이 저장돼 있으면 랜덤으로 되돌린다
      merge: (persisted, current) => {
        const saved = (persisted as Partial<BackgroundSettings> | undefined)?.backgroundId;
        const valid = PLAY_BACKGROUNDS.some((background) => background.id === saved);
        return { ...current, backgroundId: valid && saved ? saved : null };
      },
    },
  ),
);
