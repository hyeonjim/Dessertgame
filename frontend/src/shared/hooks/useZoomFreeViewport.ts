import { useSyncExternalStore } from 'react';

/*
 * 브라우저 확대·축소에는 변하지 않는 화면 크기(px). 창 크기를 바꿀 때만 새로 잰다.
 * vw·dvh는 확대하면 그만큼 작아져서, 이 값으로 크기를 정한 요소는 화면에서 커지지 않는다.
 * 확대·축소는 devicePixelRatio가 함께 바뀌는 것으로 구분한다.
 */
let pixelRatio = window.devicePixelRatio;
let viewport = { width: window.innerWidth, height: window.innerHeight };
const listeners = new Set<() => void>();
/** 터치 화면은 스크롤할 때 주소창이 접히고 펴지며 높이만 바뀐다. 그때마다 보드 크기가 출렁이지 않게 너비가 바뀔 때만 다시 잰다. */
const isTouchScreen = window.matchMedia('(pointer: coarse)').matches;

// 다른 페이지에서 확대한 뒤 들어와도 구분하도록 앱이 켜질 때부터 지켜본다
window.addEventListener('resize', () => {
  if (window.devicePixelRatio !== pixelRatio) {
    pixelRatio = window.devicePixelRatio;
    return;
  }
  if (isTouchScreen && window.innerWidth === viewport.width) return;
  viewport = { width: window.innerWidth, height: window.innerHeight };
  listeners.forEach((listener) => listener());
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useZoomFreeViewport() {
  return useSyncExternalStore(subscribe, () => viewport);
}
