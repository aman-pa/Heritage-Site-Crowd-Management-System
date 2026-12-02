'use client';

import { useLanguage } from '@/context/LanguageContext';

/**
 * Client translation helper component so Server Components can render translated text.
 */
export default function T({ k, fallback }) {
  const { t } = useLanguage();
  return <>{t(k, fallback)}</>;
}
