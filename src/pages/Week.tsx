import { useMemo } from 'react';
import { AppShell } from '@/components/AppShell';
import { WeeklyMiniBar } from '@/components/WeeklyMiniBar';
import { useAppData } from '@/hooks/useAppData';
import { calculateTrainingStatus } from '@/lib/trainingStatusEngine';
import { getEngineConfigFromSettings } from '@/lib/settings';
import { calculateWeeklyStatus, getDayStatus } from '@/lib/weekEngine';
import { DEFAULT_PROFILE, formatDayLabel } from '@/lib/data';
import { Link } from 'react-router-dom';
import { Activity, Clock, Dumbbell, Flame, TrendingUp, Moon, Award, AlertTriangle, ArrowUpRight } from 'lucide-react';

const SPORT_COLOURS: Record<string, string> = {
  Swim: '#3B82F6', Bike: '#F59E0B', Run: '#EF4444',
  Strength: '#8B5CF6', Hybrid: '#10B981', Recovery: '#06B6D4', Rest: '#94A3B8',
};

export default function WeekPage() {
  const { data, ready, settings } = useAppData();
  const config = settings ? getEngineConfigFromSettings(settings) : undefined;
  const { weekly, weekDays } = useMemo(() => {
    if (!data.length) return { weekly: null, weekDays: [] };
    const s = calculateTrainingStatus(data, DEFAULT_PROFILE, config);
    const w = calculateWeeklyStatus(data, s);
    return { weekly: w, weekDays: data.slice(-7) };
  }, [data]);

  if (!ready || !weekly) return <Loading />;

  const totalHours = Math.round(weekly.totalDurationMinutes / 60 * 10) / 10;
  const loadRatioPct = Math.min(100, (weekly.loadRatio / 1.5) * 100);
  const loadRatioColour = weekly.loadRatio > 1.2 ? '#EF4444' : weekly.loadRatio > 1.0 ? '#F59E0B' : '#22C55E';

  return (
    <AppShell>
      <header className="mb-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">This Week</p>
        <h1 className="text-2xl font-bold text-[#0B1E17]">Week Review</h1>
      </header>

      {/* Weekly Status Card */}
      <section className="mb-6">
        <div className="rounded-3xl p-6 relative overflow-hidden" style={{ backgroundColor: weekly.colour }}>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] opacity-60" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>Weekly Status</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: isLime(weekly.colour) ? '#0B1E1720' : '#fff20', color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>{weekly.totalSessions} sessions</span>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <Activity size={22} style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }} />
              <h2 className="text-2xl font-bold" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>{weekly.label}</h2>
            </div>
            <div className="flex items-center gap-5">
              <div><p className="text-lg font-bold" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>{totalHours}h</p><p className="text-[10px] opacity-60" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>Total Time</p></div>
              <div className="w-px h-8 opacity-20" style={{ backgroundColor: isLime(weekly.colour) ? '#0B1E17' : '#fff' }} />
              <div><p className="text-lg font-bold" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>{weekly.totalWeeklyStrain.toFixed(1)}</p><p className="text-[10px] opacity-60" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>Total Strain</p></div>
              <div className="w-px h-8 opacity-20" style={{ backgroundColor: isLime(weekly.colour) ? '#0B1E17' : '#fff' }} />
              <div><p className="text-lg font-bold" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>{weekly.avgDailyStrain.toFixed(1)}</p><p className="text-[10px] opacity-60" style={{ color: isLime(weekly.colour) ? '#0B1E17' : '#fff' }}>Avg Strain</p></div>
            </div>
          </div>
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${isLime(weekly.colour) ? '#0B1E17' : '#fff'}, transparent)` }} />
        </div>
      </section>

      {/* Weekly Metrics */}
      <section className="mb-6">
        <SectionLabel>Weekly Metrics</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <WeekMetricCard icon={<Flame size={16} />} label="Total Strain" value={weekly.totalWeeklyStrain.toFixed(1)} sub="7-day sum" colour="#F59E0B" />
          <WeekMetricCard icon={<ZapIcon />} label="Avg Daily Strain" value={weekly.avgDailyStrain.toFixed(1)} sub="/ 21 max" colour={getStrainColour(weekly.avgDailyStrain)} />
          <WeekMetricCard icon={<Dumbbell size={16} />} label="Sessions" value={`${weekly.totalSessions}`} sub="this week" colour="#3B82F6" />
          <WeekMetricCard icon={<Clock size={16} />} label="Duration" value={`${totalHours}h`} sub={`${Math.round(weekly.totalDurationMinutes % 60)}m`} colour="#10B981" />
          <WeekMetricCard icon={<TrendingUp size={16} />} label="Hard Days" value={`${weekly.hardDays}`} sub="strain >= 12" colour={weekly.hardDays >= 4 ? '#EF4444' : weekly.hardDays >= 3 ? '#F97316' : '#22C55E'} />
          <WeekMetricCard icon={<Moon size={16} />} label="Recovery / Rest" value={`${weekly.recoveryDays}`} sub={`+ ${weekly.restDays} rest`} colour="#06B6D4" />
        </div>
      </section>

      {/* Load Comparison */}
      <section className="mb-6">
        <SectionLabel>Load Comparison</SectionLabel>
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="text-center flex-1">
              <p className="text-2xl font-bold text-[#0B1E17]">{weekly.strain7Day.toFixed(1)}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">7-Day Avg</p>
            </div>
            <div className="flex flex-col items-center px-4"><div className="text-xs font-bold text-gray-300">VS</div></div>
            <div className="text-center flex-1">
              <p className="text-2xl font-bold text-[#0B1E17]">{weekly.strain42Day.toFixed(1)}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">42-Day Avg</p>
            </div>
          </div>
          <div className="bg-[#F4F6F3] rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-wider text-gray-400">Load Ratio</span>
              <span className="text-sm font-bold" style={{ color: loadRatioColour }}>{weekly.loadRatio.toFixed(2)}x</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${loadRatioPct}%`, backgroundColor: loadRatioColour }} />
            </div>
            <div className="flex justify-between mt-1.5">
              <span className="text-[9px] text-gray-400">Underloaded</span>
              <span className="text-[9px] text-gray-400">Balanced</span>
              <span className="text-[9px] text-gray-400">High Load</span>
            </div>
          </div>
        </div>
      </section>

      {/* Day-by-Day List */}
      <section className="mb-6">
        <SectionLabel>Daily Breakdown</SectionLabel>
        <div className="space-y-2">
          {weekDays.map(day => {
            const dayStatus = getDayStatus(day);
            return (
              <div key={day.date} className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 flex-shrink-0">
                    <p className="text-sm font-bold text-[#0B1E17]">{formatDayLabel(day.date)}</p>
                    <p className="text-[10px] text-gray-400">{new Date(day.date + 'T12:00:00').getDate()}</p>
                  </div>
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: getRecoveryColour(day.recoveryScore) }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#0B1E17]">{day.recoveryScore}</span><span className="text-[11px] text-gray-400">rec</span>
                      <span className="text-[11px] text-gray-300">|</span>
                      <span className="text-sm font-semibold text-[#0B1E17]">{day.dailyStrain.toFixed(1)}</span><span className="text-[11px] text-gray-400">strain</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${day.recoveryScore}%`, backgroundColor: getRecoveryColour(day.recoveryScore) }} />
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider" style={{ backgroundColor: `${dayStatus.colour}18`, color: dayStatus.colour }}>{dayStatus.label}</span>
                    <span className="text-[10px] text-gray-400">{day.workouts.length > 0 ? `${day.workouts.length} sess` : 'Rest'}</span>
                  </div>
                </div>
                {day.workouts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-gray-50">
                    {day.workouts.map(w => {
                      const sc = SPORT_COLOURS[w.sportType] || '#94A3B8';
                      return (
                        <Link key={w.id} to={`/sessions/${w.id}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium hover:opacity-80 transition-opacity" style={{ backgroundColor: `${sc}12`, color: sc }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sc }} />{w.sportType} &middot; {w.durationMinutes}m
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Coach Summary */}
      <section className="mb-6">
        <SectionLabel>Coach Summary</SectionLabel>
        <div className="space-y-3">
          <CoachCard icon={<Award size={16} />} iconBg="#22C55E" title="What Went Well" text={weekly.wentWell} />
          <CoachCard icon={<AlertTriangle size={16} />} iconBg="#F59E0B" title="Watch For" text={weekly.watchFor} />
          <CoachCard icon={<ArrowUpRight size={16} />} iconBg="#3B82F6" title="Suggested Adjustment" text={weekly.suggestedAdjustment} />
        </div>
      </section>

      <section className="mb-6">
        <SectionLabel>14-Day Strain</SectionLabel>
        <div className="bg-white rounded-3xl p-4 shadow-sm"><WeeklyMiniBar data={data.slice(-14)} /></div>
      </section>
      <div className="h-4" />
    </AppShell>
  );
}

function Loading() { return <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" /></div>; }
function SectionLabel({ children }: { children: string }) { return <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3 ml-1">{children}</p>; }
function isLime(c: string) { return c === '#D9FF00'; }
function getRecoveryColour(s: number) { if (s >= 80) return '#D9FF00'; if (s >= 65) return '#22C55E'; if (s >= 50) return '#F59E0B'; if (s >= 35) return '#F97316'; return '#EF4444'; }
function getStrainColour(s: number) { if (s < 8) return '#22C55E'; if (s < 12) return '#D9FF00'; if (s < 16) return '#F59E0B'; if (s < 19) return '#F97316'; return '#EF4444'; }
function ZapIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>; }

function WeekMetricCard({ icon, label, value, sub, colour = '#0B1E17' }: { icon: React.ReactNode; label: string; value: string; sub: string; colour?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${colour}15`, color: colour }}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-1.5"><span className="text-lg font-bold text-[#0B1E17]">{value}</span><span className="text-[11px] text-gray-400">{sub}</span></div>
      </div>
    </div>
  );
}

function CoachCard({ icon, iconBg, title, text }: { icon: React.ReactNode; iconBg: string; title: string; text: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${iconBg}18`, color: iconBg }}>{icon}</div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: iconBg }}>{title}</p>
          <p className="text-sm text-[#0B1E17] leading-relaxed">{text}</p>
        </div>
      </div>
    </div>
  );
}
