import { Icon } from './Icon';

/** 뒤로 가기 버튼의 왼쪽 화살표 */
export function BackIcon() {
  return (
    <Icon className="round-button-icon">
      <path d="M19 12H6m5.5-6L5.5 12l6 6" strokeWidth="2.8" />
    </Icon>
  );
}
