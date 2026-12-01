import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { MusicMode } from '@/types/sound';

interface SoundSettings {
  musicEnabled: boolean;
  effectsEnabled: boolean;
  /** 목록별로 고른 배경음악 번호(0부터). null이면 랜덤재생 */
  musicTrackIndex: number | null;
  battleTrackIndex: number | null;
  /** 배경음악 크기(0 ~ 100). 50이면 곡별로 맞춰 둔 크기 그대로 들린다. */
  musicVolume: number;
  turnOffMusic: () => void;
  toggleEffects: () => void;
  selectMusicTrack: (mode: MusicMode, trackIndex: number | null) => void;
  setMusicVolume: (volume: number) => void;
}

/** 배경음악·효과음 설정. 다음에 들어와도 유지되도록 이 브라우저(localStorage)에 저장한다. */
export const useSoundStore = create<SoundSettings>()(
  persist(
    (set) => ({
      musicEnabled: true,
      effectsEnabled: true,
      musicTrackIndex: null,
      battleTrackIndex: null,
      musicVolume: 30,
      turnOffMusic: () => set({ musicEnabled: false }),
      toggleEffects: () => set((state) => ({ effectsEnabled: !state.effectsEnabled })),
      // 곡을 고르면 꺼져 있던 배경음악도 켠다.
      selectMusicTrack: (mode, trackIndex) =>
        set({
          [mode === 'battle' ? 'battleTrackIndex' : 'musicTrackIndex']: trackIndex,
          musicEnabled: true,
        }),
      // 꺼진 채로 크기를 조절하면 다시 켠다.
      setMusicVolume: (musicVolume) => set({ musicVolume, musicEnabled: true }),
    }),
    { name: 'dessertgame-sound' },
  ),
);
