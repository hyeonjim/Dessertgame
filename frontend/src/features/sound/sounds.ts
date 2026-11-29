import backgroundMusic1Url from '@/assets/sounds/background-music-1.mp3';
import backgroundMusic2Url from '@/assets/sounds/background-music-2.mp3';
import backgroundMusic3Url from '@/assets/sounds/background-music-3.mp3';
import backgroundMusic4Url from '@/assets/sounds/background-music-4.mp3';
import backgroundMusic5Url from '@/assets/sounds/background-music-5.mp3';
import dropSoundUrl from '@/assets/sounds/drop.mp3';

import { useSoundStore } from './store';

/** 효과음 크기 (0 ~ 1) */
const DROP_SOUND_VOLUME = 0.1;
/** 배경음악 크기 (0 ~ 1) */
export const BACKGROUND_MUSIC_VOLUME = 0.3;

export const BACKGROUND_MUSIC = [
  { title: '배경음악1', url: backgroundMusic1Url },
  { title: '배경음악2', url: backgroundMusic2Url },
  { title: '배경음악3', url: backgroundMusic3Url },
  { title: '배경음악4', url: backgroundMusic4Url },
  { title: '배경음악5', url: backgroundMusic5Url },
];

const dropSound = new Audio(dropSoundUrl);
dropSound.volume = DROP_SOUND_VOLUME;

/** 디저트를 떨어뜨릴 때 나는 소리. 빠르게 연달아 눌러도 처음부터 다시 재생한다. 효과음을 끄면 나지 않는다. */
export function playDropSound() {
  if (!useSoundStore.getState().effectsEnabled) return;
  dropSound.currentTime = 0;
  // 브라우저가 소리를 막으면(사용자가 아직 페이지를 누르지 않은 경우 등) 조용히 넘어간다.
  dropSound.play().catch(() => {});
}
