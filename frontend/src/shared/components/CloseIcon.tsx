import type { ClassNameProps } from '@/types/common';

import { Icon } from './Icon';

/** X 표시 */
export function CloseIcon({ className }: ClassNameProps) {
  return (
    <Icon className={className}>
      <path d="M6 6l12 12M18 6L6 18" strokeWidth="3" />
    </Icon>
  );
}
