import { describe, expect, it } from 'vitest';

import { merge } from './rules';
import { FINAL_MERGE_BONUS, getStage } from './stages';

describe('merge', () => {
  it('밀가루 두 개가 합쳐지면 달걀이 되고, 달걀의 점수를 얻는다', () => {
    expect(merge(1)).toEqual({ nextLevel: 2, score: getStage(2).score });
  });

  it('딸기케이크 두 개가 합쳐지면 2단케이크가 된다', () => {
    expect(merge(10)).toEqual({ nextLevel: 11, score: getStage(11).score });
  });

  it('2단케이크 두 개가 합쳐지면 사라지고 보너스 점수를 얻는다', () => {
    expect(merge(11)).toEqual({ nextLevel: null, score: FINAL_MERGE_BONUS });
  });

  it('잘못된 단계는 에러', () => {
    expect(() => merge(0)).toThrow(RangeError);
    expect(() => merge(1.5)).toThrow(RangeError);
  });
});
