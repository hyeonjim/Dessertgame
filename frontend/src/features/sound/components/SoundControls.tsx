import { useText } from '@/features/language/messages';

import { BACKGROUND_MUSIC_TRACKS } from '../sounds';
import { useSoundStore } from '../store';

/**
 * 상단 제목 오른쪽: 배경음악·효과음 켜기/끄기.
 * 배경음악 버튼에 마우스를 올리면(또는 버튼에 포커스가 가면) 곡을 고르는 메뉴가 열린다.
 */
export function SoundControls() {
  const { musicEnabled, effectsEnabled, musicTrackIndex } = useSoundStore();
  const { toggleMusic, toggleEffects, selectMusicTrack } = useSoundStore.getState();

  const text = useText();

  const trackOptions = [
    { index: null, title: text.sound.random },
    ...BACKGROUND_MUSIC_TRACKS.map((_, index) => ({ index, title: text.sound.track(index + 1) })),
  ];

  return (
    <div className="sound-controls">
      <div className="sound-music">
        <button
          type="button"
          onClick={toggleMusic}
          aria-pressed={musicEnabled}
          title={musicEnabled ? text.sound.musicOff : text.sound.musicOn}
          className="sound-button sound-button--music"
        >
          <MusicIcon />
          {!musicEnabled && <OffSlash />}
        </button>
        <ul className="sound-track-menu" aria-label={text.sound.chooseMusic}>
          {trackOptions.map((option) => (
            <li key={option.index ?? 'random'}>
              <button
                type="button"
                onClick={() => selectMusicTrack(option.index)}
                className={
                  option.index === musicTrackIndex
                    ? 'sound-track-option sound-track-option--selected'
                    : 'sound-track-option'
                }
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
        className="sound-button sound-button--effects"
      >
        <SpeakerIcon />
        {!effectsEnabled && <OffSlash />}
      </button>
    </div>
  );
}

function MusicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="sound-icon" aria-hidden>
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
    <svg viewBox="0 0 24 24" className="sound-icon" aria-hidden>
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
    <svg viewBox="0 0 24 24" className="sound-icon sound-icon-slash" aria-hidden>
      <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}
