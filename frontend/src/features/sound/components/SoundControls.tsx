import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useText } from '@/features/language/messages';

import { BACKGROUND_MUSIC_TRACKS } from '../sounds';
import { useSoundStore } from '../store';

/** Tailwind의 lg 미만 화면 (global.css의 max-lg와 같은 기준) */
const mobileQuery = window.matchMedia('(width < 64rem)');

function subscribeMobileQuery(onChange: () => void) {
  mobileQuery.addEventListener('change', onChange);
  return () => mobileQuery.removeEventListener('change', onChange);
}

/**
 * 상단 제목 오른쪽: 배경음악·효과음 설정.
 * 데스크톱: 배경음악 버튼을 누르면 켜고 끄며, 마우스를 올리면(또는 포커스가 가면) 곡 목록이 열린다.
 * 모바일: 배경음악 버튼을 누르면 곡 목록이 열리고, 목록의 첫 항목으로 끈다.
 */
export function SoundControls() {
  const { musicEnabled, effectsEnabled, musicTrackIndex } = useSoundStore();
  const { toggleMusic, toggleEffects, selectMusicTrack } = useSoundStore.getState();

  const text = useText();
  const isMobile = useSyncExternalStore(subscribeMobileQuery, () => mobileQuery.matches);
  /** 모바일에서 곡 목록이 열려 있는지 */
  const [menuOpen, setMenuOpen] = useState(false);
  const musicRef = useRef<HTMLDivElement>(null);

  // 목록 바깥을 누르면 닫는다
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!musicRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menuOpen]);

  const musicTitle = isMobile
    ? text.sound.chooseMusic
    : musicEnabled
      ? text.sound.musicOff
      : text.sound.musicOn;
  const optionClassName = (selected: boolean) =>
    selected ? 'sound-track-option sound-track-option--selected' : 'sound-track-option';

  const trackOptions = [
    { index: null, title: text.sound.random },
    ...BACKGROUND_MUSIC_TRACKS.map((_, index) => ({ index, title: text.sound.track(index + 1) })),
  ];

  return (
    <div className="sound-controls">
      <div ref={musicRef} className={menuOpen ? 'sound-music sound-music--open' : 'sound-music'}>
        <button
          type="button"
          onClick={isMobile ? () => setMenuOpen(!menuOpen) : toggleMusic}
          aria-pressed={musicEnabled}
          aria-expanded={isMobile ? menuOpen : undefined}
          title={musicTitle}
          className="round-button round-button--music"
        >
          <MusicIcon />
          {!musicEnabled && <OffSlash />}
        </button>
        <ul className="sound-track-menu" aria-label={text.sound.chooseMusic}>
          {isMobile && (
            <li>
              <button
                type="button"
                onClick={() => {
                  if (musicEnabled) toggleMusic();
                  setMenuOpen(false);
                }}
                className={optionClassName(!musicEnabled)}
              >
                {text.sound.off}
              </button>
            </li>
          )}
          {trackOptions.map((option) => (
            <li key={option.index ?? 'random'}>
              <button
                type="button"
                onClick={() => {
                  selectMusicTrack(option.index);
                  setMenuOpen(false);
                }}
                // 모바일에서 꺼져 있으면 '끄기'만 고른 것으로 보여 준다
                className={optionClassName(
                  option.index === musicTrackIndex && (musicEnabled || !isMobile),
                )}
              >
                {option.title}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={toggleEffects}
        aria-pressed={effectsEnabled}
        title={effectsEnabled ? text.sound.effectsOff : text.sound.effectsOn}
        className="round-button round-button--effects"
      >
        <SpeakerIcon />
        {!effectsEnabled && <OffSlash />}
      </button>
    </div>
  );
}

function MusicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="round-button-icon" aria-hidden>
      <path
        d="M9.5 17V6.5l9-2V15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="7" cy="17.2" rx="3" ry="2.6" fill="currentColor" />
      <ellipse cx="16" cy="15.2" rx="3" ry="2.6" fill="currentColor" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="round-button-icon" aria-hidden>
      <path
        d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18.2 7.2a7 7 0 0 1 0 9.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 꺼져 있을 때 아이콘 위에 긋는 사선 */
function OffSlash() {
  return (
    <svg viewBox="0 0 24 24" className="round-button-icon sound-icon-slash" aria-hidden>
      <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}
