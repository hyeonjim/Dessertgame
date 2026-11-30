import { useEffect } from 'react';

import { withModifier } from '@/shared/utils/className';

import { useText } from '../messages';
import { useLanguageStore } from '../store';

const OPTIONS = [
  { language: 'ko', label: '한' },
  { language: 'en', label: 'EN' },
] as const;

/** 상단 오른쪽 한/영 스위치. 누를 때마다 언어가 바뀌고, 지금 언어 쪽이 채워져 보인다. */
export function LanguageSwitch() {
  const language = useLanguageStore((state) => state.language);
  const toggleLanguage = useLanguageStore((state) => state.toggleLanguage);
  const text = useText();

  // 화면 읽기 프로그램과 브라우저 번역이 언어를 알 수 있게 <html lang>도 맞춘다.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={text.app.switchLanguage}
      title={text.app.switchLanguage}
      className="language-switch"
    >
      {OPTIONS.map((option) => (
        <span
          key={option.language}
          className={withModifier(
            'language-switch-option',
            option.language === language && 'active',
          )}
        >
          {option.label}
        </span>
      ))}
    </button>
  );
}
