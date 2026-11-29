import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SoundSettings {
  musicEnabled: boolean;
  effectsEnabled: boolean;
  /** 고른 배경음악 번호(0부터). null이면 판마다 무작위로 고른다. */
  musicTrackIndex: number | null;
  toggleMusic: () => void;
  toggleEffects: () => void;
  selectMusicTrack: (trackIndex: number | null) => void;
}

/** 배경음악·효과음 설정. 다음에 들어와도 유지되도록 이 브라우저(localStorage)에 저장한다. */
export const useSoundStore = create<SoundSettings>()(
  persist(
    (set) => ({
      musicEnabled: true,
      effectsEnabled: true,
      musicTrackIndex: null,
      toggleMusic: () => set((state) => ({ musicEnabled: !state.musicEnabled })),
      toggleEffects: () => set((state) => ({ effectsEnabled: !state.effectsEnabled })),
      // 곡을 고르면 꺼져 있던 배경음악도 켠다.
      selectMusicTrack: (musicTrackIndex) => set({ musicTrackIndex, musicEnabled: true }),
    }),
    { name: 'dessertgame-sound' },
  ),
);
