import { useEffect } from 'react';

const DESKTOP_LAYOUT_WIDTH = 1024;
/** 폴드 펼친 화면 같은 중간 크기 터치 화면의 짧은 변 범위(px). 이보다 좁은 폰은 모바일 화면 그대로 둔다. */
const FOLDABLE_MIN_SHORT_SIDE = 600;

/**
 * 폴드 펼친 화면 크기의 터치 기기에서는 웹(데스크톱) 레이아웃 폭으로 그린 뒤 화면에 맞춰 줄여 보여 준다.
 * 이 페이지를 떠나면 원래 viewport 설정으로 되돌린다.
 */
export function useDesktopLayoutOnFoldable() {
  useEffect(() => {
    const shortSide = Math.min(window.screen.width, window.screen.height);
    const isFoldable =
      window.matchMedia('(pointer: coarse)').matches &&
      shortSide >= FOLDABLE_MIN_SHORT_SIDE &&
      shortSide < DESKTOP_LAYOUT_WIDTH;
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (!isFoldable || !viewportMeta) return;

    const originalContent = viewportMeta.getAttribute('content');
    viewportMeta.setAttribute('content', `width=${DESKTOP_LAYOUT_WIDTH}`);
    return () => {
      if (originalContent) viewportMeta.setAttribute('content', originalContent);
    };
  }, []);
}
