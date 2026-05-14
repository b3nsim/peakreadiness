import type { DailyTrainingData, TrainingStatusResult, TrainingStatusLabel, StatusShortCode, RiskFlags, EngineConfig, AthleteProfile } from '@/types';

export const DEFAULT_CONFIG: EngineConfig = {
  recoveryScoreWeight: 30, hrvBaselineWeight: 25, rhrBaselineWeight: 20,
  sleepPerformanceWeight: 15, sleepEfficiencyWeight: 10,
  strain7vs42Weight: 30, dailyStrainWeight: 20, hardDayCountWeight: 20,
  consecutiveHardPenalty: 15, recoveryTrendWeight: 15,
  hardDayStrainThreshold: 12, highStrainThreshold: 16, consecutiveHardThreshold: 3,
  lowRecoveryThreshold: 40, poorSleepThreshold: 60, hrvDeclineThreshold: 12, rhrElevatedThreshold: 5,
  pushRecoveryMin: 80, productiveRecoveryMin: 65, maintainRecoveryMin: 50,
  recoverRecoveryMax: 50, overreachingRecoveryMax: 35,
  underloadedLoadRatioMax: 0.45, overreachingLoadRatioMin: 1.15,
};

const STATUS_COLOURS: Record<TrainingStatusLabel, string> = {
  'Ready to Push': '#D9FF00', 'Productive': '#22C55E', 'Maintain': '#F59E0B',
  'Recover': '#F97316', 'Overreaching Risk': '#EF4444', 'Underloaded': '#94A3B8',
};

const SHORT_CODES: Record<TrainingStatusLabel, StatusShortCode> = {
  'Ready to Push': 'Push', 'Productive': 'Productive', 'Maintain': 'Maintain',
  'Recover': 'Recover', 'Overreaching Risk': 'Overreaching', 'Underloaded': 'Underloaded',
};

export function calculateBaseline(
  data: DailyTrainingData[],
  metric: 'hrvRmssd' | 'restingHeartRate' | 'recoveryScore' | 'sleepPerformance' | 'dailyStrain',
  days: number = 30,
): number {
  const slice = data.slice(-days);
  if (slice.length === 0) return 0;
  return Math.round((slice.reduce((s, d) => s + d[metric], 0) / slice.length) * 10) / 10;
}

export function calculate7DayLoad(data: DailyTrainingData[]): number {
  const slice = data.slice(-7);
  if (slice.length === 0) return 0;
  return Math.round((slice.reduce((s, d) => s + d.dailyStrain, 0) / slice.length) * 10) / 10;
}

export function calculate42DayLoad(data: DailyTrainingData[]): number {
  const slice = data.slice(-42);
  if (slice.length === 0) return 0;
  return Math.round((slice.reduce((s, d) => s + d.dailyStrain, 0) / slice.length) * 10) / 10;
}

export function countHardDaysThisWeek(data: DailyTrainingData[], threshold: number = 12): number {
  return data.slice(-7).filter(d => d.dailyStrain >= threshold).length;
}

export function detectConsecutiveHardDays(data: DailyTrainingData[], threshold: number = 12): number {
  let streak = 0;
  for (let i = data.length - 1; i >= 0; i--) {
    if (data[i].dailyStrain >= threshold) streak++; else break;
  }
  return streak;
}

export function detectUnderloaded(data: DailyTrainingData[]): boolean {
  return data.slice(-7).reduce((sum, d) => sum + d.workouts.filter(w => w.sportType !== 'Rest').length, 0) < 4;
}

export function calculateHrvTrend(data: DailyTrainingData[]): number {
  const week = data.slice(-7);
  if (week.length < 4) return 0;
  return Math.round(((week[week.length - 1].hrvRmssd - week[0].hrvRmssd) / week[0].hrvRmssd) * 100 * 10) / 10;
}

export function countSessionsThisWeek(data: DailyTrainingData[]): number {
  return data.slice(-7).reduce((sum, d) => sum + d.workouts.filter(w => w.sportType !== 'Rest').length, 0);
}

function calculateRecoveryReadinessScore(data: DailyTrainingData[], config: EngineConfig) {
  const today = data[data.length - 1];
  if (!today) return { score: 50, components: { recoveryScoreWeight: 0, hrvVsBaselineWeight: 0, rhrVsBaselineWeight: 0, sleepPerformanceWeight: 0, sleepEfficiencyWeight: 0 } };

  const recoveryComponent = (today.recoveryScore / 100) * config.recoveryScoreWeight;
  const hrvBaseline = calculateBaseline(data, 'hrvRmssd', 30);
  const hrvDeltaPercent = hrvBaseline > 0 ? ((today.hrvRmssd - hrvBaseline) / hrvBaseline) * 100 : 0;
  const hrvClamped = Math.max(-30, Math.min(30, hrvDeltaPercent));
  const hrvComponent = ((hrvClamped + 30) / 60) * config.hrvBaselineWeight;

  const rhrBaseline = calculateBaseline(data, 'restingHeartRate', 30);
  const rhrDeltaPercent = rhrBaseline > 0 ? ((today.restingHeartRate - rhrBaseline) / rhrBaseline) * 100 : 0;
  const rhrClamped = Math.max(-15, Math.min(15, rhrDeltaPercent));
  const rhrComponent = ((15 - rhrClamped) / 30) * config.rhrBaselineWeight;

  const sleepPerfComponent = (today.sleepPerformance / 100) * config.sleepPerformanceWeight;
  const sleepEffComponent = (today.sleepEfficiency / 100) * config.sleepEfficiencyWeight;

  const score = Math.round(recoveryComponent + hrvComponent + rhrComponent + sleepPerfComponent + sleepEffComponent);
  return {
    score: Math.min(100, Math.max(0, score)),
    components: {
      recoveryScoreWeight: Math.round(recoveryComponent * 10) / 10,
      hrvVsBaselineWeight: Math.round(hrvComponent * 10) / 10,
      rhrVsBaselineWeight: Math.round(rhrComponent * 10) / 10,
      sleepPerformanceWeight: Math.round(sleepPerfComponent * 10) / 10,
      sleepEfficiencyWeight: Math.round(sleepEffComponent * 10) / 10,
    },
  };
}

function calculateTrainingLoadScore(data: DailyTrainingData[], config: EngineConfig) {
  const today = data[data.length - 1];
  if (!today) return { score: 30, components: { strain7DayVs42Weight: 0, dailyStrainWeight: 0, hardDayCountWeight: 0, consecutiveHardPenalty: 0, recoveryTrendWeight: 0 } };

  const strain7 = calculate7DayLoad(data);
  const strain42 = calculate42DayLoad(data);
  const ratio = strain42 > 0 ? strain7 / strain42 : 1;
  const ratioClamped = Math.max(0.4, Math.min(1.4, ratio));
  const strain7vs42Component = ((ratioClamped - 0.4) / 1.0) * config.strain7vs42Weight;

  const dailyStrainComponent = (today.dailyStrain / 21) * config.dailyStrainWeight;
  const hardDays = countHardDaysThisWeek(data, config.hardDayStrainThreshold);
  const hardDayComponent = (Math.min(7, hardDays) / 7) * config.hardDayCountWeight;
  const consecutive = detectConsecutiveHardDays(data, config.hardDayStrainThreshold);
  const consecutiveComponent = (Math.min(7, consecutive) / 7) * config.consecutiveHardPenalty;

  const hrvTrend = calculateHrvTrend(data);
  const trendClamped = Math.max(-20, Math.min(20, hrvTrend));
  const trendComponent = ((20 - trendClamped) / 40) * config.recoveryTrendWeight;

  const score = Math.round(strain7vs42Component + dailyStrainComponent + hardDayComponent + consecutiveComponent + trendComponent);
  return {
    score: Math.min(100, Math.max(0, score)),
    components: {
      strain7DayVs42Weight: Math.round(strain7vs42Component * 10) / 10,
      dailyStrainWeight: Math.round(dailyStrainComponent * 10) / 10,
      hardDayCountWeight: Math.round(hardDayComponent * 10) / 10,
      consecutiveHardPenalty: Math.round(consecutiveComponent * 10) / 10,
      recoveryTrendWeight: Math.round(trendComponent * 10) / 10,
    },
  };
}

export function calculateWeeklyLoadRatio(data: DailyTrainingData[]): number {
  const s7 = calculate7DayLoad(data);
  const s42 = calculate42DayLoad(data);
  if (s42 === 0) return 1.0;
  return Math.round((s7 / s42) * 100) / 100;
}

function detectRiskFlags(data: DailyTrainingData[], config: EngineConfig, recoveryScore: number): RiskFlags {
  const today = data[data.length - 1];
  if (!today) return { lowRecovery: false, highConsecutiveLoad: false, decliningHRV: false, elevatedRHR: false, poorSleep: false, veryHighStrain: false, underloadedWeek: false, loadSpike: false, insufficientRecoveryDays: false };

  const hrvBaseline = calculateBaseline(data, 'hrvRmssd', 30);
  const hrvDeltaPercent = hrvBaseline > 0 ? ((today.hrvRmssd - hrvBaseline) / hrvBaseline) * 100 : 0;
  const rhrBaseline = calculateBaseline(data, 'restingHeartRate', 30);
  const rhrDelta = today.restingHeartRate - rhrBaseline;
  const strain7 = calculate7DayLoad(data);
  const strain42 = calculate42DayLoad(data);
  const restDays = data.slice(-7).filter(d => d.workouts.length === 0 || d.workouts.every(w => w.sportType === 'Rest')).length;

  return {
    lowRecovery: recoveryScore < config.lowRecoveryThreshold,
    highConsecutiveLoad: detectConsecutiveHardDays(data, config.hardDayStrainThreshold) >= config.consecutiveHardThreshold,
    decliningHRV: hrvDeltaPercent < -config.hrvDeclineThreshold,
    elevatedRHR: rhrDelta > config.rhrElevatedThreshold,
    poorSleep: today.sleepPerformance < config.poorSleepThreshold,
    veryHighStrain: today.dailyStrain >= config.highStrainThreshold,
    underloadedWeek: detectUnderloaded(data),
    loadSpike: strain42 > 0 && strain7 / strain42 > config.overreachingLoadRatioMin,
    insufficientRecoveryDays: restDays < 1,
  };
}

function determineStatus(
  recoveryScore: number, _loadScore: number, loadRatio: number,
  consecutiveHard: number, sessionsThisWeek: number,
  config: EngineConfig, _flags: RiskFlags,
): TrainingStatusLabel {
  const isOverreaching =
    (recoveryScore < config.overreachingRecoveryMax && loadRatio > 1.0) ||
    consecutiveHard >= config.consecutiveHardThreshold ||
    (recoveryScore < 40 && loadRatio > 1.2);
  if (isOverreaching) return 'Overreaching Risk';

  const isUnderloaded = recoveryScore >= 65 && loadRatio < config.underloadedLoadRatioMax && sessionsThisWeek < 4;
  if (isUnderloaded) return 'Underloaded';

  const isRecover = recoveryScore < config.recoverRecoveryMax || loadRatio > config.overreachingLoadRatioMin || (consecutiveHard >= 2 && recoveryScore < 60);
  if (isRecover) return 'Recover';

  const isPush = recoveryScore >= config.pushRecoveryMin && loadRatio >= 0.7 && loadRatio <= 1.1 && consecutiveHard < 2;
  if (isPush) return 'Ready to Push';

  const isProductive = recoveryScore >= config.productiveRecoveryMin && loadRatio >= 0.6 && loadRatio <= 1.0;
  if (isProductive) return 'Productive';

  const isMaintain = (recoveryScore >= config.maintainRecoveryMin && loadRatio >= 0.5 && loadRatio <= 0.9) || (recoveryScore >= 65 && loadRatio > 1.1);
  if (isMaintain) return 'Maintain';

  return 'Maintain';
}

function generateCoachNote(status: TrainingStatusLabel, flags: RiskFlags, recoveryScore: number, loadRatio: number): string {
  const notes: Record<TrainingStatusLabel, string[]> = {
    'Ready to Push': ['Recovery is strong and load balanced — good day to push.', 'Body is responding well. Productive session potential.', 'All systems look good. Room to push today.'],
    'Productive': ['Solid recovery, manageable load. Stay on plan.', 'Good balance. Normal training day.', 'In a good groove. Keep the consistency.'],
    'Maintain': ['Recovery steady. Hold current plan.', 'Body handling load okay. Keep it moderate.', 'Maintenance day. Do not chase records.'],
    'Recover': ['Recovery signals suggest backing off.', 'Load is catching up. Prioritise easy movement.', 'Body needs a breather. Easy aerobic or rest.'],
    'Overreaching Risk': ['Low recovery + high load. Consider a break.', 'Several hard days with declining recovery. Pull back.', 'HRV and recovery trending down. Recovery day is smart.'],
    'Underloaded': ['Well recovered but volume low. Add a session.', 'Plenty of recovery, light stimulus. Build load.', 'Body ready to work but stimulus light. Time to build.'],
  };
  const pool = notes[status];
  let suffix = '';
  if (flags.decliningHRV && flags.elevatedRHR) suffix = ' Both HRV and resting heart rate suggest accumulated fatigue.';
  else if (flags.decliningHRV) suffix = ' HRV has been trending down over the past week.';
  else if (flags.elevatedRHR) suffix = ' Resting heart rate is above baseline.';
  else if (flags.poorSleep) suffix = ' Sleep was below usual quality — prioritise better sleep tonight.';
  else if (flags.loadSpike) suffix = ' This week\'s load is noticeably above your recent average.';
  const index = Math.abs(Math.round(recoveryScore * 7 + loadRatio * 13)) % pool.length;
  return pool[index] + suffix;
}

function suggestNextBestAction(status: TrainingStatusLabel): string {
  const actions: Record<TrainingStatusLabel, string> = {
    'Ready to Push': 'Schedule your hardest session — intervals, threshold, or long effort.',
    'Productive': 'Follow your planned session at prescribed intensity. You are on track.',
    'Maintain': 'Complete a moderate session. Avoid adding extra volume or intensity.',
    'Recover': 'Choose an easy 20-40 min aerobic session, mobility work, or take a rest day.',
    'Overreaching Risk': 'Take a rest day or do 20-30 min very easy movement. No hard efforts.',
    'Underloaded': 'Add an extra easy aerobic session or extend your planned workout by 15-20 min.',
  };
  return actions[status];
}

function calculateConfidence(data: DailyTrainingData[], flags: RiskFlags): number {
  let confidence = 70;
  if (data.length >= 42) confidence += 15;
  else if (data.length >= 14) confidence += 10;
  else if (data.length >= 7) confidence += 5;
  else confidence -= 10;
  const activeFlags = Object.values(flags).filter(Boolean).length;
  if (activeFlags >= 3) confidence += 10;
  else if (activeFlags === 0) confidence -= 5;
  return Math.min(95, Math.max(40, confidence));
}

export function calculateTrainingStatus(
  data: DailyTrainingData[],
  _profile: AthleteProfile,
  config: EngineConfig = DEFAULT_CONFIG,
): TrainingStatusResult {
  if (data.length === 0) return createDefaultResult();

  const recoveryResult = calculateRecoveryReadinessScore(data, config);
  const loadResult = calculateTrainingLoadScore(data, config);
  const loadRatio = calculateWeeklyLoadRatio(data);
  const flags = detectRiskFlags(data, config, recoveryResult.score);
  const consecutiveHard = detectConsecutiveHardDays(data, config.hardDayStrainThreshold);
  const sessionsThisWeek = countSessionsThisWeek(data);

  const statusLabel = determineStatus(recoveryResult.score, loadResult.score, loadRatio, consecutiveHard, sessionsThisWeek, config, flags);

  const shortCoachNote = generateCoachNote(statusLabel, flags, recoveryResult.score, loadRatio);
  const nextBestAction = suggestNextBestAction(statusLabel);
  const confidence = calculateConfidence(data, flags);

  const hrvBaseline = calculateBaseline(data, 'hrvRmssd', 30);
  const rhrBaseline = calculateBaseline(data, 'restingHeartRate', 30);

  return {
    statusLabel,
    statusShortCode: SHORT_CODES[statusLabel],
    statusColour: STATUS_COLOURS[statusLabel],
    confidenceScore: confidence,
    recoveryReadinessScore: recoveryResult.score,
    trainingLoadScore: loadResult.score,
    weeklyLoadRatio: loadRatio,
    riskFlags: flags,
    shortCoachNote,
    nextBestAction,
    breakdown: { recoveryComponents: recoveryResult.components, loadComponents: loadResult.components },
    raw: {
      hrv30DayBaseline: hrvBaseline,
      hrvDeltaPercent: hrvBaseline > 0 ? Math.round(((data[data.length - 1].hrvRmssd - hrvBaseline) / hrvBaseline) * 100 * 10) / 10 : 0,
      rhr30DayBaseline: rhrBaseline,
      rhrDeltaPercent: rhrBaseline > 0 ? Math.round(((data[data.length - 1].restingHeartRate - rhrBaseline) / rhrBaseline) * 100 * 10) / 10 : 0,
      strain7DayAvg: calculate7DayLoad(data),
      strain42DayAvg: calculate42DayLoad(data),
      hardDaysThisWeek: countHardDaysThisWeek(data, config.hardDayStrainThreshold),
      consecutiveHardDays: consecutiveHard,
      sessionsThisWeek: sessionsThisWeek,
    },
  };
}

function createDefaultResult(): TrainingStatusResult {
  return {
    statusLabel: 'Maintain', statusShortCode: 'Maintain', statusColour: STATUS_COLOURS['Maintain'],
    confidenceScore: 30, recoveryReadinessScore: 50, trainingLoadScore: 50, weeklyLoadRatio: 1.0,
    riskFlags: { lowRecovery: false, highConsecutiveLoad: false, decliningHRV: false, elevatedRHR: false, poorSleep: false, veryHighStrain: false, underloadedWeek: false, loadSpike: false, insufficientRecoveryDays: false },
    shortCoachNote: 'Not enough data yet. Log a few sessions to get personalised guidance.',
    nextBestAction: 'Start logging your training sessions to build your profile.',
    breakdown: {
      recoveryComponents: { recoveryScoreWeight: 0, hrvVsBaselineWeight: 0, rhrVsBaselineWeight: 0, sleepPerformanceWeight: 0, sleepEfficiencyWeight: 0 },
      loadComponents: { strain7DayVs42Weight: 0, dailyStrainWeight: 0, hardDayCountWeight: 0, consecutiveHardPenalty: 0, recoveryTrendWeight: 0 },
    },
    raw: { hrv30DayBaseline: 0, hrvDeltaPercent: 0, rhr30DayBaseline: 0, rhrDeltaPercent: 0, strain7DayAvg: 0, strain42DayAvg: 0, hardDaysThisWeek: 0, consecutiveHardDays: 0, sessionsThisWeek: 0 },
  };
}

export function calculateTrainingStatusHistory(
  data: DailyTrainingData[],
  _profile: AthleteProfile,
  config: EngineConfig = DEFAULT_CONFIG,
): Array<TrainingStatusResult & { date: string }> {
  const results: Array<TrainingStatusResult & { date: string }> = [];
  for (let i = 7; i < data.length; i++) {
    const slice = data.slice(0, i + 1);
    const result = calculateTrainingStatus(slice, _profile, config);
    results.push({ ...result, date: data[i].date });
  }
  return results;
}

export function getStatus(data: DailyTrainingData[]): TrainingStatusResult {
  const profile: AthleteProfile = { name: 'Athlete', age: 30, weightKg: 70, maxHeartRate: 185, restingHeartRateBaseline: 48, hrvBaseline: 60 };
  return calculateTrainingStatus(data, profile, DEFAULT_CONFIG);
}
