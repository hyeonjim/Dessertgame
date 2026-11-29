import { useEffect } from 'react';

import { playClickSound } from './sounds';

/** 클릭음을 낼 요소: 버튼·링크처럼 누를 수 있는 것만. 비활성 버튼은 뺀다. */
const CLICKABLE_SELECTOR =
  'button:not(:disabled), a[href], [role="button"], summary, select, label, input[type="checkbox"], input[type="radio"]';

/**
 * 버튼 같은 요소를 마우스 왼쪽 버튼으로 누를 때 클릭음을 낸다.
 * 빈 곳이나 게임 보드(디저트를 떨어뜨리는 효과음을 따로 씀)는 누를 수 있는 요소가 아니라 소리가 나지 않는다.
 */
export function useClickSound() {
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (!(event.target instanceof Element) || !event.target.closest(CLICKABLE_SELECTOR)) return;
      playClickSound();
    };

    // 중간에서 이벤트 전파를 멈추는 요소가 있어도 놓치지 않도록 캡처 단계에서 듣는다.
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, []);
}
