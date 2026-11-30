import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { useText } from '@/features/language/messages';
import { Icon } from '@/shared/components/Icon';
import { withModifier } from '@/shared/utils/className';
import type { ClassNameProps } from '@/types/common';

import { BACKGROUND_MUSIC_TRACKS } from '../sounds';
import { useSoundStore } from '../store';

/**
 * 상단 제목 오른쪽: 배경음악·효과음 설정.
 * 배경음악 버튼을 누르면 크기 조절과 끄기·곡 목록이 담긴 메뉴가 열린다.
 */
export function SoundControls() {
  const { musicEnabled, effectsEnabled, musicTrackIndex, musicVolume } = useSoundStore();
  const { turnOffMusic, toggleEffects, selectMusicTrack, setMusicVolume } =
    useSoundStore.getState();
  const text = useText();
  const [menuOpen, setMenuOpen] = useState(false);
  const musicRef = useRef<HTMLDivElement>(null);

  // 메뉴 바깥을 누르면 닫는다
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!musicRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menuOpen]);

  const optionClassName = (selected: boolean) =>
    withModifier('sound-track-option', selected && 'selected');

  const trackOptions = [
    { index: null, title: text.sound.random },
    ...BACKGROUND_MUSIC_TRACKS.map((_, index) => ({ index, title: text.sound.track(index + 1) })),
  ];

  return (
    <div className="sound-controls">
      <div ref={musicRef} className={withModifier('sound-music', menuOpen && 'open')}>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-pressed={musicEnabled}
          aria-expanded={menuOpen}
          title={text.sound.musicSettings}
          className="round-button round-button--music"
        >
          <MusicIcon />
          {!musicEnabled && <OffSlash />}
        </button>
        <div className="sound-menu">
          <div className={withModifier('sound-volume', !musicEnabled && 'off')}>
            <SpeakerIcon className="sound-volume-icon" />
            <input
              type="range"
              min={0}
              max={100}
              value={musicVolume}
              onChange={(event) => setMusicVolume(event.target.valueAsNumber)}
              aria-label={text.sound.musicVolume}
              style={{ '--volume': `${musicVolume}%` } as CSSProperties}
              className="sound-volume-slider"
            />
            <span className="sound-volume-value">{musicVolume}</span>
          </div>
          <ul className="sound-track-list">
            <li>
              <button
                type="button"
                onClick={() => {
                  turnOffMusic();
                  setMenuOpen(false);
                }}
                className={optionClassName(!musicEnabled)}
              >
                {text.sound.off}
              </button>
            </li>
            {trackOptions.map((option) => (
              <li key={option.index ?? 'random'}>
                <button
                  type="button"
                  onClick={() => {
                    selectMusicTrack(option.index);
                    setMenuOpen(false);
                  }}
                  // 꺼져 있으면 '끄기'만 고른 것으로 보여 준다
                  className={optionClassName(musicEnabled && option.index === musicTrackIndex)}
                >
                  {option.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={toggleEffects}
        aria-pressed={effectsEnabled}
        title={effectsEnabled ? text.sound.effectsOff : text.sound.effectsOn}
        className="round-button round-button--effects"
      >
        <SpeakerIcon className="round-button-icon" />
        {!effectsEnabled && <OffSlash />}
      </button>
    </div>
  );
}

function MusicIcon() {
  return (
    <Icon className="round-button-icon">
      <path d="M9.5 17V6.5l9-2V15" strokeWidth="2.4" />
      <ellipse cx="7" cy="17.2" rx="3" ry="2.6" fill="currentColor" stroke="none" />
      <ellipse cx="16" cy="15.2" rx="3" ry="2.6" fill="currentColor" stroke="none" />
    </Icon>
  );
}

function SpeakerIcon({ className }: ClassNameProps) {
  return (
    <Icon className={className}>
      <path
        d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"
        fill="currentColor"
        strokeWidth="1.6"
      />
      <path d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18.2 7.2a7 7 0 0 1 0 9.6" strokeWidth="2.4" />
    </Icon>
  );
}

/** 꺼져 있을 때 아이콘 위에 긋는 사선 */
function OffSlash() {
  return (
    <Icon className="round-button-icon sound-icon-slash">
      <path d="M4 4l16 16" strokeWidth="2.8" />
    </Icon>
  );
}
