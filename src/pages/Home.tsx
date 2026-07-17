import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSkillsPolling, getSkillDescription } from '@/hooks/useSkillsPolling';
import { useTheme } from '@/hooks/useTheme';
import { StatsHeader } from '@/components/StatsHeader';
import { SkillCard } from '@/components/SkillCard';
import { SkillDetail } from '@/components/SkillDetail';
import { MarqueeStrip } from '@/components/MarqueeStrip';
import { PromptAssistant } from '@/components/PromptAssistant';
import { TrendingSkills } from '@/components/TrendingSkills';
import { CatalogExport } from '@/components/CatalogExport';
import { PaymentSection } from '@/components/PaymentSection';
import { Search, X, Sparkles, LayoutGrid, TrendingUp, Zap } from 'lucide-react';
import type { Skill } from '@/hooks/useSkillsPolling';

type SkillType = 'all' | 'user' | 'created';
type Tab = 'assistant' | 'catalog' | 'trends';

export default function Home() {
  const { t, i18n } = useTranslation();
  const { data, loading, error, lastRefresh, isRefreshing, hasNewUpdates, refetch } = useSkillsPolling(10000);
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<SkillType>('all');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<Tab>('assistant');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  useMemo(() => {
    if (data && expandedCategories.size === 0) {
      const cats = Object.keys(data.categories);
      const toExpand = cats.filter(cat =>
        data.categories[cat].some(s => s.type === 'user' || s.type === 'created')
      );
      const topCats = cats.sort((a, b) => data.categories[b].length - data.categories[a].length).slice(0, 4);
      setExpandedCategories(new Set([...toExpand, ...topCats]));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.stats.lastUpdated]);

  const filteredCategories = useMemo(() => {
    if (!data) return {};
    const result: Record<string, typeof data.skills> = {};
    Object.entries(data.categories).forEach(([category, skills]) => {
      const filtered = skills.filter(skill => {
        const q = searchQuery.toLowerCase();
        const desc = getSkillDescription(skill, i18n.language).toLowerCase();
        const matchesSearch = !q ||
          skill.name.toLowerCase().includes(q) ||
          desc.includes(q) ||
          skill.categoryLabel.toLowerCase().includes(q);
        const matchesType = selectedType === 'all' || skill.type === selectedType;
        return matchesSearch && matchesType;
      });
      if (filtered.length > 0) result[category] = filtered;
    });
    return result;
  }, [data, searchQuery, selectedType, i18n.language]);

  const typeFilters: { value: SkillType | 'all'; label: string; labelEn: string; count: number; color: string }[] = [
    { value: 'all', label: t('filters.all'), labelEn: 'ALL', count: data?.stats.total || 0, color: '' },
    { value: 'user', label: t('filters.user'), labelEn: 'USER', count: data?.stats.user || 0, color: 'user' },
    { value: 'created', label: t('filters.created'), labelEn: 'CREATED', count: data?.stats.created || 0, color: 'created' },
  ];

  const tabs: { value: Tab; label: string; icon: typeof Sparkles }[] = [
    { value: 'assistant', label: t('nav.assistant'), icon: Sparkles },
    { value: 'catalog', label: t('nav.catalog'), icon: LayoutGrid },
    { value: 'trends', label: t('nav.trends'), icon: TrendingUp },
  ];

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center transition-colors duration-500">
        <div className="text-center space-y-4 border border-[rgba(206,61,31,0.3)] p-8 max-w-md">
          <p className="font-display text-xl text-[#FF4444] tracking-wider">ERROR</p>
          <p className="text-sm text-[var(--text-secondary)]">{error}</p>
          <button onClick={refetch} className="font-display text-sm tracking-wider bg-[#FF4444] text-[var(--white)] px-6 py-2.5 hover:bg-[var(--coral-dark)] transition-colors">
            {t('errors.retry')}
          </button>
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center transition-colors duration-500">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-2 border-[var(--border-primary)] border-t-[#FF4444] animate-spin mx-auto" />
          <p className="font-mono-rr text-[0.6rem] tracking-[0.2em] text-[var(--text-secondary)] uppercase animate-pulse">
            {t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] transition-colors duration-500">
      {/* Skill Detail Modal */}
      {selectedSkill && <SkillDetail skill={selectedSkill} onClose={() => setSelectedSkill(null)} />}

      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, rgba(63, 0, 53, 0.2) 0%, transparent 60%)' }} />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-6">
          <StatsHeader
            data={data}
            isRefreshing={isRefreshing}
            hasNewUpdates={hasNewUpdates}
            lastRefresh={lastRefresh}
            onRefresh={refetch}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        </div>
      </div>

      {/* Marquee */}
      <MarqueeStrip />

      {/* Tab Navigation */}
      <div className="sticky top-0 z-50 bg-[var(--bg-primary)]/95 backdrop-blur-sm border-b border-[var(--divider)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => { setActiveTab(tab.value); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className={`flex items-center gap-2 px-5 py-3.5 font-mono-rr text-[0.65rem] tracking-[0.15em] uppercase border-b-2 transition-all duration-200 ${
                    isActive
                      ? 'border-[#FF4444] text-[#FF4444]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'assistant' && data ? (
        <PromptAssistant skills={data.skills} />
      ) : (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* CATALOG TAB */}
          {activeTab === 'catalog' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="relative max-w-xl">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input type="text" placeholder={t('search.placeholder')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full py-3 pl-11 pr-10 bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] font-light text-sm outline-none transition-all focus:border-[#FF4444] placeholder:text-[var(--text-muted)]" />
                  {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1"><X className="w-3.5 h-3.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]" /></button>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {typeFilters.map(f => {
                    const isActive = selectedType === f.value;
                    const baseClass = 'flex items-center gap-1.5 px-4 py-2 font-mono-rr text-[0.6rem] tracking-[0.15em] uppercase border transition-all';
                    let activeClass = 'bg-[#FF4444] text-[var(--white)] border-[#FF4444]';
                    let inactiveClass = 'bg-transparent text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-[#FF4444] hover:text-[var(--text-primary)]';
                    if (f.color === 'user') {
                      activeClass = 'bg-[var(--text-secondary)] text-[var(--white)] border-[var(--text-secondary)]';
                      inactiveClass = 'bg-transparent text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-[var(--text-secondary)] hover:text-[var(--text-primary)]';
                    } else if (f.color === 'created') {
                      activeClass = 'bg-[#FF4444] text-[var(--white)] border-[#FF4444]';
                      inactiveClass = 'bg-transparent text-[#FF4444] border-[var(--border-primary)] hover:border-[#FF4444] hover:bg-[var(--coral-10)]';
                    }
                    return (
                      <button key={f.value} onClick={() => setSelectedType(f.value as SkillType)} className={`${baseClass} ${isActive ? activeClass : inactiveClass}`}>
                        {f.color === 'user' && <span className="w-2 h-2 rounded-full bg-[var(--text-secondary)]" />}
                        {f.color === 'created' && <Zap className="w-3 h-3" />}
                        {f.label} <span className={`tabular-nums ${isActive ? 'opacity-70' : 'opacity-50'}`}>{f.count}</span>
                      </button>
                    );
                  })}
                </div>
                {searchQuery && <p className="font-mono-rr text-[0.6rem] text-[var(--text-muted)]">{Object.values(filteredCategories).flat().length} {t('search.results')} &quot;{searchQuery}&quot;</p>}
              </div>
              <div className="flex items-center gap-4"><div className="w-8 h-[2px] bg-[#FF4444]" /><div className="flex-1 h-px bg-[var(--divider)]" /></div>
              {/* Catalog Export Section */}
              {data && <CatalogExport skills={data.skills} categories={Object.keys(data.categories)} />}

              <div className="space-y-6">
                <div className="flex items-center gap-3"><span className="section-label">{t('categories.title')}</span><span className="font-mono-rr text-[0.6rem] text-[var(--text-muted)]">{Object.keys(filteredCategories).length} {t('categories.count')}</span></div>
                {Object.entries(filteredCategories).sort(([a], [b]) => { const ah = filteredCategories[a].some(s => s.type === 'user' || s.type === 'created'); const bh = filteredCategories[b].some(s => s.type === 'user' || s.type === 'created'); if (ah && !bh) return -1; if (!ah && bh) return 1; return a.localeCompare(b); }).map(([category, catSkills]) => {
                  const isExpanded = expandedCategories.has(category); const hasCustom = catSkills.some(s => s.type === 'user' || s.type === 'created'); const customCount = catSkills.filter(s => s.type === 'user' || s.type === 'created').length;
                  return (<div key={category} className="space-y-3">
                    <button onClick={() => toggleCategory(category)} className="flex items-center gap-3 group w-full text-left py-2 border-b border-[var(--divider)] hover:border-[var(--border-hover)] transition-colors">
                      <span className="text-[#FF4444]">{isExpanded ? <X className="w-3.5 h-3.5" /> : <span className="text-lg leading-none">+</span>}</span>
                      <h2 className="font-display text-lg tracking-wider text-[var(--text-primary)]">{category}</h2>
                      <span className="font-mono-rr text-[0.55rem] text-[var(--text-muted)] border border-[var(--border-primary)] px-2 py-0.5">{catSkills.length}</span>
                      {hasCustom && <span className="font-mono-rr text-[0.5rem] text-[#FF4444] bg-[var(--coral-10)] border border-[var(--coral-20)] px-2 py-0.5">{customCount} {t('categories.custom')}</span>}
                      <div className="flex-1" />
                      <div className="hidden sm:flex items-center gap-[2px]">{catSkills.slice(0, 10).map((s, i) => <div key={i} className={`w-[3px] h-4 ${s.type === 'created' ? 'bg-[#FF4444]' : s.type === 'user' ? 'bg-[var(--text-secondary)]' : 'bg-[var(--divider)]'}`} />)}</div>
                    </button>
                    {isExpanded && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pl-6">{catSkills.sort((a, b) => { const o = { 'created': 0, 'user': 1, 'built-in': 2 }; if (o[a.type] !== o[b.type]) return o[a.type] - o[b.type]; return a.name.localeCompare(b.name); }).map((skill, idx) => <SkillCard key={`${skill.id}-${skill.type}`} skill={skill} index={idx} onClick={setSelectedSkill} />)}</div>}
                  </div>);
                })}
              </div>
            </div>
          )}
          {/* TRENDS TAB */}
          {activeTab === 'trends' && <TrendingSkills />}
        </div>
      )}

      {/* Payment Section */}
      <div className="border-t border-[var(--divider)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <PaymentSection />
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-[var(--divider)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border border-[#FF4444] flex items-center justify-center">
                <span className="font-display text-[0.5rem] text-[#FF4444]">RR</span>
              </div>
              <span className="font-mono-rr text-[0.55rem] tracking-[0.2em] text-[var(--text-muted)]">RR ALIADOS S.A.S.</span>
            </div>
            <p className="font-mono-rr text-[0.5rem] tracking-[0.15em] text-[var(--text-muted)] opacity-50">
              {t('app.footer')} — {lastRefresh.toLocaleString('es-CO')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
