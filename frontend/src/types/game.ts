import type { RefObject } from 'react';

/** 보드 위 재료 하나의 스냅샷: [단계, x, y, 각도(rad)]. 그리기와 대전 전송에 함께 쓴다. */
export type BoardItem = [level: number, x: number, y: number, angle: number];

/** 한 사람의 보드와 점수. overflowed면 통이 넘쳐 보드가 멈추고 점수가 고정된 상태 */
export interface PlayerBoard {
  items: BoardItem[];
  score: number;
  overflowed: boolean;
}

/** 현재 보드를 읽는 함수. 보드가 화면에 있는 동안에만 들어 있다. */
export type SnapshotRef = RefObject<(() => BoardItem[]) | null>;
