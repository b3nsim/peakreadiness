import type { AppSettings, EngineConfig } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';
import { DEFAULT_CONFIG } from './trainingStatusEngine';

const SETTINGS_KEY = 'pr:settings';

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage full */
  }
}

export function clearSettings(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SETTINGS_KEY);
}

export function getEngineConfigFromSettings(settings: AppSettings): EngineConfig {
  const base = { ...DEFAULT_CONFIG };

  // Adjust thresholds based on risk sensitivity
  switch (settings.riskSensitivity) {
    case 'Conservative':
      base.consecutiveHardThreshold = 2;
      base.hardDayStrainThreshold = 10;
      base.overreachingRecoveryMax = 40;
      base.recoverRecoveryMax = 55;
      base.pushRecoveryMin = 85;
      break;
    case 'Aggressive':
      base.consecutiveHardThreshold = 4;
      base.hardDayStrainThreshold = 14;
      base.overreachingRecoveryMax = 30;
      base.recoverRecoveryMax = 45;
      base.pushRecoveryMin = 75;
      break;
    default:
      // Balanced — keep defaults
      break;
  }

  // Adjust based on weekly goal
  switch (settings.weeklyGoal) {
    case 'Low':
      base.underloadedLoadRatioMax = 0.35;
      base.overreachingLoadRatioMin = 1.3;
      break;
    case 'High':
      base.underloadedLoadRatioMax = 0.55;
      base.overreachingLoadRatioMin = 1.05;
      break;
    default:
      // Moderate — keep defaults
      break;
  }

  return base;
}

export function getBaselineDays(settings: AppSettings): number {
  return settings.baselinePeriod;
}
