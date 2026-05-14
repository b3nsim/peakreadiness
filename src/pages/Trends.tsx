import { useMemo } from 'react';
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { useAppData } from '@/hooks/useAppData';
import { Activity, Heart, Flame, Zap, Moon, TrendingUp, AlertCircle } from 'lucide-react';
import type { DailyTrainingData } from '@/types';

interface ChartPoint {
  date: string;
  label: string;
  recoveryScore?: number;
  hrvRmssd?: number;
  restingHeartRate?: number;
  dailyStrain?: number;
  sleepPerformance?: number;
  load7?: number;
  load42?: number;
}

export default function TrendsPage() {
  const { data, ready } = useAppData();

  const { chartData, interpretation } = useMemo(() => {
    if (!data.length) return { chartData: [], interpretation: null };

    const last30 = data.slice(-30);
    const points: ChartPoint[] = last30.map((d, i) => {
      const globalIdx = data.length - 30 + i;
      // Rolling 7-day avg strain
      const slice7 = data.slice(Math.max(0, globalIdx - 6), globalIdx + 1);
      const load7 = slice7.reduce((s, x) => s + x.dailyStrain, 0) / slice7.length;
      // Rolling 42-day avg strain
      const slice42 = data.slice(Math.max(0, globalIdx - 41), globalIdx + 1);
      const load42 = slice42.reduce((s, x) => s + x.dailyStrain, 0) / slice42.length;

      return {
        date: d.date,
        label: new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        recoveryScore: d.recoveryScore,
        hrvRmssd: d.hrvRmssd,
        restingHeartRate: d.restingHeartRate,
        dailyStrain: d.dailyStrain,
        sleepPerformance: d.sleepPerformance,
        load7: Math.round(load7 * 10) / 10,
        load42: Math.round(load42 * 10) / 10,
      };
    });

    // Trend interpretation
    const interp = generateInterpretation(last30, points);
    return { chartData: points, interpretation: interp };
  }, [data]);

  if (!ready) return <Loading />;

  const hasData = chartData.length > 0;
  const recoveryAvg = hasData ? Math.round(chartData.reduce((s, d) => s + (d.recoveryScore || 0), 0) / chartData.length) : 0;
  const hrvAvg = hasData ? Math.round(chartData.reduce((s, d) => s + (d.hrvRmssd || 0), 0) / chartData.length) : 0;
  const rhrAvg = hasData ? Math.round(chartData.reduce((s, d) => s + (d.restingHeartRate || 0), 0) / chartData.length) : 0;
  const strainAvg = hasData ? (chartData.reduce((s, d) => s + (d.dailyStrain || 0), 0) / chartData.length).toFixed(1) : '0';
  const sleepAvg = hasData ? Math.round(chartData.reduce((s, d) => s + (d.sleepPerformance || 0), 0) / chartData.length) : 0;

  return (
    <AppShell>
      <header className="mb-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">PeakReadiness</p>
        <h1 className="text-2xl font-bold text-[#0B1E17]">Trends</h1>
        <p className="text-xs text-gray-400 mt-0.5">Last 30 days</p>
      </header>

      {/* Summary pills */}
      <section className="mb-6">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <SummaryPill icon={<Activity size={12} />} label="Avg Recovery" value={`${recoveryAvg}`} colour={getRecoveryColour(recoveryAvg)} />
          <SummaryPill icon={<Heart size={12} />} label="Avg HRV" value={`${hrvAvg}`} colour="#22C55E" />
          <SummaryPill icon={<Flame size={12} />} label="Avg RHR" value={`${rhrAvg}`} colour="#F59E0B" />
          <SummaryPill icon={<Zap size={12} />} label="Avg Strain" value={`${strainAvg}`} colour={getStrainColour(Number(strainAvg))} />
          <SummaryPill icon={<Moon size={12} />} label="Avg Sleep" value={`${sleepAvg}`} colour="#3B82F6" />
        </div>
      </section>

      {/* ===== CHART 1: Recovery Score ===== */}
      <section className="mb-6">
        <ChartCard icon={<Activity size={16} />} title="Recovery Score" colour={getRecoveryColour(recoveryAvg)}>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRec" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={65} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth={1} />
              <Area type="monotone" dataKey="recoveryScore" stroke="#22C55E" strokeWidth={2} fill="url(#gradRec)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ===== CHART 2: HRV ===== */}
      <section className="mb-6">
        <ChartCard icon={<Heart size={16} />} title="HRV" colour="#22C55E">
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradHrv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="hrvRmssd" stroke="#3B82F6" strokeWidth={2} fill="url(#gradHrv)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ===== CHART 3: Resting HR ===== */}
      <section className="mb-6">
        <ChartCard icon={<Flame size={16} />} title="Resting Heart Rate" colour="#F59E0B">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="restingHeartRate" stroke="#EF4444" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ===== CHART 4: Daily Strain ===== */}
      <section className="mb-6">
        <ChartCard icon={<Zap size={16} />} title="Daily Strain" colour="#F59E0B">
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradStrain" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis domain={[0, 21]} tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={12} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth={1} />
              <ReferenceLine y={16} stroke="#EF4444" strokeDasharray="4 4" strokeWidth={1} />
              <Area type="monotone" dataKey="dailyStrain" stroke="#F59E0B" strokeWidth={2} fill="url(#gradStrain)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ===== CHART 5: 7-Day Load vs 42-Day Baseline ===== */}
      <section className="mb-6">
        <ChartCard icon={<TrendingUp size={16} />} title="7-Day Load vs 42-Day Baseline" colour="#8B5CF6">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="load7" stroke="#8B5CF6" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} name="7d avg" />
              <Line type="monotone" dataKey="load42" stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="6 3" dot={false} activeDot={false} name="42d avg" />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 rounded-full bg-[#8B5CF6]" />
              <span className="text-[10px] text-gray-400">7-day avg</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 rounded-full bg-[#94A3B8]" style={{ background: 'repeating-linear-gradient(90deg, #94A3B8 0, #94A3B8 3px, transparent 3px, transparent 6px)' }} />
              <span className="text-[10px] text-gray-400">42-day avg</span>
            </div>
          </div>
        </ChartCard>
      </section>

      {/* ===== CHART 6: Sleep Performance ===== */}
      <section className="mb-6">
        <ChartCard icon={<Moon size={16} />} title="Sleep Performance" colour="#3B82F6">
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradSleep" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={75} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth={1} />
              <Area type="monotone" dataKey="sleepPerformance" stroke="#3B82F6" strokeWidth={2} fill="url(#gradSleep)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* ===== TREND INTERPRETATION ===== */}
      {interpretation && (
        <section className="mb-6">
          <div className="bg-[#0B1E17] rounded-3xl p-5 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle size={16} className="text-[#D9FF00]" />
                <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#D9FF00]">Trend Interpretation</span>
              </div>
              <p className="text-sm text-white/90 leading-relaxed mb-3">{interpretation.summary}</p>
              <div className="flex flex-wrap gap-2">
                {interpretation.tags.map((tag, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider" style={{
                    backgroundColor: tag.colour === '#EF4444' ? '#EF444420' : tag.colour === '#F59E0B' ? '#F59E0B20' : '#22C55E20',
                    color: tag.colour,
                    border: `1px solid ${tag.colour}30`,
                  }}>
                    {tag.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full opacity-5" style={{ background: 'radial-gradient(circle, #D9FF00, transparent)' }} />
          </div>
        </section>
      )}

      <div className="h-4" />
    </AppShell>
  );
}

// ===== INTERPRETATION ENGINE =====

interface Interpretation {
  summary: string;
  tags: { label: string; colour: string }[];
}

function generateInterpretation(_last30: DailyTrainingData[], points: ChartPoint[]): Interpretation {
  const tags: { label: string; colour: string }[] = [];

  // Recovery trend
  const first7 = points.slice(0, 7);
  const last7 = points.slice(-7);
  const firstRec = first7.reduce((s, d) => s + (d.recoveryScore || 0), 0) / first7.length;
  const lastRec = last7.reduce((s, d) => s + (d.recoveryScore || 0), 0) / last7.length;
  const recDelta = lastRec - firstRec;

  // Strain trend
  const firstStrain = first7.reduce((s, d) => s + (d.dailyStrain || 0), 0) / first7.length;
  const lastStrain = last7.reduce((s, d) => s + (d.dailyStrain || 0), 0) / last7.length;
  const strainDelta = lastStrain - firstStrain;

  // HRV trend
  const firstHrv = first7.reduce((s, d) => s + (d.hrvRmssd || 0), 0) / first7.length;
  const lastHrv = last7.reduce((s, d) => s + (d.hrvRmssd || 0), 0) / last7.length;
  const hrvDelta = lastHrv - firstHrv;

  // Sleep trend
  const firstSleep = first7.reduce((s, d) => s + (d.sleepPerformance || 0), 0) / first7.length;
  const lastSleep = last7.reduce((s, d) => s + (d.sleepPerformance || 0), 0) / last7.length;
  const sleepDelta = lastSleep - firstSleep;

  // RHR trend
  const firstRhr = first7.reduce((s, d) => s + (d.restingHeartRate || 0), 0) / first7.length;
  const lastRhr = last7.reduce((s, d) => s + (d.restingHeartRate || 0), 0) / last7.length;
  const rhrDelta = lastRhr - firstRhr;

  // Build summary
  const parts: string[] = [];

  if (recDelta < -5 && strainDelta > 1.5) {
    parts.push('Recovery has been trending down while strain is rising.');
    tags.push({ label: 'Rising Load', colour: '#EF4444' }, { label: 'Falling Recovery', colour: '#F59E0B' });
  } else if (recDelta > 5 && strainDelta < -1) {
    parts.push('Recovery is improving and strain is coming down.');
    tags.push({ label: 'Recovery Building', colour: '#22C55E' });
  } else if (recDelta > 3 && strainDelta > 0.5) {
    parts.push('Recovery is holding up well despite increasing training load.');
    tags.push({ label: 'Good Adaptation', colour: '#22C55E' });
  } else if (Math.abs(recDelta) < 3 && Math.abs(strainDelta) < 1) {
    parts.push('Recovery and strain have been relatively stable.');
    tags.push({ label: 'Stable', colour: '#3B82F6' });
  } else {
    parts.push('Mixed signals this period.');
    tags.push({ label: 'Mixed', colour: '#F59E0B' });
  }

  if (hrvDelta < -4) {
    parts.push('HRV has been declining, which can indicate accumulating fatigue.');
    tags.push({ label: 'Declining HRV', colour: '#F59E0B' });
  } else if (hrvDelta > 3) {
    parts.push('HRV is trending upward — a good sign of recovery.');
    tags.push({ label: 'Rising HRV', colour: '#22C55E' });
  }

  if (rhrDelta > 2) {
    parts.push('Resting heart rate is elevated above baseline.');
    tags.push({ label: 'Elevated RHR', colour: '#EF4444' });
  }

  if (sleepDelta < -5) {
    parts.push('Sleep quality has degraded — prioritise rest.');
    tags.push({ label: 'Poor Sleep Trend', colour: '#F59E0B' });
  }

  // Action suggestion
  if (recDelta < -5 && strainDelta > 1.5) {
    parts.push('You may benefit from a lower-load day or an extra rest day soon.');
  } else if (lastRec < 50) {
    parts.push('With recovery below 50, consider backing off intensity this week.');
  } else if (lastRec > 70 && lastStrain < 12) {
    parts.push('You are in a good position to add quality work if your plan calls for it.');
  }

  return {
    summary: parts.join(' '),
    tags,
  };
}

// ===== COMPONENTS =====

function Loading() { return <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" /></div>; }

function ChartCard({ icon, title, colour, children }: { icon: React.ReactNode; title: string; colour: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${colour}15`, color: colour }}>{icon}</div>
        <span className="text-sm font-semibold text-[#0B1E17]">{title}</span>
      </div>
      {children}
    </div>
  );
}

function SummaryPill({ icon, label, value, colour }: { icon: React.ReactNode; label: string; value: string; colour: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white shadow-sm flex-shrink-0">
      <span style={{ color: colour }}>{icon}</span>
      <span className="text-[10px] text-gray-400 uppercase tracking-wider">{label}</span>
      <span className="text-xs font-bold" style={{ color: colour }}>{value}</span>
    </div>
  );
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; dataKey: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const keyLabels: Record<string, string> = {
    recoveryScore: 'Recovery', hrvRmssd: 'HRV', restingHeartRate: 'RHR',
    dailyStrain: 'Strain', sleepPerformance: 'Sleep', load7: '7d Load', load42: '42d Load',
  };
  const keyColours: Record<string, string> = {
    recoveryScore: '#22C55E', hrvRmssd: '#3B82F6', restingHeartRate: '#EF4444',
    dailyStrain: '#F59E0B', sleepPerformance: '#3B82F6', load7: '#8B5CF6', load42: '#94A3B8',
  };
  return (
    <div className="bg-[#0B1E17] rounded-xl px-3 py-2 shadow-lg">
      <p className="text-[10px] text-white/50 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: keyColours[entry.dataKey] || '#fff' }} />
          <span className="text-[10px] text-white/70">{keyLabels[entry.dataKey] || entry.dataKey}:</span>
          <span className="text-xs font-bold text-white">{typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function getRecoveryColour(s: number) { if (s >= 80) return '#D9FF00'; if (s >= 65) return '#22C55E'; if (s >= 50) return '#F59E0B'; if (s >= 35) return '#F97316'; return '#EF4444'; }
function getStrainColour(s: number) { if (s < 8) return '#22C55E'; if (s < 12) return '#D9FF00'; if (s < 16) return '#F59E0B'; if (s < 19) return '#F97316'; return '#EF4444'; }
