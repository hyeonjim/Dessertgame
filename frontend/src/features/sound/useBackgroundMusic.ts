import { useEffect } from 'react';

import { randomInteger } from '@/shared/utils/number';
import type { MusicMode } from '@/types/sound';

import { BACKGROUND_MUSIC_TRACKS } from './sounds';
import { useSoundStore } from './store';

/** 음량 조절의 중간값. 이때 곡별로 맞춰 둔 크기 그대로 들린다. */
const NORMAL_MUSIC_VOLUME = 50;

/** 빨리 틀 때의 재생 속도 */
const FAST_PLAYBACK_RATE = 2;

// iOS에서는 Audio의 volume을 바꿀 수 없어서, 소리 크기를 GainNode로 조절한다.
const music = new Audio();
const audioContext = new AudioContext();
const trackGain = audioContext.createGain();
const userGain = audioContext.createGain();
audioContext
  .createMediaElementSource(music)
  .connect(trackGain)
  .connect(userGain)
  .connect(audioContext.destination);

/** 바로 전에 튼 곡의 주소. 랜덤재생에서 같은 곡이 이어지지 않게 한다. */
let lastTrackUrl: string | null = null;

/** 무작위 곡. 바로 전에 튼 곡은 뺀다. */
function randomTrack(tracks: (typeof BACKGROUND_MUSIC_TRACKS)[MusicMode]) {
  const candidates = tracks.filter((track) => track.url !== lastTrackUrl);
  return candidates[randomInteger(candidates.length)];
}

/**
 * active인 동안(플레이 중) 배경음악을 재생한다.
 * 곡을 골랐으면 그 곡을 반복하고, 랜덤재생이면 곡이 끝날 때마다 다른 곡을 무작위로 이어서 튼다.
 * fast이면 2배속으로 튼다.
 */
export function useBackgroundMusic(active: boolean, mode: MusicMode, fast = false) {
  const musicEnabled = useSoundStore((state) => state.musicEnabled);
  const musicTrackIndex = useSoundStore((state) =>
    mode === 'battle' ? state.battleTrackIndex : state.musicTrackIndex,
  );
  const musicVolume = useSoundStore((state) => state.musicVolume);

  // 크기만 바꿀 때 곡이 처음부터 다시 나오지 않도록 재생과 나눈다.
  useEffect(() => {
    userGain.gain.value = musicVolume / NORMAL_MUSIC_VOLUME;
  }, [musicVolume]);

  // 곡이 바뀌어도(src 변경) 속도가 유지되도록 defaultPlaybackRate도 함께 바꾼다.
  useEffect(() => {
    const rate = fast ? FAST_PLAYBACK_RATE : 1;
    music.defaultPlaybackRate = rate;
    music.playbackRate = rate;
    return () => {
      music.defaultPlaybackRate = 1;
      music.playbackRate = 1;
    };
  }, [fast]);

  useEffect(() => {
    if (!active || !musicEnabled) return;

    const play = () => {
      audioContext.resume().catch(() => {});
      music.play().catch(() => {});
    };
    const startTrack = () => {
      const tracks = BACKGROUND_MUSIC_TRACKS[mode];
      const track = musicTrackIndex === null ? randomTrack(tracks) : tracks[musicTrackIndex];
      if (!track) return;
      lastTrackUrl = track.url;
      music.src = track.url;
      music.loop = musicTrackIndex !== null;
      trackGain.gain.value = track.volume;
      play();
    };

    startTrack();
    // 반복 중인 곡은 ended가 생기지 않으므로 랜덤재생일 때만 다음 곡으로 넘어간다.
    music.addEventListener('ended', startTrack);
    // 브라우저가 자동 재생을 막았거나 (전화 등으로) 재생이 끊겼으면 화면을 누를 때 다시 시도한다.
    document.addEventListener('pointerup', play);

    return () => {
      music.removeEventListener('ended', startTrack);
      document.removeEventListener('pointerup', play);
      music.pause();
      audioContext.suspend().catch(() => {});
    };
  }, [active, mode, musicEnabled, musicTrackIndex]);
}
