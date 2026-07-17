import { useLang, useLangToggle } from '@/hooks/useLang';

export function LanguageSwitcher() {
  const lang = useLang();
  const toggleLang = useLangToggle();

  return (
    <button
      onClick={toggleLang}
      className="font-mono-rr text-[0.6rem] tracking-[0.15em] uppercase px-3 py-2 border border-[var(--border-primary)] bg-transparent hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all duration-200 text-[var(--text-secondary)]"
    >
      {lang.startsWith('es') ? 'EN' : 'ES'}
    </button>
  );
}
