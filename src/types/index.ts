export interface HeartRateZones {
  zone1Minutes: number;
  zone2Minutes: number;
  zone3Minutes: number;
  zone4Minutes: number;
  zone5Minutes: number;
}

export interface Workout {
  id: string;
  date: string;
  sportType: SportType;
  title: string;
  durationMinutes: number;
  workoutStrain: number;
  averageHeartRate: number;
  maxHeartRate: number;
  zones: HeartRateZones;
  distanceKm?: number;
  calories?: number;
  notes?: string;
}

export interface DailyTrainingData {
  date: string;
  recoveryScore: number;
  hrvRmssd: number;
  restingHeartRate: number;
  sleepPerformance: number;
  sleepEfficiency: number;
  sleepDurationHours: number;
  dailyStrain: number;
  workouts: Workout[];
}

export type SportType = 'Swim' | 'Bike' | 'Run' | 'Strength' | 'Hybrid' | 'Recovery' | 'Rest';

export const ACTIVE_SPORT_TYPES: SportType[] = ['Swim', 'Bike', 'Run', 'Strength', 'Hybrid', 'Recovery'];

export const SPORT_COLOURS: Record<SportType, string> = {
  Swim: '#3B82F6', Bike: '#F59E0B', Run: '#EF4444',
  Strength: '#8B5CF6', Hybrid: '#10B981', Recovery: '#06B6D4', Rest: '#94A3B8',
};

export interface AthleteProfile {
  name: string;
  age: number;
  weightKg: number;
  maxHeartRate: number;
  restingHeartRateBaseline: number;
  hrvBaseline: number;
  ftpWatts?: number;
  thresholdPaceMinPerKm?: number;
}

export interface TrendPoint {
  date: string;
  shortLabel: string;
  recoveryScore: number;
  hrvRmssd: number;
  restingHeartRate: number;
  sleepPerformance: number;
  sleepDurationHours: number;
  dailyStrain: number;
  workoutCount: number;
  totalDurationMinutes: number;
}

export type TrainingStatusLabel =
  | 'Ready to Push'
  | 'Productive'
  | 'Maintain'
  | 'Recover'
  | 'Overreaching Risk'
  | 'Underloaded';

export type StatusShortCode =
  | 'Push' | 'Productive' | 'Maintain' | 'Recover' | 'Overreaching' | 'Underloaded';

export interface RiskFlags {
  lowRecovery: boolean;
  highConsecutiveLoad: boolean;
  decliningHRV: boolean;
  elevatedRHR: boolean;
  poorSleep: boolean;
  veryHighStrain: boolean;
  underloadedWeek: boolean;
  loadSpike: boolean;
  insufficientRecoveryDays: boolean;
}

export interface TrainingStatusResult {
  statusLabel: TrainingStatusLabel;
  statusShortCode: StatusShortCode;
  statusColour: string;
  confidenceScore: number;
  recoveryReadinessScore: number;
  trainingLoadScore: number;
  weeklyLoadRatio: number;
  riskFlags: RiskFlags;
  shortCoachNote: string;
  nextBestAction: string;
  breakdown: {
    recoveryComponents: {
      recoveryScoreWeight: number;
      hrvVsBaselineWeight: number;
      rhrVsBaselineWeight: number;
      sleepPerformanceWeight: number;
      sleepEfficiencyWeight: number;
    };
    loadComponents: {
      strain7DayVs42Weight: number;
      dailyStrainWeight: number;
      hardDayCountWeight: number;
      consecutiveHardPenalty: number;
      recoveryTrendWeight: number;
    };
  };
  raw: {
    hrv30DayBaseline: number;
    hrvDeltaPercent: number;
    rhr30DayBaseline: number;
    rhrDeltaPercent: number;
    strain7DayAvg: number;
    strain42DayAvg: number;
    hardDaysThisWeek: number;
    consecutiveHardDays: number;
    sessionsThisWeek: number;
  };
}

export interface EngineConfig {
  recoveryScoreWeight: number;
  hrvBaselineWeight: number;
  rhrBaselineWeight: number;
  sleepPerformanceWeight: number;
  sleepEfficiencyWeight: number;
  strain7vs42Weight: number;
  dailyStrainWeight: number;
  hardDayCountWeight: number;
  consecutiveHardPenalty: number;
  recoveryTrendWeight: number;
  hardDayStrainThreshold: number;
  highStrainThreshold: number;
  consecutiveHardThreshold: number;
  lowRecoveryThreshold: number;
  poorSleepThreshold: number;
  hrvDeclineThreshold: number;
  rhrElevatedThreshold: number;
  pushRecoveryMin: number;
  productiveRecoveryMin: number;
  maintainRecoveryMin: number;
  recoverRecoveryMax: number;
  overreachingRecoveryMax: number;
  underloadedLoadRatioMax: number;
  overreachingLoadRatioMin: number;
}

export type SportFocus = 'Triathlon' | 'Running' | 'Cycling' | 'Hybrid' | 'General';
export type WeeklyGoal = 'Low' | 'Moderate' | 'High';
export type MainObjective = 'Build fitness' | 'Maintain' | 'Race prep' | 'Recovery' | 'Hybrid performance';
export type BaselinePeriod = 30 | 42 | 60;
export type RiskSensitivity = 'Conservative' | 'Balanced' | 'Aggressive';

export interface AppSettings {
  sportFocus: SportFocus;
  weeklyGoal: WeeklyGoal;
  mainObjective: MainObjective;
  baselinePeriod: BaselinePeriod;
  riskSensitivity: RiskSensitivity;
}

export const DEFAULT_SETTINGS: AppSettings = {
  sportFocus: 'Triathlon',
  weeklyGoal: 'Moderate',
  mainObjective: 'Build fitness',
  baselinePeriod: 42,
  riskSensitivity: 'Balanced',
};
