import { useEffect } from 'react';

import { BACKGROUND_MUSIC_URLS, BACKGROUND_MUSIC_VOLUME } from './sounds';
import { useSoundStore } from './store';

/**
 * active인 동안(플레이 중) 배경음악을 반복 재생한다.
 * 곡을 고르지 않았으면 시작할 때마다 목록(sounds.ts의 BACKGROUND_MUSIC_URLS) 중 하나를 무작위로 고른다.
 */
export function useBackgroundMusic(active: boolean) {
  const musicEnabled = useSoundStore((state) => state.musicEnabled);
  const musicTrackIndex = useSoundStore((state) => state.musicTrackIndex);

  useEffect(() => {
    if (!active || !musicEnabled) return;
    const trackIndex = musicTrackIndex ?? Math.floor(Math.random() * BACKGROUND_MUSIC_URLS.length);
    const trackUrl = BACKGROUND_MUSIC_URLS[trackIndex];
    if (!trackUrl) return;
    const music = new Audio(trackUrl);
    music.loop = true;
    music.volume = BACKGROUND_MUSIC_VOLUME;

    const play = () => music.play().catch(() => {});
    play();
    // 주소를 직접 열어 아직 페이지를 누르지 않았으면 브라우저가 자동 재생을 막는다. 첫 클릭 때 다시 시도한다.
    document.addEventListener('pointerdown', play, { once: true });

    return () => {
      document.removeEventListener('pointerdown', play);
      music.pause();
    };
  }, [active, musicEnabled, musicTrackIndex]);
}
