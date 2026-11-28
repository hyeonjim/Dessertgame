import { describe, expect, it } from 'vitest';

import { createRandomGenerator, nextSpawnLevel } from './random';
import { MAX_SPAWN_LEVEL } from './stages';

const sequence = (seed: number, count: number) => {
  const randomGenerator = createRandomGenerator(seed);
  return Array.from({ length: count }, () => nextSpawnLevel(randomGenerator));
};

describe('random', () => {
  it('같은 시드는 같은 재료 순서를 만든다 (대전 공정성)', () => {
    expect(sequence(1234, 50)).toEqual(sequence(1234, 50));
  });

  it('다른 시드는 다른 순서를 만든다', () => {
    expect(sequence(1, 50)).not.toEqual(sequence(2, 50));
  });

  it('떨어지는 재료는 1~5단계(1~5단계)만 나온다', () => {
    const levels = new Set(sequence(42, 1000));
    expect([...levels].sort((a, b) => a - b)).toEqual(
      Array.from({ length: MAX_SPAWN_LEVEL }, (_, i) => i + 1),
    );
  });

  it('난수는 0 이상 1 미만이다', () => {
    const randomGenerator = createRandomGenerator(7);
    for (let i = 0; i < 1000; i++) {
      const value = randomGenerator();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
