import { MAX_SPAWN_LEVEL, MIN_LEVEL } from './stages';

export type Rng = () => number;

/**
 * 시드 기반 난수 생성기 (mulberry32).
 * 대전에서 두 사람이 같은 시드를 받으면 떨어지는 재료 순서가 똑같아진다.
 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 다음에 떨어뜨릴 재료 단계 (1~MAX_SPAWN_LEVEL) */
export function nextSpawnLevel(rng: Rng): number {
  return MIN_LEVEL + Math.floor(rng() * MAX_SPAWN_LEVEL);
}
