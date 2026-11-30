import 'react';

/** style 속성에 CSS 변수(--이름)도 넣을 수 있게 한다. */
declare module 'react' {
  interface CSSProperties {
    [variable: `--${string}`]: string;
  }
}
