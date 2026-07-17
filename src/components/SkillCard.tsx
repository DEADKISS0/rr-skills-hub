import { Box, User, Zap, ChevronRight } from 'lucide-react';
import { getSkillDescription } from '@/hooks/useSkillsPolling';
import { useLang } from '@/hooks/useLang';
import type { Skill } from '@/hooks/useSkillsPolling';

interface SkillCardProps {
  skill: Skill;
  index: number;
  onClick: (skill: Skill) => void;
}

const typeConfig = {
  'built-in': {
    label: 'BUILT-IN',
    icon: Box,
    badgeClass: 'border-[var(--border-hover)] text-[var(--text-secondary)] bg-[var(--bg-card)]',
    hoverBorder: 'hover:border-[var(--border-hover)]',
  },
  'user': {
    label: 'USER',
    icon: User,
    badgeClass: 'border-[var(--text-secondary)] text-[var(--text-primary)] bg-[rgba(150,142,147,0.08)]',
    hoverBorder: 'hover:border-[var(--text-secondary)]',
  },
  'created': {
    label: 'CREADA',
    icon: Zap,
    badgeClass: 'border-[#FF4444] text-[#FF4444] bg-[var(--coral-10)]',
    hoverBorder: 'hover:border-[#FF4444] hover:shadow-[0_0_20px_rgba(206,61,31,0.12)]',
  },
};

export function SkillCard({ skill, index, onClick }: SkillCardProps) {
  const lang = useLang();
  const config = typeConfig[skill.type];
  const Icon = config.icon;
  const description = getSkillDescription(skill, lang);

  return (
    <div
      onClick={() => onClick(skill)}
      className={`group animate-slide-up bg-[var(--bg-card)] border border-[var(--border-primary)] p-4 transition-all duration-300 cursor-pointer ${config.hoverBorder}`}
      style={{ animationDelay: `${index * 40}ms`, animationFillMode: 'both' }}
    >
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <h3 className="font-display text-base tracking-wide text-[var(--text-primary)] leading-tight">
          {skill.name}
        </h3>
        <div className={`shrink-0 flex items-center gap-1 px-1.5 py-0.5 border font-mono-rr text-[0.5rem] tracking-[0.12em] uppercase ${config.badgeClass}`}>
          <Icon className="w-2.5 h-2.5" />
          {config.label}
        </div>
      </div>

      <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 mb-3 font-light">
        {description}
      </p>

      <div className="flex items-center justify-between pt-2.5 border-t border-[var(--divider)]">
        <span className="font-mono-rr text-[0.55rem] tracking-[0.12em] text-[var(--text-muted)] uppercase">
          {skill.categoryLabel}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </div>
  );
}
