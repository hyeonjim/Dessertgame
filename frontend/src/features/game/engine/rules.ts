import { FINAL_MERGE_BONUS, MAX_LEVEL, MIN_LEVEL, getStage } from './stages';

export interface MergeResult {
  /** 합체 결과로 생기는 단계. 마지막 단계(11)끼리 합쳐지면 null(사라짐) */
  nextLevel: number | null;
  /** 이번 합체로 얻는 점수 */
  score: number;
}

export function isValidLevel(level: number): boolean {
  return Number.isInteger(level) && level >= MIN_LEVEL && level <= MAX_LEVEL;
}

/** 같은 단계 두 개가 합쳐졌을 때의 결과 */
export function merge(level: number): MergeResult {
  if (!isValidLevel(level)) throw new RangeError(`존재하지 않는 단계입니다: ${level}`);

  if (level === MAX_LEVEL) {
    return { nextLevel: null, score: FINAL_MERGE_BONUS };
  }
  const nextLevel = level + 1;
  return { nextLevel, score: getStage(nextLevel).score };
}
