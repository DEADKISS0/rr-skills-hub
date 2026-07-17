import type { SkillsData } from '@/hooks/useSkillsPolling';
import { RefreshCw, Clock } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { Theme } from '@/hooks/useTheme';

interface StatsHeaderProps {
  data: SkillsData | null;
  isRefreshing: boolean;
  hasNewUpdates: boolean;
  lastRefresh: Date;
  onRefresh: () => void;
  theme: Theme;
  toggleTheme: () => void;
}

export function StatsHeader({ data, isRefreshing, hasNewUpdates, lastRefresh, onRefresh, theme, toggleTheme }: StatsHeaderProps) {
  if (!data) return null;

  const { stats } = data;

  // Solo 3 stats relevantes: Total, User, Created
  const statItems = [
    { label: 'TOTAL SKILLS', value: stats.total, color: 'text-[#FF4444]' },
    { label: 'USER SKILLS', value: stats.user, color: 'text-[var(--text-secondary)]' },
    { label: 'CREADAS POR RR', value: stats.created, color: 'text-[#FF4444]' },
  ];

  return (
    <div className="relative">
      {/* Ember glow */}
      <div 
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(206, 61, 31, 0.06) 0%, transparent 70%)',
        }}
      />

      <div className="relative space-y-6">
        {/* Top Bar: Logo + Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-11 h-11 border-2 border-[#FF4444] flex items-center justify-center">
                <span className="font-display text-xl text-[#FF4444] tracking-wider">RR</span>
              </div>
              <div 
                className="absolute -inset-1 border border-[#FF4444] opacity-20"
                style={{ transform: 'rotate(3deg)' }}
              />
            </div>
            <div>
              <h1 className="font-display text-2xl md:text-3xl tracking-wider text-[var(--text-primary)]">
                SKILLS HUB
              </h1>
              <p className="font-mono-rr text-[0.6rem] tracking-[0.2em] text-[var(--text-secondary)] uppercase">
                RR ALIADOS S.A.S.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasNewUpdates && (
              <span className="animate-pulse-coral font-mono-rr text-[0.6rem] tracking-[0.15em] text-[#FF4444] bg-[var(--coral-10)] border border-[var(--coral-30)] px-3 py-1.5 hidden sm:block">
                NUEVAS
              </span>
            )}
            <div className="hidden md:flex items-center gap-2 font-mono-rr text-[0.55rem] tracking-[0.15em] text-[var(--text-muted)]">
              <Clock className="w-3 h-3" />
              <span>{lastRefresh.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
            </div>
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2.5 border border-[var(--border-primary)] bg-transparent hover:border-[#FF4444] hover:bg-[var(--coral-10)] transition-all duration-200 disabled:opacity-30"
            >
              <RefreshCw className={`w-4 h-4 text-[var(--text-secondary)] ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <ThemeToggle isDark={theme === 'dark'} onToggle={toggleTheme} />
            <LanguageSwitcher />
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-[2px] bg-[#FF4444]" />
          <div className="flex-1 h-px bg-[var(--divider)]" />
        </div>

        {/* Stats — Solo 3 relevantes */}
        <div className="grid grid-cols-3 gap-px bg-[var(--divider)]">
          {statItems.map((item) => (
            <div key={item.label} className="bg-[var(--bg-primary)] p-5 md:p-6 group hover:bg-[var(--bg-hover)] transition-colors duration-300">
              <p className={`stat-number text-[clamp(2rem,5vw,3.5rem)] tabular-nums ${item.color} group-hover:scale-[1.02] transition-transform duration-300`}>
                {item.value}
              </p>
              <p className="font-mono-rr text-[0.55rem] tracking-[0.2em] text-[var(--text-secondary)] uppercase mt-2">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
