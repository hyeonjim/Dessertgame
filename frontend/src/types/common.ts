/** 여러 기능이 함께 쓰는 타입 */

/** 화면 언어 */
export type Language = 'ko' | 'en';

/** 스타일 클래스를 밖에서 받는 컴포넌트의 props */
export interface ClassNameProps {
  className: string;
}

/** 부모가 열고 닫는 모달의 props */
export interface ModalControlProps {
  open: boolean;
  /** X 버튼·바깥(배경)·Esc로 닫혔을 때 */
  onClose: () => void;
}
