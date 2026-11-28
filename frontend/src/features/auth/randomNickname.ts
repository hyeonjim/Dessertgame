const ADJECTIVES = ['달콤한', '폭신한', '바삭한', '촉촉한', '상큼한', '고소한', '말랑한', '새콤한'];
const DESSERTS = [
  '마카롱',
  '쿠키',
  '머핀',
  '도넛',
  '푸딩',
  '와플',
  '타르트',
  '슈크림',
  '젤리',
  '케이크',
];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T;
}

/** 비회원 닉네임 기본값. 예: "촉촉한머핀42" (최대 8자, 한글·숫자만) */
export function createRandomNickname(): string {
  return `${pick(ADJECTIVES)}${pick(DESSERTS)}${Math.floor(Math.random() * 99) + 1}`;
}
