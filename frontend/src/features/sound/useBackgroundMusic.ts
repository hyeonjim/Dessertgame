import { useEffect } from 'react';

import { randomInteger } from '@/shared/utils/number';

import { BACKGROUND_MUSIC_TRACKS } from './sounds';
import { useSoundStore } from './store';

/** 음량 조절의 중간값. 이때 곡별로 맞춰 둔 크기 그대로 들린다. */
const NORMAL_MUSIC_VOLUME = 50;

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

/** 바로 전에 튼 곡. 랜덤재생에서 같은 곡이 이어지지 않게 한다. */
let lastTrackIndex: number | null = null;

/** 무작위 곡 번호. 바로 전에 튼 곡은 뺀다. */
function randomTrackIndex() {
  if (lastTrackIndex === null) return randomInteger(BACKGROUND_MUSIC_TRACKS.length);
  const index = randomInteger(BACKGROUND_MUSIC_TRACKS.length - 1);
  return index < lastTrackIndex ? index : index + 1;
}

/**
 * active인 동안(플레이 중) 배경음악을 재생한다.
 * 곡을 골랐으면 그 곡을 반복하고, 랜덤재생이면 곡이 끝날 때마다 다른 곡을 무작위로 이어서 튼다.
 */
export function useBackgroundMusic(active: boolean) {
  const musicEnabled = useSoundStore((state) => state.musicEnabled);
  const musicTrackIndex = useSoundStore((state) => state.musicTrackIndex);
  const musicVolume = useSoundStore((state) => state.musicVolume);

  // 크기만 바꿀 때 곡이 처음부터 다시 나오지 않도록 재생과 나눈다.
  useEffect(() => {
    userGain.gain.value = musicVolume / NORMAL_MUSIC_VOLUME;
  }, [musicVolume]);

  useEffect(() => {
    if (!active || !musicEnabled) return;

    const play = () => {
      audioContext.resume().catch(() => {});
      music.play().catch(() => {});
    };
    const startTrack = () => {
      const trackIndex = musicTrackIndex ?? randomTrackIndex();
      const track = BACKGROUND_MUSIC_TRACKS[trackIndex];
      if (!track) return;
      lastTrackIndex = trackIndex;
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
  }, [active, musicEnabled, musicTrackIndex]);
}
