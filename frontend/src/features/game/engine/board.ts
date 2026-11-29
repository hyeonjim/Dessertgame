/** 게임 보드(통) 크기와 규칙 상수. 단위는 보드 기준 px이며, 화면 크기와 상관없이 고정이다. */

import { getOutline, getStage } from './stages';

export const BOARD_WIDTH = 440;
export const BOARD_HEIGHT = 640;

/** 통 벽 두께 (보드 밖에 놓이는 보이지 않는 벽) */
export const WALL_THICKNESS = 60;

/** 재료를 들고 있는 높이 (떨어뜨리기 전 위치) */
export const DROP_Y = 50;

/** 이 선보다 위로 재료가 쌓여 있으면 게임오버 */
export const DEAD_LINE_Y = 110;

/** 막 떨어뜨린(또는 합체로 생긴) 재료는 이 시간(ms) 동안 게임오버 판정에서 뺀다. 선 위에서 떨어지기 때문 */
export const SPAWN_GRACE_MS = 1000;

/** 재료가 선을 넘은 채로 이 시간(ms)이 지나면 게임오버 */
export const OVERFLOW_GRACE_MS = 500;

/** 한 번 떨어뜨린 뒤 다음 재료를 떨어뜨릴 수 있을 때까지 기다리는 시간(ms) */
export const DROP_COOLDOWN_MS = 500;

/** 보드 위 재료 하나의 스냅샷: [단계, x, y, 각도(rad)]. 그리기와 대전 전송에 함께 쓴다. */
export type BoardItem = [level: number, x: number, y: number, angle: number];

/** 벽에 닿은 채 떨어뜨리면 마찰로 회전하며 튕기므로, 벽과 디저트 사이에 두는 간격 */
const DROP_WALL_GAP = 1;

/** 떨어뜨릴 x 좌표(외곽선 무게중심)를 디저트 외곽선이 통 안쪽에 들어오도록 제한한다. */
export function clampDropX(x: number, level: number): number {
  const { radius } = getStage(level);
  const outlineXs = getOutline(level).vertices.map(([vertexX]) => vertexX * radius);
  return Math.min(
    Math.max(x, DROP_WALL_GAP - Math.min(...outlineXs)),
    BOARD_WIDTH - DROP_WALL_GAP - Math.max(...outlineXs),
  );
}
