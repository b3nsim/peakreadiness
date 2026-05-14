import { useState, useEffect } from 'react';
import type { DailyTrainingData, AppSettings } from '@/types';
import { generateMockTrainingData, DEFAULT_PROFILE, loadData, saveData } from '@/lib/data';
import { loadSettings } from '@/lib/settings';

export function useAppData() {
  const [data, setData] = useState<DailyTrainingData[]>([]);
  const [settings, setSettingsState] = useState<AppSettings | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setSettingsState(s);

    let d = loadData();
    if (!d || d.length === 0) {
      d = generateMockTrainingData(60, DEFAULT_PROFILE, 42);
      saveData(d);
    }
    setData(d);
    setReady(true);
  }, []);

  return { data, ready, settings };
}
