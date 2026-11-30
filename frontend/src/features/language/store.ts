import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Language } from '@/types/common';

interface LanguageSettings {
  language: Language;
  toggleLanguage: () => void;
}

/** 화면 언어(한국어·영어). 다음에 들어와도 유지되도록 이 브라우저(localStorage)에 저장한다. */
export const useLanguageStore = create<LanguageSettings>()(
  persist(
    (set) => ({
      language: 'ko',
      toggleLanguage: () => set((state) => ({ language: state.language === 'ko' ? 'en' : 'ko' })),
    }),
    { name: 'dessertgame-language' },
  ),
);
