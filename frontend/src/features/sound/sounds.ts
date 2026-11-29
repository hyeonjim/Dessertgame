import backgroundMusic1Url from '@/assets/sounds/background-music-1.mp3';
import backgroundMusic2Url from '@/assets/sounds/background-music-2.mp3';
import backgroundMusic3Url from '@/assets/sounds/background-music-3.mp3';
import backgroundMusic4Url from '@/assets/sounds/background-music-4.mp3';
import backgroundMusic5Url from '@/assets/sounds/background-music-5.mp3';
import battleEndSoundUrl from '@/assets/sounds/battle-end.mp3';
import battleStartSoundUrl from '@/assets/sounds/battle-start.mp3';
import clickSoundUrl from '@/assets/sounds/click.wav';
import dropSoundUrl from '@/assets/sounds/drop.mp3';
import finalStageSoundUrl from '@/assets/sounds/final-stage.mp3';
import singleGameEndSoundUrl from '@/assets/sounds/single-game-end.mp3';

import { useSoundStore } from './store';

/** 효과음 크기 (0 ~ 1) */
const DROP_SOUND_VOLUME = 0.1;
const CLICK_SOUND_VOLUME = 0.1;
/** 대전 시작 알림음 크기 */
const START_SOUND_VOLUME = 0.3;
/** 혼자 하기 게임 끝 알림음 크기 */
const SINGLE_GAME_END_SOUND_VOLUME = 0.08;
/** 대전 끝 알림음 크기 */
const BATTLE_END_SOUND_VOLUME = 0.06;
/** 마지막 단계(11)를 완성했을 때의 효과음 크기 */
const FINAL_STAGE_SOUND_VOLUME = 0.1;
/** 클릭음 파일 앞부분의 무음 길이(초). 건너뛰어야 누르는 순간 바로 들린다. */
const CLICK_SOUND_START_SECONDS = 0.095;
/**
 * 배경음악 목록. 메뉴에 보이는 곡 이름은 언어에 맞게 순서 번호로 만든다. (messages.ts의 sound.track)
 * 파일마다 녹음된 크기가 달라서 volume(0 ~ 1)을 곡별로 맞춘다.
 */
export const BACKGROUND_MUSIC_TRACKS = [
  { url: backgroundMusic1Url, volume: 0.08 },
  { url: backgroundMusic2Url, volume: 0.08 },
  { url: backgroundMusic3Url, volume: 0.3 },
  { url: backgroundMusic4Url, volume: 0.3 },
  { url: backgroundMusic5Url, volume: 0.15 },
];

const dropSound = new Audio(dropSoundUrl);
dropSound.volume = DROP_SOUND_VOLUME;

const clickSound = new Audio(clickSoundUrl);
clickSound.volume = CLICK_SOUND_VOLUME;

const battleStartSound = new Audio(battleStartSoundUrl);
battleStartSound.volume = START_SOUND_VOLUME;

const singleGameEndSound = new Audio(singleGameEndSoundUrl);
singleGameEndSound.volume = SINGLE_GAME_END_SOUND_VOLUME;

const battleEndSound = new Audio(battleEndSoundUrl);
battleEndSound.volume = BATTLE_END_SOUND_VOLUME;

const finalStageSound = new Audio(finalStageSoundUrl);
finalStageSound.volume = FINAL_STAGE_SOUND_VOLUME;

/** 빠르게 연달아 눌러도 처음부터 다시 재생한다. 효과음을 끄면 나지 않는다. */
function playEffect(sound: HTMLAudioElement, startSeconds = 0) {
  if (!useSoundStore.getState().effectsEnabled) return;
  sound.currentTime = startSeconds;
  // 브라우저가 소리를 막으면(사용자가 아직 페이지를 누르지 않은 경우 등) 조용히 넘어간다.
  sound.play().catch(() => {});
}

/** 디저트를 떨어뜨릴 때 나는 소리 */
export function playDropSound() {
  playEffect(dropSound);
}

/** 마지막 단계(11) 디저트가 만들어질 때 나는 소리 */
export function playFinalStageSound() {
  playEffect(finalStageSound);
}

/** 게임 보드 밖을 마우스로 누를 때 나는 소리 */
export function playClickSound() {
  playEffect(clickSound, CLICK_SOUND_START_SECONDS);
}

/** 혼자 하기 게임이 끝났을 때 나는 소리 */
export function playSingleGameEndSound() {
  playEffect(singleGameEndSound);
}

/** 1:1 대전이 시작될 때 나는 소리 */
export function playBattleStartSound() {
  playEffect(battleStartSound);
}

/** 1:1 대전이 끝났을 때 나는 소리 */
export function playBattleEndSound() {
  playEffect(battleEndSound);
}
