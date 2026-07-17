import { useState, useEffect, useCallback, useRef } from 'react';
import { trendingSkillsData, type TrendingItem } from '@/data/trendingSkillsData';

interface TrendingState {
  items: TrendingItem[];
  lastUpdated: Date;
  isRefreshing: boolean;
  nextRefreshIn: number; // seconds
}

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes in ms

export function useTrendingPolling() {
  const [state, setState] = useState<TrendingState>({
    items: trendingSkillsData,
    lastUpdated: new Date(),
    isRefreshing: false,
    nextRefreshIn: 300,
  });

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Countdown timer
  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setState(prev => ({
        ...prev,
        nextRefreshIn: Math.max(0, prev.nextRefreshIn - 1),
      }));
    }, 1000);

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const refresh = useCallback(async () => {
    setState(prev => ({ ...prev, isRefreshing: true }));

    // Simulate network fetch - in production this would call a real API
    // For now we shuffle the data slightly to simulate updates
    await new Promise(resolve => setTimeout(resolve, 800));

    const shuffled = [...trendingSkillsData]
      .map(value => ({ value, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ value }) => value);

    setState({
      items: shuffled,
      lastUpdated: new Date(),
      isRefreshing: false,
      nextRefreshIn: 300,
    });
  }, []);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    refreshRef.current = setInterval(() => {
      refresh();
    }, REFRESH_INTERVAL);

    return () => {
      if (refreshRef.current) clearInterval(refreshRef.current);
    };
  }, [refresh]);

  return { ...state, refresh };
}
