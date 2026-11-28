import { describe, expect, it } from 'vitest';

import { MAX_LEVEL, STAGES, getStage } from './stages';

describe('stages', () => {
  it('밀가루에서 2단케이크까지 11단계다', () => {
    expect(STAGES).toHaveLength(11);
    expect(STAGES[0].name).toBe('밀가루');
    expect(getStage(MAX_LEVEL).name).toBe('2단케이크');
  });

  it('단계 번호가 1부터 빠짐없이 이어진다', () => {
    STAGES.forEach((stage, index) => expect(stage.level).toBe(index + 1));
  });

  it('단계가 오를수록 크기와 점수가 커진다', () => {
    for (let i = 1; i < STAGES.length; i++) {
      expect(STAGES[i]!.radius).toBeGreaterThan(STAGES[i - 1]!.radius);
      expect(STAGES[i]!.score).toBeGreaterThan(STAGES[i - 1]!.score);
    }
  });

  it('없는 단계를 찾으면 에러', () => {
    expect(() => getStage(0)).toThrow(RangeError);
    expect(() => getStage(12)).toThrow(RangeError);
  });
});
