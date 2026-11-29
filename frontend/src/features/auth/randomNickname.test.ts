import { describe, expect, it } from 'vitest';

import { createRandomNickname } from './randomNickname';

describe('createRandomNickname', () => {
  it.each(['ko', 'en'] as const)(
    '서버 닉네임 규칙(2~12자, 한글·영문·숫자)을 지킨다: %s',
    (language) => {
      for (let i = 0; i < 200; i++) {
        expect(createRandomNickname(language)).toMatch(/^[가-힣a-zA-Z0-9]{2,12}$/);
      }
    },
  );
});
