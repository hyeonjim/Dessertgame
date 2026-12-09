/** 합체 단계 정의. 같은 단계 두 개가 부딪히면 다음 단계 하나가 된다. */

import stage1Image from '@/assets/desserts/01.webp';
import stage2Image from '@/assets/desserts/02.webp';
import stage3Image from '@/assets/desserts/03.webp';
import stage4Image from '@/assets/desserts/04.webp';
import stage5Image from '@/assets/desserts/05.webp';
import stage6Image from '@/assets/desserts/06.webp';
import stage7Image from '@/assets/desserts/07.webp';
import stage8Image from '@/assets/desserts/08.webp';
import stage9Image from '@/assets/desserts/09.webp';
import stage10Image from '@/assets/desserts/10.webp';
import stage11Image from '@/assets/desserts/11.webp';

import { DESSERT_OUTLINES } from './dessertOutlines';

interface Stage {
  level: number;
  /** 화면에 보이는 이름. 정식 이름을 정하기 전까지는 단계 번호를 쓴다. */
  name: string;
  /** 크기 기준 반지름 (게임 보드 기준 px). 이미지는 지름 크기의 정사각형으로 그리고, 충돌체는 외곽선을 이 배율로 키워 쓴다. */
  radius: number;
  /** 이 단계가 합체로 만들어질 때 얻는 점수 */
  score: number;
  /** 투명 배경 정사각형 이미지 URL */
  image: string;
}

export const STAGES = [
  { level: 1, name: '1', radius: 16, score: 1, image: stage1Image },
  { level: 2, name: '2', radius: 22, score: 3, image: stage2Image },
  { level: 3, name: '3', radius: 28, score: 6, image: stage3Image },
  { level: 4, name: '4', radius: 35, score: 10, image: stage4Image },
  { level: 5, name: '5', radius: 43, score: 15, image: stage5Image },
  { level: 6, name: '6', radius: 52, score: 21, image: stage6Image },
  { level: 7, name: '7', radius: 61, score: 28, image: stage7Image },
  { level: 8, name: '8', radius: 71, score: 36, image: stage8Image },
  { level: 9, name: '9', radius: 85, score: 45, image: stage9Image },
  { level: 10, name: '10', radius: 100, score: 55, image: stage10Image },
  { level: 11, name: '11', radius: 115, score: 66, image: stage11Image },
] as const satisfies readonly Stage[];

export const MIN_LEVEL = 1;
export const MAX_LEVEL = STAGES.length;

/** 떨어뜨릴 수 있는 최대 단계 (1~5단계) */
export const MAX_SPAWN_LEVEL = 5;

/** 마지막 단계(11) 두 개가 합쳐져 사라질 때 얻는 보너스 점수 */
export const FINAL_MERGE_BONUS = 100;

/** 1단계부터 순서대로 담은 목록에서 이 단계의 값을 꺼낸다. */
function findByLevel<Value>(values: readonly Value[], level: number): Value {
  const value = values[level - 1];
  if (!value) throw new RangeError(`존재하지 않는 단계입니다: ${level}`);
  return value;
}

export function getStage(level: number): Stage {
  return findByLevel<Stage>(STAGES, level);
}

/** 단계별 디저트 외곽선(충돌체). 좌표 단위는 반지름이다. */
export function getOutline(level: number) {
  return findByLevel(DESSERT_OUTLINES, level);
}
