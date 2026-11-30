import type { ComponentProps } from 'react';

/** 닉네임 입력 칸. 규칙(2~12자, 한글·영문·숫자)은 백엔드 schemas/user.py 의 Nickname 과 맞춘다. */
export function NicknameInput(props: ComponentProps<'input'>) {
  return (
    <input
      name="nickname"
      minLength={2}
      maxLength={12}
      pattern="[가-힣a-zA-Z0-9]+"
      className="input"
      {...props}
    />
  );
}
