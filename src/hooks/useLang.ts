import { useState, useEffect, useCallback } from 'react';
import i18n from '@/i18n/config';

export function useLang(): string {
  const [lang, setLang] = useState(i18n.language || 'es');

  useEffect(() => {
    const handler = (lng: string) => setLang(lng);
    i18n.on('languageChanged', handler);
    return () => { i18n.off('languageChanged', handler); };
  }, []);

  return lang;
}

export function useLangToggle() {
  const toggleLang = useCallback(() => {
    const next = i18n.language?.startsWith('es') ? 'en' : 'es';
    i18n.changeLanguage(next);
  }, []);
  return toggleLang;
}
