import { useMemo } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusCard } from '@/components/StatusCard';
import { MetricCard } from '@/components/MetricCard';
import { WeeklyMiniBar } from '@/components/WeeklyMiniBar';
import { useAppData } from '@/hooks/useAppData';
import { calculateTrainingStatus, countHardDaysThisWeek, detectConsecutiveHardDays, countSessionsThisWeek } from '@/lib/trainingStatusEngine';
import { getEngineConfigFromSettings } from '@/lib/settings';
import { DEFAULT_PROFILE } from '@/lib/data';
import { Activity, Heart, Bed, Zap, Flame, TrendingUp } from 'lucide-react';

export default function DashboardPage() {
  const { data, ready, settings } = useAppData();
  const config = settings ? getEngineConfigFromSettings(settings) : undefined;
  const { status } = useMemo(() => {
    if (!data.length) return { status: null };
    return { status: calculateTrainingStatus(data, DEFAULT_PROFILE, config) };
  }, [data, config]);

  if (!ready || !status) return <Loading />;

  const today = data[data.length - 1];
  const thisWeek = data.slice(-7);
  const hardDays = countHardDaysThisWeek(data, config?.hardDayStrainThreshold);
  const easyDays = thisWeek.filter(d => d.dailyStrain > 0 && d.dailyStrain < 8).length;
  const restDays = thisWeek.filter(d => d.dailyStrain === 0).length;
  const totalSessions = countSessionsThisWeek(data);
  const consecutiveHard = detectConsecutiveHardDays(data, config?.hardDayStrainThreshold);

  return (
    <AppShell>
      <header className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">PeakReadiness</p>
            <p className="text-2xl font-bold text-[#0B1E17]">PR</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">{formatTodayDate()}</p>
          </div>
        </div>
      </header>

      <StatusCard status={status} />

      <section className="mt-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3">Today&apos;s Metrics</p>
        <div className="grid grid-cols-2 gap-3">
          <MetricCard icon={<Activity size={18} />} label="Recovery" value={`${today.recoveryScore}`} sub="/ 100" colour={getRecoveryColour(today.recoveryScore)} />
          <MetricCard icon={<Heart size={18} />} label="HRV" value={`${today.hrvRmssd}`} sub={getHrvLabel(today.hrvRmssd, status.raw.hrv30DayBaseline)} colour={status.raw.hrvDeltaPercent < -12 ? '#EF4444' : status.raw.hrvDeltaPercent < 0 ? '#F59E0B' : '#22C55E'} />
          <MetricCard icon={<Flame size={18} />} label="Rest HR" value={`${today.restingHeartRate}`} sub={getRhrLabel(today.restingHeartRate, status.raw.rhr30DayBaseline)} colour={status.raw.rhrDeltaPercent > 5 ? '#EF4444' : status.raw.rhrDeltaPercent > 0 ? '#F59E0B' : '#22C55E'} />
          <MetricCard icon={<Bed size={18} />} label="Sleep" value={`${today.sleepPerformance}`} sub={`${today.sleepDurationHours.toFixed(1)}h`} colour={today.sleepPerformance < 60 ? '#EF4444' : today.sleepPerformance < 75 ? '#F59E0B' : '#22C55E'} />
          <MetricCard icon={<Zap size={18} />} label="Strain" value={today.dailyStrain.toFixed(1)} sub="/ 21" colour={today.dailyStrain > 16 ? '#EF4444' : today.dailyStrain > 12 ? '#F59E0B' : '#22C55E'} />
          <MetricCard icon={<TrendingUp size={18} />} label="Load Ratio" value={status.weeklyLoadRatio.toFixed(2)} sub="7d / 42d" colour={status.weeklyLoadRatio > 1.2 ? '#EF4444' : status.weeklyLoadRatio > 1.0 ? '#F59E0B' : '#22C55E'} />
        </div>
      </section>

      <section className="mt-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3">This Week</p>
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="grid grid-cols-4 gap-3 mb-4">
            <StatPill label="Sessions" value={totalSessions.toString()} />
            <StatPill label="Hard Days" value={hardDays.toString()} colour={hardDays >= 4 ? '#EF4444' : hardDays >= 3 ? '#F59E0B' : '#0B1E17'} />
            <StatPill label="Easy Days" value={easyDays.toString()} />
            <StatPill label="Rest Days" value={restDays.toString()} />
          </div>
          {consecutiveHard > 0 && (
            <div className={`flex items-center gap-2 p-3 rounded-2xl mb-4 ${consecutiveHard >= (config?.consecutiveHardThreshold ?? 3) ? 'bg-red-50' : 'bg-amber-50'}`}>
              <span className={`text-xs font-semibold ${consecutiveHard >= (config?.consecutiveHardThreshold ?? 3) ? 'text-red-600' : 'text-amber-600'}`}>
                {consecutiveHard} consecutive hard {consecutiveHard === 1 ? 'day' : 'days'}
                {consecutiveHard >= (config?.consecutiveHardThreshold ?? 3) && ' \u2014 fatigue building'}
              </span>
            </div>
          )}
          <WeeklyMiniBar data={data.slice(-14)} />
        </div>
      </section>

      {Object.values(status.riskFlags).some(Boolean) && (
        <section className="mt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3">Noticed</p>
          <div className="flex flex-wrap gap-2">
            {status.riskFlags.lowRecovery && <RiskChip label="Low Recovery" />}
            {status.riskFlags.decliningHRV && <RiskChip label="Declining HRV" />}
            {status.riskFlags.elevatedRHR && <RiskChip label="Elevated RHR" />}
            {status.riskFlags.poorSleep && <RiskChip label="Poor Sleep" />}
            {status.riskFlags.veryHighStrain && <RiskChip label="High Strain" />}
            {status.riskFlags.loadSpike && <RiskChip label="Load Spike" />}
            {status.riskFlags.highConsecutiveLoad && <RiskChip label="Consecutive Load" />}
            {status.riskFlags.underloadedWeek && <RiskChip label="Underloaded" />}
            {status.riskFlags.insufficientRecoveryDays && <RiskChip label="No Rest Days" />}
          </div>
        </section>
      )}
      <div className="h-4" />
    </AppShell>
  );
}

function Loading() {
  return (
    <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function formatTodayDate(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function getRecoveryColour(score: number): string {
  if (score >= 80) return '#D9FF00'; if (score >= 65) return '#22C55E'; if (score >= 50) return '#F59E0B'; if (score >= 35) return '#F97316'; return '#EF4444';
}

function getHrvLabel(hrv: number, baseline: number): string {
  if (baseline === 0) return 'ms'; const delta = Math.round(((hrv - baseline) / baseline) * 100); return delta > 0 ? `+${delta}%` : `${delta}%`;
}

function getRhrLabel(rhr: number, baseline: number): string {
  if (baseline === 0) return 'bpm'; const delta = rhr - baseline; return delta > 0 ? `+${delta} bpm` : `${delta} bpm`;
}

function StatPill({ label, value, colour = '#0B1E17' }: { label: string; value: string; colour?: string }) {
  return (<div className="text-center"><p className="text-xl font-bold" style={{ color: colour }}>{value}</p><p className="text-[9px] uppercase tracking-wider text-gray-400">{label}</p></div>);
}

function RiskChip({ label }: { label: string }) {
  return (<span className="px-3 py-1.5 rounded-full bg-[#0B1E17] text-[#D9FF00] text-[10px] font-semibold uppercase tracking-wider">{label}</span>);
}
