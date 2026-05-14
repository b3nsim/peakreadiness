import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { useAppData } from '@/hooks/useAppData';
import { calculateTrainingStatus } from '@/lib/trainingStatusEngine';
import { getEngineConfigFromSettings } from '@/lib/settings';
import { DEFAULT_PROFILE, getToday, formatDisplayDate } from '@/lib/data';
import { Activity, Heart, Flame, Moon, Zap, TrendingUp, Award, ArrowRight } from 'lucide-react';
import type { Workout } from '@/types';

export default function TodayPage() {
  const { data, ready, settings } = useAppData();
  const config = settings ? getEngineConfigFromSettings(settings) : undefined;
  const { today, status, hrvBase, rhrBase, todaysWorkouts, totalDuration, totalWorkoutStrain, maxHR } = useMemo(() => {
    if (!data.length) return { today: null, status: null, hrvBase: 0, rhrBase: 0, todaysWorkouts: [], totalDuration: 0, totalWorkoutStrain: 0, maxHR: 0 };
    const today = data[data.length - 1];
    const s = calculateTrainingStatus(data, DEFAULT_PROFILE, config);
    const hrvSlice = data.slice(-30);
    const hrvBase = hrvSlice.length > 0 ? hrvSlice.reduce((a, b) => a + b.hrvRmssd, 0) / hrvSlice.length : 60;
    const rhrSlice = data.slice(-30);
    const rhrBase = rhrSlice.length > 0 ? rhrSlice.reduce((a, b) => a + b.restingHeartRate, 0) / rhrSlice.length : 48;
    const todaysWorkouts = today.workouts.filter(w => w.sportType !== 'Rest');
    const totalDuration = todaysWorkouts.reduce((s, w) => s + w.durationMinutes, 0);
    const totalWorkoutStrain = todaysWorkouts.reduce((s, w) => s + w.workoutStrain, 0);
    const maxHR = todaysWorkouts.length > 0 ? Math.max(...todaysWorkouts.map(w => w.maxHeartRate)) : 0;
    return { today, status: s, hrvBase, rhrBase, todaysWorkouts, totalDuration, totalWorkoutStrain, maxHR };
  }, [data]);

  if (!ready || !today || !status) return <Loading />;

  const hrvDelta = ((today.hrvRmssd - hrvBase) / hrvBase * 100).toFixed(0);
  const rhrDelta = (today.restingHeartRate - rhrBase).toFixed(0);

  return (
    <AppShell>
      <header className="mb-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">Today</p>
        <h1 className="text-2xl font-bold text-[#0B1E17]">{formatDisplayDate(getToday())}</h1>
      </header>

      {/* Readiness */}
      <section className="mb-6">
        <SectionLabel>Readiness</SectionLabel>
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-4 mb-5 pb-5 border-b border-gray-100">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${getRecoveryColour(today.recoveryScore)}20` }}>
              <Activity size={24} style={{ color: getRecoveryColour(today.recoveryScore) }} />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-0.5">Recovery Score</p>
              <p className="text-3xl font-bold text-[#0B1E17]">{today.recoveryScore}<span className="text-base text-gray-400 font-normal ml-1">/ 100</span></p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <MetricRow icon={<Heart size={14} />} label="HRV" value={`${today.hrvRmssd} ms`} delta={Number(hrvDelta)} deltaLabel="vs baseline" positive={today.hrvRmssd >= hrvBase} />
            <MetricRow icon={<Flame size={14} />} label="Resting HR" value={`${today.restingHeartRate} bpm`} delta={Number(rhrDelta)} deltaLabel="vs baseline" positive={today.restingHeartRate <= rhrBase} />
            <MetricRow icon={<Moon size={14} />} label="Sleep Performance" value={`${today.sleepPerformance}`} sub={`${today.sleepDurationHours.toFixed(1)}h`} />
            <MetricRow icon={<Zap size={14} />} label="Sleep Efficiency" value={`${today.sleepEfficiency}%`} />
          </div>
        </div>
      </section>

      {/* Training */}
      <section className="mb-6">
        <SectionLabel>Training</SectionLabel>
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-4 mb-5 pb-5 border-b border-gray-100">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${getStrainColour(today.dailyStrain)}20` }}>
              <TrendingUp size={24} style={{ color: getStrainColour(today.dailyStrain) }} />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-0.5">Daily Strain</p>
              <p className="text-3xl font-bold text-[#0B1E17]">{today.dailyStrain.toFixed(1)}<span className="text-base text-gray-400 font-normal ml-1">/ 21</span></p>
              <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(today.dailyStrain / 21) * 100}%`, backgroundColor: getStrainColour(today.dailyStrain) }} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <TrainingStat label="Workouts" value={todaysWorkouts.length.toString()} />
            <TrainingStat label="Duration" value={formatDuration(totalDuration)} />
            <TrainingStat label="Peak HR" value={maxHR > 0 ? `${maxHR}` : '--'} />
          </div>
          {todaysWorkouts.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">No workouts logged yet</div>
          ) : (
            <div className="space-y-3">
              {todaysWorkouts.map((workout) => <WorkoutCard key={workout.id} workout={workout} />)}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Total Workout Strain</span>
                <span className="text-lg font-bold text-[#0B1E17]">{totalWorkoutStrain.toFixed(1)}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Coach Note */}
      <section className="mb-6">
        <SectionLabel>Coach Note</SectionLabel>
        <div className="bg-[#0B1E17] rounded-3xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#D9FF00] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Award size={16} className="text-[#0B1E17]" />
            </div>
            <div>
              <p className="text-sm text-white/80 leading-relaxed">{status.shortCoachNote}</p>
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Next Best Action</p>
                <p className="text-sm font-medium text-[#D9FF00]">{status.nextBestAction}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-4">
        <Link to="/trends" className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <span className="text-sm font-medium text-[#0B1E17]">View full trends</span>
          <ArrowRight size={16} className="text-gray-400" />
        </Link>
      </div>
    </AppShell>
  );
}

function Loading() {
  return (<div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" /></div>);
}

function SectionLabel({ children }: { children: string }) {
  return <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3 ml-1">{children}</p>;
}

function MetricRow({ icon, label, value, delta, deltaLabel, positive, sub }: {
  icon: React.ReactNode; label: string; value: string; delta?: number; deltaLabel?: string; positive?: boolean; sub?: string;
}) {
  const showDelta = delta !== undefined && !isNaN(delta);
  const isGood = positive ?? (delta !== undefined && delta >= 0);
  const deltaColour = isGood ? '#22C55E' : '#EF4444';
  const deltaSign = delta !== undefined && delta > 0 ? '+' : '';
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-[#F4F6F3] flex items-center justify-center text-gray-400 flex-shrink-0 mt-0.5">{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] text-gray-400 uppercase tracking-wider">{label}</p>
        <p className="text-base font-semibold text-[#0B1E17]">{value}</p>
        {showDelta && deltaLabel && <p className="text-[11px]" style={{ color: deltaColour }}>{deltaSign}{delta}% {deltaLabel}</p>}
        {sub && <p className="text-[11px] text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

function TrainingStat({ label, value }: { label: string; value: string }) {
  return (<div className="bg-[#F4F6F3] rounded-2xl p-3 text-center"><p className="text-lg font-bold text-[#0B1E17]">{value}</p><p className="text-[9px] uppercase tracking-wider text-gray-400">{label}</p></div>);
}

function WorkoutCard({ workout }: { workout: Workout }) {
  const SPORT_COLOURS: Record<string, string> = { Swim: '#3B82F6', Bike: '#F59E0B', Run: '#EF4444', Strength: '#8B5CF6', Hybrid: '#10B981', Recovery: '#06B6D4' };
  const colour = SPORT_COLOURS[workout.sportType] || '#0B1E17';
  return (
    <Link to={`/sessions/${workout.id}`} className="flex items-center gap-3 p-3 rounded-2xl bg-[#F4F6F3] hover:bg-gray-100 transition-colors">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${colour}15` }}>
        <span className="text-sm font-bold" style={{ color: colour }}>{workout.sportType[0]}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[#0B1E17] truncate">{workout.title}</p>
        <p className="text-[11px] text-gray-400">{workout.durationMinutes}min &middot; {workout.averageHeartRate}bpm avg</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-bold text-[#0B1E17]">{workout.workoutStrain.toFixed(1)}</p>
        <p className="text-[9px] text-gray-400 uppercase">strain</p>
      </div>
    </Link>
  );
}

function getRecoveryColour(score: number): string { if (score >= 80) return '#D9FF00'; if (score >= 65) return '#22C55E'; if (score >= 50) return '#F59E0B'; if (score >= 35) return '#F97316'; return '#EF4444'; }
function getStrainColour(strain: number): string { if (strain < 8) return '#22C55E'; if (strain < 12) return '#D9FF00'; if (strain < 16) return '#F59E0B'; if (strain < 19) return '#F97316'; return '#EF4444'; }
function formatDuration(minutes: number): string { const h = Math.floor(minutes / 60); const m = minutes % 60; if (h === 0) return `${m}m`; if (m === 0) return `${h}h`; return `${h}h ${m}m`; }
