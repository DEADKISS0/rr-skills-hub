// Saved Trending Skills Service
// Persists bookmarked trending skills in localStorage

import type { TrendingItem } from '@/data/trendingSkillsData';

const STORAGE_KEY = 'rr-skills-saved-trending';

export interface SavedTrendingItem extends TrendingItem {
  savedAt: string;
  note?: string;
}

export function getSavedTrending(): SavedTrendingItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

export function saveSavedTrending(items: SavedTrendingItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function isSkillSaved(name: string): boolean {
  return getSavedTrending().some(s => s.name === name);
}

export function toggleSavedSkill(item: TrendingItem): boolean {
  const saved = getSavedTrending();
  const idx = saved.findIndex(s => s.name === item.name);

  if (idx >= 0) {
    // Remove
    saved.splice(idx, 1);
    saveSavedTrending(saved);
    return false; // now unsaved
  } else {
    // Add
    const savedItem: SavedTrendingItem = {
      ...item,
      savedAt: new Date().toISOString(),
    };
    saved.unshift(savedItem);
    saveSavedTrending(saved);
    return true; // now saved
  }
}

export function removeSavedSkill(name: string): void {
  const saved = getSavedTrending().filter(s => s.name !== name);
  saveSavedTrending(saved);
}

export function addNoteToSavedSkill(name: string, note: string): void {
  const saved = getSavedTrending();
  const idx = saved.findIndex(s => s.name === name);
  if (idx >= 0) {
    saved[idx].note = note;
    saveSavedTrending(saved);
  }
}
