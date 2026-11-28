import { describe, expect, it } from 'vitest';

import { merge } from './rules';
import { FINAL_MERGE_BONUS, getStage } from './stages';

describe('merge', () => {
  it('1단계 두 개가 합쳐지면 2단계가 되고, 2단계의 점수를 얻는다', () => {
    expect(merge(1)).toEqual({ nextLevel: 2, score: getStage(2).score });
  });

  it('10단계 두 개가 합쳐지면 11단계가 된다', () => {
    expect(merge(10)).toEqual({ nextLevel: 11, score: getStage(11).score });
  });

  it('11단계 두 개가 합쳐지면 사라지고 보너스 점수를 얻는다', () => {
    expect(merge(11)).toEqual({ nextLevel: null, score: FINAL_MERGE_BONUS });
  });

  it('잘못된 단계는 에러', () => {
    expect(() => merge(0)).toThrow(RangeError);
    expect(() => merge(1.5)).toThrow(RangeError);
  });
});
