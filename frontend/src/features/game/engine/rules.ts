import { FINAL_MERGE_BONUS, MAX_LEVEL, getStage } from './stages';

interface MergeResult {
  /** 합체 결과로 생기는 단계. 마지막 단계(11)끼리 합쳐지면 null(사라짐) */
  nextLevel: number | null;
  /** 이번 합체로 얻는 점수 */
  score: number;
}

/** 같은 단계 두 개가 합쳐졌을 때의 결과 */
export function merge(level: number): MergeResult {
  // 없는 단계면 getStage가 RangeError를 던진다.
  const stage = getStage(level);
  if (stage.level === MAX_LEVEL) return { nextLevel: null, score: FINAL_MERGE_BONUS };

  const nextLevel = stage.level + 1;
  return { nextLevel, score: getStage(nextLevel).score };
}
