import beachBackground from '@/assets/backgrounds/beach.webp';
import harborBackground from '@/assets/backgrounds/harbor.webp';
import meadowBackground from '@/assets/backgrounds/meadow.webp';
import mountainBackground from '@/assets/backgrounds/mountain.webp';
import nightBackground from '@/assets/backgrounds/night.webp';
import roomBackground from '@/assets/backgrounds/room.webp';

export interface PlayBackground {
  /** 문구(text.background[id])와 저장값으로 쓰는 이름 */
  id: 'beach' | 'meadow' | 'mountain' | 'harbor' | 'night' | 'room';
  url: string;
  /** 어두운 배경이면 true. 글자색 등을 어두운 화면용으로 바꾼다. */
  dark: boolean;
}

/**
 * 플레이 배경 후보. 투명도는 CSS(.play-background)에서 0.4로 일괄 적용한다.
 * 구름(play.webp)은 메인 화면, 달 표면(moon.webp)은 대전 화면 전용 배경이라 넣지 않는다.
 */
export const PLAY_BACKGROUNDS: readonly PlayBackground[] = [
  { id: 'beach', url: beachBackground, dark: false },
  { id: 'meadow', url: meadowBackground, dark: false },
  { id: 'mountain', url: mountainBackground, dark: false },
  { id: 'harbor', url: harborBackground, dark: false },
  { id: 'night', url: nightBackground, dark: true },
  { id: 'room', url: roomBackground, dark: false },
];
