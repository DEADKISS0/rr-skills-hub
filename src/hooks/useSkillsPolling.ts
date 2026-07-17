import { useState, useEffect, useCallback, useRef } from 'react';

export interface SkillOrigin {
  origin: 'repo' | 'created';
  repoUrl?: string;
  installCommand?: string;
  creationPrompt?: string;
  creationStory?: string;
}

export interface Skill {
  name: string;
  description: string;
  descriptionEs?: string;
  id: string;
  category: string;
  categoryLabel: string;
  type: 'built-in' | 'user' | 'created';
  dateAdded: string;
  sessionCreated?: string;
  origin?: SkillOrigin;
}

export interface SkillsData {
  stats: {
    total: number;
    builtin: number;
    user: number;
    created: number;
    lastUpdated: string;
  };
  categories: Record<string, Skill[]>;
  skills: Skill[];
  userSkills: Skill[];
  createdSkills: Skill[];
  metadata: {
    generatedAt: string;
    version: string;
  };
}

export function getSkillDescription(skill: Skill, lang: string): string {
  if (lang.startsWith('es') && skill.descriptionEs) {
    return skill.descriptionEs;
  }
  return skill.description;
}

export function useSkillsPolling(intervalMs = 10000) {
  const [data, setData] = useState<SkillsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasNewUpdates, setHasNewUpdates] = useState(false);
  const prevStatsRef = useRef<string>('');

  const fetchSkills = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    
    try {
      const response = await fetch('/skills.json?t=' + Date.now());
      if (!response.ok) throw new Error('Failed to fetch skills data');
      
      const newData: SkillsData = await response.json();
      const statsKey = `${newData.stats.total}-${newData.stats.user}-${newData.stats.created}`;
      
      if (prevStatsRef.current && prevStatsRef.current !== statsKey) {
        setHasNewUpdates(true);
        setTimeout(() => setHasNewUpdates(false), 5000);
      }
      prevStatsRef.current = statsKey;
      
      setData(newData);
      setLastRefresh(new Date());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
      if (!silent) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSkills();
    
    const interval = setInterval(() => {
      fetchSkills(true);
    }, intervalMs);
    
    return () => clearInterval(interval);
  }, [fetchSkills, intervalMs]);

  return { data, loading, error, lastRefresh, isRefreshing, hasNewUpdates, refetch: () => fetchSkills(false) };
}
