import type { DailyTrainingData, TrainingStatusResult } from '@/types';
import { calculate7DayLoad, calculate42DayLoad, countSessionsThisWeek, detectConsecutiveHardDays } from './trainingStatusEngine';

export type WeeklyStatusLabel =
  | 'Building' | 'Balanced' | 'Underloaded' | 'High Load' | 'Overreaching Risk' | 'Recovery Week';

export interface WeeklyStatusResult {
  label: WeeklyStatusLabel;
  colour: string;
  totalWeeklyStrain: number;
  avgDailyStrain: number;
  totalSessions: number;
  totalDurationMinutes: number;
  hardDays: number;
  recoveryDays: number;
  restDays: number;
  strain7Day: number;
  strain42Day: number;
  loadRatio: number;
  coachSummary: string;
  wentWell: string;
  watchFor: string;
  suggestedAdjustment: string;
}

const WEEKLY_COLOURS: Record<WeeklyStatusLabel, string> = {
  Building: '#22C55E', Balanced: '#D9FF00', Underloaded: '#94A3B8',
  'High Load': '#F97316', 'Overreaching Risk': '#EF4444', 'Recovery Week': '#06B6D4',
};

export function calculateWeeklyStatus(data: DailyTrainingData[], statusResult: TrainingStatusResult | null): WeeklyStatusResult {
  const week = data.slice(-7);
  const s7 = calculate7DayLoad(data);
  const s42 = calculate42DayLoad(data);
  const ratio = s42 > 0 ? s7 / s42 : 1;
  const sessions = countSessionsThisWeek(data);
  const consecutive = detectConsecutiveHardDays(data, 12);

  const totalWeeklyStrain = week.reduce((s, d) => s + d.dailyStrain, 0);
  const avgDailyStrain = week.length > 0 ? totalWeeklyStrain / week.length : 0;
  const totalDurationMinutes = week.reduce((s, d) => s + d.workouts.reduce((ss, w) => ss + w.durationMinutes, 0), 0);
  const hardDayCount = week.filter(d => d.dailyStrain >= 12).length;
  const recoveryDays = week.filter(d => d.dailyStrain > 0 && d.dailyStrain < 6).length;
  const restDays = week.filter(d => d.dailyStrain === 0 || d.workouts.length === 0).length;
  const avgRecovery = week.reduce((s, d) => s + d.recoveryScore, 0) / week.length;

  let label: WeeklyStatusLabel;
  if (ratio > 1.2 && avgRecovery < 50) label = 'Overreaching Risk';
  else if (ratio > 1.15 || (ratio > 1.1 && consecutive >= 3)) label = 'High Load';
  else if (ratio < 0.45 || sessions < 3) label = 'Underloaded';
  else if (ratio >= 0.5 && ratio <= 0.75 && avgRecovery > 70 && restDays >= 1) label = 'Recovery Week';
  else if (ratio >= 0.8 && ratio <= 1.1 && avgRecovery >= 55) label = 'Building';
  else label = 'Balanced';

  const { wentWell, watchFor, suggestedAdjustment } = generateCoachSummary(label, week, ratio, avgRecovery, sessions, totalDurationMinutes, hardDayCount, restDays, consecutive, statusResult);
  return {
    label, colour: WEEKLY_COLOURS[label],
    totalWeeklyStrain: Math.round(totalWeeklyStrain * 10) / 10,
    avgDailyStrain: Math.round(avgDailyStrain * 10) / 10,
    totalSessions: sessions, totalDurationMinutes,
    hardDays: hardDayCount, recoveryDays, restDays,
    strain7Day: s7, strain42Day: s42,
    loadRatio: Math.round(ratio * 100) / 100,
    coachSummary: `${wentWell} ${watchFor} ${suggestedAdjustment}`,
    wentWell, watchFor, suggestedAdjustment,
  };
}

function generateCoachSummary(
  label: WeeklyStatusLabel, _week: DailyTrainingData[],
  ratio: number, avgRecovery: number, sessions: number,
  totalDuration: number, hardDays: number, restDays: number,
  consecutive: number, _statusResult: TrainingStatusResult | null,
) {
  const hours = Math.round(totalDuration / 60 * 10) / 10;
  const avgRec = Math.round(avgRecovery);
  switch (label) {
    case 'Building': return {
      wentWell: `Good week. ${sessions} sessions across ${hours} hours with a load ratio of ${ratio.toFixed(1)}x means you are building fitness effectively.`,
      watchFor: `Average recovery of ${avgRec} is holding steady — key sign your body is adapting.`,
      suggestedAdjustment: `Keep this pattern. If recovery stays above 60, add a small intensity bump on one session.`,
    };
    case 'Balanced': return {
      wentWell: `Well-balanced week. ${sessions} sessions in ${hours} hours shows good consistency.`,
      watchFor: `Load ratio of ${ratio.toFixed(1)}x is in the sweet spot — enough stimulus, not too much.`,
      suggestedAdjustment: `Maintain volume. If you feel fresh Tuesday, add 10-15 min to one aerobic session.`,
    };
    case 'Underloaded': return {
      wentWell: `Recovery is solid at ${avgRec}%.`,
      watchFor: `Only ${sessions} sessions and ${hours} hours is below what you need for progression.`,
      suggestedAdjustment: `Next week aim for 5-6 sessions and at least ${Math.round(hours + 2)} hours.`,
    };
    case 'High Load': return {
      wentWell: `You put in the work — ${sessions} sessions at ${ratio.toFixed(1)}x shows commitment.`,
      watchFor: `Recovery averaging ${avgRec}%. ${consecutive >= 3 ? consecutive + ' consecutive hard days — fatigue accumulating.' : 'Watch for fatigue building.'}`,
      suggestedAdjustment: `Next week should be moderate. Drop one hard session and replace with recovery work.`,
    };
    case 'Overreaching Risk': return {
      wentWell: `Hard training week — no doubt about the effort.`,
      watchFor: `Recovery dropped to ${avgRec}% and load ratio is ${ratio.toFixed(1)}x. With ${hardDays} hard days, fatigue risk is real.`,
      suggestedAdjustment: `Next week is a recovery/deload. Drop 30-40% volume, no high intensity, prioritise sleep.`,
    };
    case 'Recovery Week': return {
      wentWell: `Smart recovery week. ${restDays} rest day${restDays > 1 ? 's' : ''} gave your body a break.`,
      watchFor: `Recovery trending up at ${avgRec}% — exactly what you want in recovery.`,
      suggestedAdjustment: `Return to normal training. Start moderate and build back over 2-3 days.`,
    };
  }
}

export function getDayStatus(day: DailyTrainingData) {
  if (day.dailyStrain === 0) return { label: 'Rest', colour: '#94A3B8' };
  if (day.recoveryScore >= 80 && day.dailyStrain >= 10) return { label: 'Push', colour: '#D9FF00' };
  if (day.recoveryScore >= 65 && day.dailyStrain >= 6) return { label: 'Build', colour: '#22C55E' };
  if (day.dailyStrain >= 12) return { label: 'Hard', colour: '#F97316' };
  if (day.dailyStrain < 6) return { label: 'Easy', colour: '#06B6D4' };
  return { label: 'Steady', colour: '#F59E0B' };
}
