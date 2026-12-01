import { Icon } from '@/shared/components/Icon';
import type { ClassNameProps } from '@/types/common';

/** 주의 표시: 세모 안의 느낌표 */
export function WarningIcon({ className }: ClassNameProps) {
  return (
    <Icon className={className}>
      <path d="M12 4 2.5 20h19zM12 10v4M12 17h.01" strokeWidth="2.2" />
    </Icon>
  );
}
