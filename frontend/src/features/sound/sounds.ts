import backgroundMusic1Url from '@/assets/sounds/background-music-1.mp3';
import backgroundMusic2Url from '@/assets/sounds/background-music-2.mp3';
import backgroundMusic3Url from '@/assets/sounds/background-music-3.mp3';
import backgroundMusic4Url from '@/assets/sounds/background-music-4.mp3';
import backgroundMusic5Url from '@/assets/sounds/background-music-5.mp3';
import battleCountdownSoundUrl from '@/assets/sounds/battle-countdown-ticks.mp3';
import battleEndSoundUrl from '@/assets/sounds/battle-end.mp3';
import battleMusic1Url from '@/assets/sounds/battle-music-1.mp3';
import battleMusic2Url from '@/assets/sounds/battle-music-2.mp3';
import battleMusic3Url from '@/assets/sounds/battle-music-3.mp3';
import battleStartSoundUrl from '@/assets/sounds/battle-start.mp3';
import battleTimeWarningSoundUrl from '@/assets/sounds/battle-time-warning.mp3';
import clickSoundUrl from '@/assets/sounds/click.mp3';
import dropSoundUrl from '@/assets/sounds/drop.mp3';
import finalStageSoundUrl from '@/assets/sounds/final-stage.mp3';
import rankChangeSoundUrl from '@/assets/sounds/rank-change.mp3';
import singleGameEndSoundUrl from '@/assets/sounds/single-game-end.mp3';
import type { MusicMode } from '@/types/sound';

import { useSoundStore } from './store';

/**
 * 혼자 하기·대전의 배경음악 목록. 메뉴에 보이는 곡 이름은 언어에 맞게 순서 번호로 만든다. (messages.ts의 sound.track)
 * 파일마다 녹음된 크기가 달라서 volume(0 ~ 1)을 곡별로 맞춘다.
 */
export const BACKGROUND_MUSIC_TRACKS: Record<MusicMode, { url: string; volume: number }[]> = {
  single: [
    { url: backgroundMusic1Url, volume: 0.08 },
    { url: backgroundMusic2Url, volume: 0.08 },
    { url: backgroundMusic3Url, volume: 0.3 },
    { url: backgroundMusic4Url, volume: 0.3 },
    { url: backgroundMusic5Url, volume: 0.15 },
  ],
  battle: [
    { url: battleMusic1Url, volume: 0.1 },
    { url: battleMusic2Url, volume: 0.06 },
    { url: battleMusic3Url, volume: 0.1 },
  ],
};

// 효과음은 미리 풀어 둔 AudioBuffer를 재생한다. 모바일에서 Audio 요소는 연달아 재생하면 끊기거나 늦게 나기 때문이다.
// 배경음악의 AudioContext는 음악이 멈출 때 함께 멈추므로, 효과음은 따로 둔다.
const effectContext = new AudioContext();

function resumeEffectContext() {
  effectContext.resume().catch(() => {});
}

// 터치 기기에서는 화면을 누른 적이 있어야 소리가 난다. 누르는 순간 미리 깨워 둔다.
document.addEventListener('pointerdown', resumeEffectContext, true);
document.addEventListener('pointerup', resumeEffectContext, true);
document.addEventListener('touchend', resumeEffectContext, true);

function createEffect(url: string, volume: number, startSeconds = 0) {
  const gain = effectContext.createGain();
  gain.gain.value = volume;
  gain.connect(effectContext.destination);
  const effect = {
    buffer: null as AudioBuffer | null,
    gain,
    startSeconds,
    playing: new Set<AudioBufferSourceNode>(),
  };
  fetch(url)
    .then((response) => response.arrayBuffer())
    .then((data) => effectContext.decodeAudioData(data))
    .then((buffer) => {
      effect.buffer = buffer;
    })
    .catch(() => {});
  return effect;
}

/** 효과음. 파일마다 녹음된 크기가 달라서 크기(0 ~ 1)를 따로 맞춘다. */
const EFFECTS = {
  /** 디저트를 떨어뜨릴 때 */
  drop: createEffect(dropSoundUrl, 0.03),
  /** 버튼·링크를 마우스로 누를 때. 파일 앞부분의 무음(초)을 건너뛰어야 누르는 순간 바로 들린다. */
  click: createEffect(clickSoundUrl, 0.1, 0.06),
  /** 마지막 단계(11) 디저트가 만들어질 때, 그리고 11단계끼리 합쳐질 때 */
  finalStage: createEffect(finalStageSoundUrl, 0.2),
  /** 혼자 하기 게임이 끝났을 때 */
  singleGameEnd: createEffect(singleGameEndSoundUrl, 0.08),
  /** 1:1 대전이 시작될 때 */
  battleStart: createEffect(battleStartSoundUrl, 0.3),
  /** 1:1 대전이 끝났을 때 */
  battleEnd: createEffect(battleEndSoundUrl, 0.06),
  /** 1:1 대전에서 남은 시간이 1분이 되었을 때 */
  battleTimeWarning: createEffect(battleTimeWarningSoundUrl, 0.2),
  /** 1:1 대전 종료 5초 전부터 끝날 때까지 나는 초침 소리 */
  battleCountdown: createEffect(battleCountdownSoundUrl, 0.2),
  /** 누군가 1~3등 기록을 세워 알림창이 뜰 때 */
  rankChange: createEffect(rankChangeSoundUrl, 0.08),
};

/** 효과음 재생. 빠르게 연달아 불러도 처음부터 다시 재생한다. 효과음을 끄면 나지 않는다. */
export function playEffect(name: keyof typeof EFFECTS) {
  if (!useSoundStore.getState().effectsEnabled) return;
  const effect = EFFECTS[name];
  if (!effect.buffer) return;
  resumeEffectContext();
  const source = effectContext.createBufferSource();
  source.buffer = effect.buffer;
  source.connect(effect.gain);
  source.onended = () => effect.playing.delete(source);
  effect.playing.add(source);
  source.start(0, effect.startSeconds);
}

/** 재생 중인 효과음을 멈춘다. */
export function stopEffect(name: keyof typeof EFFECTS) {
  const effect = EFFECTS[name];
  effect.playing.forEach((source) => source.stop());
  effect.playing.clear();
}
