import { useRef, useState } from 'react';

import gamepadIcon from '@/assets/icons/gamepad.png';
import { useText } from '@/features/language/messages';
import { useCloseOnOutside } from '@/shared/hooks/useCloseOnOutside';
import { withModifier } from '@/shared/utils/className';

/**
 * 로비의 게임 방법 창. sm 이상에서는 늘 보이고,
 * 모바일에서는 버튼을 누르면 아래에 뜬다. 바깥을 누르거나 Esc를 누르면 닫힌다.
 */
export function HowToPlay() {
  const text = useText();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useCloseOnOutside(open, setOpen, rootRef);

  return (
    <div ref={rootRef} className="how-to-play">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="how-to-play-button"
      >
        <img src={gamepadIcon} alt="" className="how-to-play-button-icon" />
        <span className="how-to-play-button-text">{text.lobby.introTitle}</span>
      </button>
      <div className={`game-window ${withModifier('lobby-intro', open && 'open')}`}>
        <h2 className="game-window-bar lobby-intro-title">
          <img src={gamepadIcon} alt="" className="lobby-intro-icon" />
          {text.lobby.introTitle}
        </h2>
        <ol className="lobby-intro-steps">
          {text.lobby.introSteps.map((step, index) => (
            <li key={step} className="lobby-intro-step">
              <span className="lobby-intro-step-number">{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
