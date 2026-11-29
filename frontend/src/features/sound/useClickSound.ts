import { useEffect } from 'react';

import { playClickSound } from './sounds';

/**
 * 마우스 왼쪽 버튼을 누를 때마다 클릭음을 낸다.
 * 게임 보드(.game-canvas)는 디저트를 떨어뜨리는 효과음을 쓰므로 뺀다.
 */
export function useClickSound() {
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest('.game-canvas')) return;
      playClickSound();
    };

    // 중간에서 이벤트 전파를 멈추는 요소가 있어도 놓치지 않도록 캡처 단계에서 듣는다.
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, []);
}
