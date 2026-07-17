import { useState, useMemo } from 'react';
import { useLang } from '@/hooks/useLang';
import type { Skill } from '@/hooks/useSkillsPolling';
import {
  downloadSkillMD,
  downloadSkillsAsZip,
} from '@/services/catalogExportService';
import {
  getUserConfirmedSkills,
  exportConfirmedSkillsAsMD,
} from '@/services/userSkillsService';
import {
  Download, FileDown, Archive, Filter, CheckCircle2,
  Layers, User, Zap, Check,
} from 'lucide-react';

interface CatalogExportProps {
  skills: Skill[];
  categories: string[];
}

type ExportSkillType = 'all' | 'user' | 'created' | 'built-in' | 'confirmed';

export function CatalogExport({ skills, categories }: CatalogExportProps) {
  const lang = useLang();
  const isEs = lang.startsWith('es');

  const [exportType, setExportType] = useState<ExportSkillType>('all');
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const confirmedCount = getUserConfirmedSkills().length;

  // Toggle category selection (multi-select)
  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const filteredSkills = useMemo(() => {
    let result = [...skills];

    // Filter by type
    if (exportType === 'confirmed') {
      const confirmedNames = new Set(getUserConfirmedSkills().map(s => s.name));
      result = result.filter(s => confirmedNames.has(s.name));
    } else if (exportType !== 'all') {
      result = result.filter(s => s.type === exportType);
    }

    // Filter by selected categories (multi-select)
    if (selectedCategories.size > 0) {
      result = result.filter(s => {
        // Match by category (key) or categoryLabel (display name)
        const skillCat = s.category || '';
        const skillLabel = s.categoryLabel || '';
        for (const selCat of selectedCategories) {
          if (skillCat === selCat || skillLabel === selCat) return true;
        }
        return false;
      });
    }

    return result;
  }, [skills, exportType, selectedCategories]);

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadSkillsAsZip(filteredSkills, isEs);
    } catch (e) {
      console.error('ZIP download failed:', e);
    }
    setDownloading(false);
  };

  const handleDownloadConfirmedMD = () => {
    const content = exportConfirmedSkillsAsMD(isEs);
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isEs ? 'mis-skills-confirmadas.md' : 'my-confirmed-skills.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const typeOptions: { value: ExportSkillType; label: string; labelEn: string; icon: typeof Layers; count?: number }[] = [
    { value: 'all', label: 'TODAS', labelEn: 'ALL', icon: Layers, count: skills.length },
    { value: 'user', label: 'USER', labelEn: 'USER', icon: User, count: skills.filter(s => s.type === 'user').length },
    { value: 'created', label: 'CREADAS', labelEn: 'CREATED', icon: Zap, count: skills.filter(s => s.type === 'created').length },
    { value: 'confirmed', label: 'CONFIRMADAS', labelEn: 'CONFIRMED', icon: CheckCircle2, count: confirmedCount },
  ];

  return (
    <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border border-[#FF4444] flex items-center justify-center">
            <Download className="w-4 h-4 text-[#FF4444]" />
          </div>
          <div>
            <h3 className="font-display text-base tracking-wider text-[var(--text-primary)]">
              {isEs ? 'EXPORTAR CATALOGO' : 'EXPORT CATALOG'}
            </h3>
            <p className="font-mono-rr text-[0.55rem] text-[var(--text-muted)] tracking-wider">
              {isEs ? 'Descarga skills individuales o el catalogo completo' : 'Download individual skills or the full catalog'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-3 py-1.5 border font-mono-rr text-[0.55rem] tracking-wider transition-all ${
            showFilters
              ? 'border-[#FF4444] bg-[var(--coral-10)] text-[#FF4444]'
              : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[#FF4444]'
          }`}
        >
          <Filter className="w-3 h-3" />
          {isEs ? 'FILTROS' : 'FILTERS'}
        </button>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="space-y-4 border-t border-[var(--divider)] pt-4">
          {/* Skill Type Filter */}
          <div className="space-y-2">
            <p className="text-micro text-[var(--text-muted)]">
              {isEs ? 'TIPO DE SKILL' : 'SKILL TYPE'}
            </p>
            <div className="flex flex-wrap gap-2">
              {typeOptions.map(opt => {
                const Icon = opt.icon;
                const isActive = exportType === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setExportType(opt.value)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 border font-mono-rr text-[0.55rem] tracking-wider transition-all ${
                      isActive
                        ? 'bg-[#FF4444] text-[var(--white)] border-[#FF4444]'
                        : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[#FF4444] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {isEs ? opt.label : opt.labelEn}
                    {opt.count !== undefined && (
                      <span className={`tabular-nums ${isActive ? 'opacity-70' : 'opacity-50'}`}>
                        {opt.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter - Multi-select */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-micro text-[var(--text-muted)]">
                {isEs ? 'CATEGORIAS (selecciona varias)' : 'CATEGORIES (select multiple)'}
              </p>
              {selectedCategories.size > 0 && (
                <button
                  onClick={() => setSelectedCategories(new Set())}
                  className="font-mono-rr text-[0.5rem] text-[var(--text-muted)] hover:text-[#FF4444]"
                >
                  {isEs ? 'Limpiar' : 'Clear'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => {
                const isSelected = selectedCategories.has(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 border font-mono-rr text-[0.55rem] tracking-wider transition-all ${
                      isSelected
                        ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] border-[var(--text-primary)]'
                        : 'border-[var(--border-primary)] text-[var(--text-muted)] hover:border-[var(--border-hover)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--divider)] pt-4">
        <span className="font-mono-rr text-[0.6rem] text-[var(--text-muted)]">
          {filteredSkills.length} {isEs ? 'skills seleccionadas' : 'skills selected'}
        </span>
        <div className="flex-1" />

        {confirmedCount > 0 && (
          <button
            onClick={handleDownloadConfirmedMD}
            className="flex items-center gap-1.5 px-3 py-2 border border-[#4ade80] text-[#4ade80] hover:bg-[rgba(74,222,128,0.08)] transition-all font-mono-rr text-[0.55rem] tracking-wider"
          >
            <CheckCircle2 className="w-3 h-3" />
            {isEs ? 'MIS CONFIRMADAS (.md)' : 'MY CONFIRMED (.md)'}
          </button>
        )}

        <button
          onClick={handleDownloadZip}
          disabled={downloading || filteredSkills.length === 0}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#FF4444] text-[var(--white)] hover:bg-[var(--coral-dark)] transition-all font-mono-rr text-[0.55rem] tracking-wider disabled:opacity-30"
        >
          {downloading ? (
            <><div className="w-3 h-3 border-2 border-[var(--white)] border-t-transparent animate-spin" /> {isEs ? 'GENERANDO...' : 'GENERATING...'}</>
          ) : (
            <><Archive className="w-3.5 h-3.5" /> {isEs ? 'DESCARGAR ZIP' : 'DOWNLOAD ZIP'}</>
          )}
        </button>
      </div>

      {/* Individual skills list */}
      {filteredSkills.length > 0 && (
        <div className="border-t border-[var(--divider)] pt-4 space-y-2 max-h-80 overflow-y-auto">
          <p className="text-micro text-[var(--text-muted)] mb-2">
            {isEs ? 'DESCARGAR INDIVIDUALES:' : 'DOWNLOAD INDIVIDUALLY:'}
          </p>
          {filteredSkills.map(skill => (
            <div
              key={`${skill.id}-${skill.type}`}
              className="flex items-center justify-between p-2.5 border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] transition-all"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  skill.type === 'created' ? 'bg-[#FF4444]' :
                  skill.type === 'user' ? 'bg-[var(--text-secondary)]' :
                  'bg-[var(--divider)]'
                }`} />
                <span className="text-xs text-[var(--text-primary)] truncate">{skill.name}</span>
                <span className="font-mono-rr text-[0.5rem] text-[var(--text-muted)] shrink-0">{skill.category}</span>
              </div>
              <button
                onClick={() => downloadSkillMD(skill)}
                className="flex items-center gap-1 px-2.5 py-1 border border-[var(--border-primary)] hover:border-[#FF4444] hover:bg-[var(--coral-10)] text-[var(--text-muted)] hover:text-[#FF4444] transition-all shrink-0"
              >
                <FileDown className="w-3 h-3" />
                <span className="font-mono-rr text-[0.5rem]">.md</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
