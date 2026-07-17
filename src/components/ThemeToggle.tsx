import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
}

export function ThemeToggle({ isDark, onToggle }: ThemeToggleProps) {
  return (
    <button
      onClick={onToggle}
      className="p-2.5 border border-[var(--border-primary)] bg-transparent hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all duration-200"
      title={isDark ? 'Switch to Light' : 'Switch to Dark'}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#A0A0A0]" />
      ) : (
        <Moon className="w-4 h-4 text-[#5A5458]" />
      )}
    </button>
  );
}
