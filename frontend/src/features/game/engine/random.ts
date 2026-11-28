import { MAX_SPAWN_LEVEL, MIN_LEVEL } from './stages';

type RandomGenerator = () => number;

/**
 * 시드 기반 난수 생성기 (mulberry32).
 * 대전에서 두 사람이 같은 시드를 받으면 떨어지는 재료 순서가 똑같아진다.
 */
export function createRandomGenerator(seed: number): RandomGenerator {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let hash = state;
    hash = Math.imul(hash ^ (hash >>> 15), hash | 1);
    hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61);
    return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
  };
}

/** 다음에 떨어뜨릴 재료 단계 (1~MAX_SPAWN_LEVEL) */
export function nextSpawnLevel(randomGenerator: RandomGenerator): number {
  return MIN_LEVEL + Math.floor(randomGenerator() * MAX_SPAWN_LEVEL);
}
