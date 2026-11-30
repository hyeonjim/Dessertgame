import type { ReactNode } from 'react';

import type { ClassNameProps } from '@/types/common';

interface IconProps extends ClassNameProps {
  children: ReactNode;
}

/** 24×24 칸의 둥근 선 아이콘. 선은 글자색을 따르고, 굵기와 채우기는 안쪽 도형이 정한다. */
export function Icon({ className, children }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}
