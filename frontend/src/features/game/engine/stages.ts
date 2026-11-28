/** 합체 단계 정의. 같은 단계 두 개가 부딪히면 다음 단계 하나가 된다. */

export interface Stage {
  level: number;
  name: string;
  /** 물리 반지름 (게임 보드 기준 px) */
  radius: number;
  /** 이 단계가 합체로 만들어질 때 얻는 점수 */
  score: number;
  /** 이미지 에셋 전까지 쓰는 임시 색 */
  color: string;
}

export const STAGES = [
  { level: 1, name: '밀가루', radius: 16, score: 1, color: '#f5f0e6' },
  { level: 2, name: '달걀', radius: 22, score: 3, color: '#fde9a9' },
  { level: 3, name: '버터', radius: 28, score: 6, color: '#fbe38e' },
  { level: 4, name: '반죽', radius: 35, score: 10, color: '#f3dcb8' },
  { level: 5, name: '빵시트', radius: 43, score: 15, color: '#e8b97a' },
  { level: 6, name: '생크림', radius: 52, score: 21, color: '#fffaf3' },
  { level: 7, name: '컵케이크', radius: 61, score: 28, color: '#f7b8c4' },
  { level: 8, name: '조각케이크', radius: 71, score: 36, color: '#f4c7d0' },
  { level: 9, name: '원형 케이크', radius: 82, score: 45, color: '#f0a7b5' },
  { level: 10, name: '딸기케이크', radius: 94, score: 55, color: '#e0475b' },
  { level: 11, name: '2단케이크', radius: 107, score: 66, color: '#fbe3e8' },
] as const satisfies readonly Stage[];

export const MIN_LEVEL = 1;
export const MAX_LEVEL = STAGES.length;

/** 떨어뜨릴 수 있는 최대 단계 (밀가루~빵시트) */
export const MAX_SPAWN_LEVEL = 5;

/** 2단케이크 두 개가 합쳐져 사라질 때 얻는 보너스 점수 */
export const FINAL_MERGE_BONUS = 100;

export function getStage(level: number): Stage {
  const stage = STAGES[level - 1];
  if (!stage) throw new RangeError(`존재하지 않는 단계입니다: ${level}`);
  return stage;
}
