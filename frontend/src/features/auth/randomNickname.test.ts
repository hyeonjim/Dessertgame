import { describe, expect, it } from 'vitest';

import { createRandomNickname } from './randomNickname';

describe('createRandomNickname', () => {
  it('서버 닉네임 규칙(2~12자, 한글·영문·숫자)을 지킨다', () => {
    for (let i = 0; i < 200; i++) {
      expect(createRandomNickname()).toMatch(/^[가-힣a-zA-Z0-9]{2,12}$/);
    }
  });
});
