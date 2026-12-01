import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { PLAY_BACKGROUNDS } from '@/features/background/backgrounds';
import { useBackgroundStore } from '@/features/background/store';
import { useText } from '@/features/language/messages';
import { Icon } from '@/shared/components/Icon';
import { withModifier } from '@/shared/utils/className';
import type { ClassNameProps } from '@/types/common';
import type { MusicMode } from '@/types/sound';

import { BACKGROUND_MUSIC_TRACKS } from '../sounds';
import { useSoundStore } from '../store';

type MenuName = 'music' | 'background';

/**
 * 상단 제목 오른쪽: 배경음악·효과음·배경 그림(혼자 하기만) 설정.
 * 배경음악 버튼을 누르면 크기 조절과 끄기·곡 목록이 담긴 메뉴가, 배경 버튼을 누르면 배경 목록이 열린다.
 * 메뉴는 목록에서 항목을 골라도 닫히지 않고, 버튼을 다시 누르거나 바깥을 누르면 닫힌다.
 */
export function SoundControls({ musicMode }: { musicMode: MusicMode }) {
  const { musicEnabled, effectsEnabled, musicVolume } = useSoundStore();
  const selectedTrackIndex = useSoundStore((state) =>
    musicMode === 'battle' ? state.battleTrackIndex : state.musicTrackIndex,
  );
  const { turnOffMusic, toggleEffects, selectMusicTrack, setMusicVolume } =
    useSoundStore.getState();
  const text = useText();
  const backgroundId = useBackgroundStore((state) => state.backgroundId);
  const selectBackground = useBackgroundStore((state) => state.selectBackground);
  // 한 번에 메뉴 하나만 연다
  const [openMenu, setOpenMenu] = useState<MenuName | null>(null);
  const musicRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const menuOpen = openMenu === 'music';
  const backgroundMenuOpen = openMenu === 'background';

  const toggleMenu = (menu: MenuName) => setOpenMenu(openMenu === menu ? null : menu);

  // 열린 메뉴 바깥을 누르면 닫는다
  useEffect(() => {
    if (!openMenu) return;
    const menuRef = openMenu === 'music' ? musicRef : backgroundRef;
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [openMenu]);

  const optionClassName = (selected: boolean) =>
    withModifier('sound-track-option', selected && 'selected');

  const trackOptions = [
    { index: null, title: text.sound.random },
    ...BACKGROUND_MUSIC_TRACKS[musicMode].map((_, index) => ({
      index,
      title: text.sound.track(index + 1),
    })),
  ];

  return (
    <div className="sound-controls">
      <div ref={musicRef} className={withModifier('sound-music', menuOpen && 'open')}>
        <button
          type="button"
          onClick={() => toggleMenu('music')}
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
                onClick={turnOffMusic}
                className={optionClassName(!musicEnabled)}
              >
                {text.sound.off}
              </button>
            </li>
            {trackOptions.map((option) => (
              <li key={option.index ?? 'random'}>
                <button
                  type="button"
                  onClick={() => selectMusicTrack(musicMode, option.index)}
                  // 꺼져 있으면 '끄기'만 고른 것으로 보여 준다
                  className={optionClassName(musicEnabled && option.index === selectedTrackIndex)}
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
      {musicMode === 'single' && (
        <div
          ref={backgroundRef}
          className={`${withModifier('sound-music', backgroundMenuOpen && 'open')} sound-background`}
        >
          <button
            type="button"
            onClick={() => toggleMenu('background')}
            aria-expanded={backgroundMenuOpen}
            title={text.background.settings}
            className="round-button round-button--background"
          >
            <ImageIcon />
          </button>
          <div className="sound-menu">
            <ul className="sound-track-list sound-background-list">
              {PLAY_BACKGROUNDS.map((background) => (
                <li key={background.id}>
                  <button
                    type="button"
                    onClick={() => selectBackground(background.id)}
                    aria-label={text.background[background.id]}
                    title={text.background[background.id]}
                    className={`${optionClassName(backgroundId === background.id)} sound-background-option`}
                  >
                    <img src={background.url} alt="" className="sound-background-thumb" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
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

function ImageIcon() {
  return (
    <Icon className="round-button-icon">
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" strokeWidth="2.2" />
      <circle cx="9" cy="10" r="1.6" fill="currentColor" stroke="none" />
      <path d="M4.5 17l4.5-4.5 3 3 3-3.5 4.5 5" strokeWidth="2.2" />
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
