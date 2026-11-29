import type { Language } from '@/features/language/store';

/** 언어별 형용사·디저트 이름. 숫자(최대 2자)까지 붙여도 서버 닉네임 길이(12자)를 넘지 않게, 영어는 형용사+디저트가 10자 이하인 단어만 쓴다. */
const WORDS: Record<Language, { adjectives: string[]; desserts: string[] }> = {
  ko: {
    adjectives: ['달콤한', '폭신한', '바삭한', '촉촉한', '상큼한', '고소한', '말랑한', '새콤한'],
    desserts: [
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
    ],
  },
  en: {
    adjectives: ['Sweet', 'Comfy', 'Soft', 'Fresh', 'Nutty', 'Tangy', 'Fizzy', 'Rosy'],
    desserts: ['Cake', 'Tart', 'Jelly', 'Donut', 'Pie', 'Flan', 'Mochi', 'Scone'],
  },
};

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T;
}

/** 비회원 닉네임 기본값. 예: "촉촉한머핀42", "FluffyTart7" (최대 12자, 한글·영문·숫자만) */
export function createRandomNickname(language: Language): string {
  const { adjectives, desserts } = WORDS[language];
  return `${pick(adjectives)}${pick(desserts)}${Math.floor(Math.random() * 99) + 1}`;
}
