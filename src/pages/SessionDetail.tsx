import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppData } from '@/hooks/useAppData';
import { formatDisplayDate, formatDayLabel, DEFAULT_PROFILE } from '@/lib/data';
import {
  ArrowLeft, Clock, Zap, Heart, Flame, MapPin,
  Activity, TrendingUp, AlertTriangle, CheckCircle, Info,
} from 'lucide-react';
import type { Workout, DailyTrainingData } from '@/types';

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, ready } = useAppData();

  const result = useMemo(() => {
    if (!data.length || !id) return null;

    // Find the workout and its day context
    let foundWorkout: Workout | null = null;
    let foundDay: DailyTrainingData | null = null;
    let dayIndex = -1;

    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const w = d.workouts.find(x => x.id === id);
      if (w) {
        foundWorkout = w;
        foundDay = d;
        dayIndex = i;
        break;
      }
    }

    if (!foundWorkout || !foundDay) return null;

    // Get next day data for context
    const nextDay = dayIndex < data.length - 1 ? data[dayIndex + 1] : null;
    const prevDay = dayIndex > 0 ? data[dayIndex - 1] : null;

    // Calculate total strain for the day
    const dayTotalStrain = foundDay.workouts.reduce((s, w) => s + w.workoutStrain, 0);

    // Zone percentages
    const z = foundWorkout.zones;
    const zoneTotal = Math.max(1, z.zone1Minutes + z.zone2Minutes + z.zone3Minutes + z.zone4Minutes + z.zone5Minutes);
    const zonePcts = {
      z1: Math.round((z.zone1Minutes / zoneTotal) * 100),
      z2: Math.round((z.zone2Minutes / zoneTotal) * 100),
      z3: Math.round((z.zone3Minutes / zoneTotal) * 100),
      z4: Math.round((z.zone4Minutes / zoneTotal) * 100),
      z5: Math.round((z.zone5Minutes / zoneTotal) * 100),
    };

    // Session interpretation
    const interpretation = interpretSession(foundWorkout, foundDay, prevDay);

    // Next-day adjustment
    const adjustment = suggestNextDayAdjustment(foundWorkout, foundDay, nextDay, data);

    return {
      workout: foundWorkout,
      day: foundDay,
      nextDay,
      dayTotalStrain,
      zonePcts,
      interpretation,
      adjustment,
    };
  }, [data, id]);

  if (!ready) return <Loading />;
  if (!result) return <NotFound onBack={() => navigate(-1)} />;

  const { workout, day, dayTotalStrain, zonePcts, interpretation, adjustment } = result;
  const sportColour = SPORT_COLOURS[workout.sportType] || '#0B1E17';
  const isLime = sportColour === '#D9FF00';

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      {/* Top Bar */}
      <div className="sticky top-0 z-40 bg-[#F4F6F3]/95 backdrop-blur-sm">
        <div className="max-w-lg mx-auto px-5 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center hover:bg-gray-50 transition-colors">
            <ArrowLeft size={18} className="text-[#0B1E17]" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-gray-400">Session Detail</p>
          </div>
        </div>
      </div>

      <main className="pb-28 px-5 max-w-lg mx-auto">
        {/* ===== HEADER CARD ===== */}
        <div className="rounded-3xl p-6 relative overflow-hidden mb-6" style={{ backgroundColor: sportColour }}>
          <div className="relative z-10">
            {/* Sport badge */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] opacity-60" style={{ color: isLime ? '#0B1E17' : '#fff' }}>
                {workout.sportType}
              </span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full opacity-60" style={{ backgroundColor: isLime ? '#0B1E1720' : '#fff20', color: isLime ? '#0B1E17' : '#fff' }}>
                {formatDayLabel(workout.date)}, {formatDisplayDate(workout.date)}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-xl font-bold mb-4" style={{ color: isLime ? '#0B1E17' : '#fff' }}>
              {workout.title}
            </h1>

            {/* Key stats row */}
            <div className="flex items-center gap-5">
              <div>
                <p className="text-lg font-bold" style={{ color: isLime ? '#0B1E17' : '#fff' }}>{formatDuration(workout.durationMinutes)}</p>
                <p className="text-[10px] opacity-60" style={{ color: isLime ? '#0B1E17' : '#fff' }}>Duration</p>
              </div>
              <div className="w-px h-8 opacity-20" style={{ backgroundColor: isLime ? '#0B1E17' : '#fff' }} />
              <div>
                <p className="text-lg font-bold" style={{ color: isLime ? '#0B1E17' : '#fff' }}>{workout.workoutStrain.toFixed(1)}</p>
                <p className="text-[10px] opacity-60" style={{ color: isLime ? '#0B1E17' : '#fff' }}>Strain</p>
              </div>
              <div className="w-px h-8 opacity-20" style={{ backgroundColor: isLime ? '#0B1E17' : '#fff' }} />
              <div>
                <p className="text-lg font-bold" style={{ color: isLime ? '#0B1E17' : '#fff' }}>{workout.averageHeartRate}</p>
                <p className="text-[10px] opacity-60" style={{ color: isLime ? '#0B1E17' : '#fff' }}>Avg HR</p>
              </div>
              {workout.distanceKm && workout.distanceKm > 0 && (
                <>
                  <div className="w-px h-8 opacity-20" style={{ backgroundColor: isLime ? '#0B1E17' : '#fff' }} />
                  <div>
                    <p className="text-lg font-bold" style={{ color: isLime ? '#0B1E17' : '#fff' }}>{workout.distanceKm.toFixed(1)}</p>
                    <p className="text-[10px] opacity-60" style={{ color: isLime ? '#0B1E17' : '#fff' }}>km</p>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${isLime ? '#0B1E17' : '#fff'}, transparent)` }} />
        </div>

        {/* ===== METRICS GRID ===== */}
        <section className="mb-6">
          <SectionLabel>Session Metrics</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <MetricCard icon={<Clock size={16} />} label="Duration" value={formatDuration(workout.durationMinutes)} sub="total time" colour="#10B981" />
            <MetricCard icon={<Zap size={16} />} label="Strain" value={workout.workoutStrain.toFixed(1)} sub="/ 21 max" colour={getStrainColour(workout.workoutStrain)} />
            <MetricCard icon={<Heart size={16} />} label="Average HR" value={`${workout.averageHeartRate}`} sub="bpm" colour="#EF4444" />
            <MetricCard icon={<Flame size={16} />} label="Max HR" value={`${workout.maxHeartRate}`} sub={`${Math.round((workout.maxHeartRate / DEFAULT_PROFILE.maxHeartRate) * 100)}% of max`} colour="#F97316" />
            {workout.distanceKm && workout.distanceKm > 0 && (
              <MetricCard icon={<MapPin size={16} />} label="Distance" value={`${workout.distanceKm.toFixed(1)}`} sub="km" colour="#3B82F6" />
            )}
            {workout.calories && workout.calories > 0 && (
              <MetricCard icon={<Activity size={16} />} label="Calories" value={`${workout.calories}`} sub="kcal" colour="#F59E0B" />
            )}
          </div>
        </section>

        {/* ===== HEART RATE ZONES ===== */}
        <section className="mb-6">
          <SectionLabel>Heart Rate Zones</SectionLabel>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            {/* Stacked zone bar */}
            <div className="flex h-4 rounded-full overflow-hidden mb-4">
              {zonePcts.z1 > 0 && <div className="h-full transition-all" style={{ width: `${zonePcts.z1}%`, backgroundColor: ZONE_COLOURS.z1 }} />}
              {zonePcts.z2 > 0 && <div className="h-full transition-all" style={{ width: `${zonePcts.z2}%`, backgroundColor: ZONE_COLOURS.z2 }} />}
              {zonePcts.z3 > 0 && <div className="h-full transition-all" style={{ width: `${zonePcts.z3}%`, backgroundColor: ZONE_COLOURS.z3 }} />}
              {zonePcts.z4 > 0 && <div className="h-full transition-all" style={{ width: `${zonePcts.z4}%`, backgroundColor: ZONE_COLOURS.z4 }} />}
              {zonePcts.z5 > 0 && <div className="h-full transition-all" style={{ width: `${zonePcts.z5}%`, backgroundColor: ZONE_COLOURS.z5 }} />}
            </div>

            {/* Zone breakdown */}
            <div className="space-y-2.5">
              <ZoneRow label="Zone 1" minutes={workout.zones.zone1Minutes} pct={zonePcts.z1} range="50-60%" colour={ZONE_COLOURS.z1} description="Recovery" />
              <ZoneRow label="Zone 2" minutes={workout.zones.zone2Minutes} pct={zonePcts.z2} range="60-70%" colour={ZONE_COLOURS.z2} description="Aerobic" />
              <ZoneRow label="Zone 3" minutes={workout.zones.zone3Minutes} pct={zonePcts.z3} range="70-80%" colour={ZONE_COLOURS.z3} description="Tempo" />
              <ZoneRow label="Zone 4" minutes={workout.zones.zone4Minutes} pct={zonePcts.z4} range="80-90%" colour={ZONE_COLOURS.z4} description="Threshold" />
              <ZoneRow label="Zone 5" minutes={workout.zones.zone5Minutes} pct={zonePcts.z5} range="90-100%" colour={ZONE_COLOURS.z5} description="VO2 Max" />
            </div>

            {/* Zone interpretation */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-1">Zone Profile</p>
              <p className="text-sm text-[#0B1E17]">{getZoneProfileDescription(zonePcts, workout.sportType)}</p>
            </div>
          </div>
        </section>

        {/* ===== DAY CONTEXT ===== */}
        <section className="mb-6">
          <SectionLabel>Day Context</SectionLabel>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="grid grid-cols-3 gap-3 mb-4">
              <ContextStat label="Day Strain" value={day.dailyStrain.toFixed(1)} colour={getStrainColour(day.dailyStrain)} />
              <ContextStat label="Recovery" value={`${day.recoveryScore}`} colour={getRecoveryColour(day.recoveryScore)} />
              <ContextStat label="HRV" value={`${day.hrvRmssd}`} colour="#3B82F6" />
            </div>
            <div className="flex items-center gap-2">
              <Info size={12} className="text-gray-400 flex-shrink-0" />
              <p className="text-[11px] text-gray-400">
                This session contributed {dayTotalStrain > 0 ? Math.round((workout.workoutStrain / dayTotalStrain) * 100) : 0}% of today's total strain.
              </p>
            </div>
          </div>
        </section>

        {/* ===== SESSION INTERPRETATION ===== */}
        <section className="mb-6">
          <SectionLabel>Session Interpretation</SectionLabel>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${interpretation.colour}15` }}>
                {interpretation.icon}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0B1E17] mb-1">{interpretation.title}</p>
                <p className="text-sm text-gray-500 leading-relaxed">{interpretation.description}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== NEXT-DAY ADJUSTMENT ===== */}
        <section className="mb-6">
          <SectionLabel>Next-Day Adjustment</SectionLabel>
          <div className="rounded-3xl p-5 relative overflow-hidden" style={{ backgroundColor: adjustment.bgColour }}>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <span style={{ color: adjustment.textColour }}>{adjustment.icon}</span>
                <span className="text-xs font-semibold uppercase tracking-[0.15em] opacity-70" style={{ color: adjustment.textColour }}>{adjustment.label}</span>
              </div>
              <p className="text-sm font-medium leading-relaxed" style={{ color: adjustment.textColour }}>{adjustment.text}</p>
            </div>
            <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${adjustment.textColour}, transparent)` }} />
          </div>
        </section>

        {/* Bottom padding */}
        <div className="h-4" />
      </main>
    </div>
  );
}

// ===== SESSION INTERPRETATION ENGINE =====

interface Interpretation {
  title: string;
  description: string;
  colour: string;
  icon: React.ReactNode;
}

function interpretSession(workout: Workout, _day: DailyTrainingData, prevDay: DailyTrainingData | null): Interpretation {
  const strain = workout.workoutStrain;
  const sport = workout.sportType;
  const z1z2 = workout.zones.zone1Minutes + workout.zones.zone2Minutes;
  const z3z4z5 = workout.zones.zone3Minutes + workout.zones.zone4Minutes + workout.zones.zone5Minutes;
  const totalMin = Math.max(1, workout.durationMinutes);
  const easyPct = (z1z2 / totalMin) * 100;
  const hardPct = (z3z4z5 / totalMin) * 100;

  // Recovery sport
  if (sport === 'Recovery') {
    return {
      title: 'Recovery Session',
      description: 'This was a low-load recovery session designed to promote blood flow without adding training stress. Good choice for a rest or recovery day.',
      colour: '#06B6D4',
      icon: <Activity size={18} style={{ color: '#06B6D4' }} />,
    };
  }

  // Low strain
  if (strain < 4) {
    return {
      title: 'Light Session',
      description: 'This was a low-load session. Good for recovery, maintenance, or a technique-focused day. Minimal training stress added.',
      colour: '#22C55E',
      icon: <CheckCircle size={18} style={{ color: '#22C55E' }} />,
    };
  }

  // Controlled aerobic
  if (easyPct > 70 && strain < 10) {
    return {
      title: 'Controlled Aerobic Session',
      description: 'This was a controlled aerobic session. Most time was spent in lower heart rate zones, which builds endurance without excessive strain. This is productive, sustainable training.',
      colour: '#22C55E',
      icon: <CheckCircle size={18} style={{ color: '#22C55E' }} />,
    };
  }

  // Mixed / tempo
  if (hardPct > 40 && strain >= 8 && strain < 14) {
    return {
      title: 'Mixed-Intensity Session',
      description: 'This session added useful training load without excessive strain. A good balance of aerobic work with some harder efforts. Watch recovery tomorrow and adjust accordingly.',
      colour: '#F59E0B',
      icon: <TrendingUp size={18} style={{ color: '#F59E0B' }} />,
    };
  }

  // High strain
  if (strain >= 14 || (workout.zones.zone5Minutes > totalMin * 0.15)) {
    const prevStrain = prevDay?.dailyStrain ?? 0;
    let desc = 'This was a high-strain session. Significant time in higher heart rate zones means your body will need time to recover.';
    if (prevStrain > 12) {
      desc += ' You also had elevated strain yesterday — avoid stacking another hard session tomorrow unless recovery is strong.';
    } else {
      desc += ' Avoid stacking another hard session tomorrow unless your recovery score is above 70.';
    }
    return {
      title: 'High-Strain Session',
      description: desc,
      colour: '#F97316',
      icon: <AlertTriangle size={18} style={{ color: '#F97316' }} />,
    };
  }

  // Moderate default
  return {
    title: 'Moderate Training Session',
    description: 'This session added useful training load without excessive strain. A solid training stimulus that should be manageable with normal recovery.',
    colour: '#3B82F6',
    icon: <Info size={18} style={{ color: '#3B82F6' }} />,
  };
}

// ===== NEXT-DAY ADJUSTMENT ENGINE =====

interface Adjustment {
  label: string;
  text: string;
  bgColour: string;
  textColour: string;
  icon: React.ReactNode;
}

function suggestNextDayAdjustment(
  workout: Workout,
  day: DailyTrainingData,
  _nextDay: DailyTrainingData | null,
  _allData: DailyTrainingData[],
): Adjustment {
  const strain = workout.workoutStrain;
  const recovery = day.recoveryScore;

  // High strain session
  if (strain >= 14) {
    if (recovery < 50) {
      return {
        label: 'Priority: Recover',
        text: 'Your recovery is below 50 after this hard session. Tomorrow should be easy — a recovery ride, easy swim, or full rest day. No intensity.',
        bgColour: '#0B1E17',
        textColour: '#FFFFFF',
        icon: <AlertTriangle size={16} />,
      };
    }
    return {
      label: 'Go Easy Tomorrow',
      text: 'After this high-strain session, keep tomorrow easy. Aim for Zone 1-2 only, or take a rest day. Your body needs time to adapt.',
      bgColour: '#FEF3C7',
      textColour: '#92400E',
      icon: <TrendingUp size={16} />,
    };
  }

  // Moderate strain
  if (strain >= 8) {
    if (recovery < 55) {
      return {
        label: 'Back Off',
        text: 'Recovery is on the lower side. Tomorrow should be a lighter day — easy aerobic work or active recovery. Skip intervals or hard efforts.',
        bgColour: '#FEF3C7',
        textColour: '#92400E',
        icon: <Activity size={16} />,
      };
    }
    return {
      label: 'Normal Training',
      text: 'This was a solid session. If recovery stays above 60 overnight, you can train normally tomorrow. Follow your plan.',
      bgColour: '#DCFCE7',
      textColour: '#166534',
      icon: <CheckCircle size={16} />,
    };
  }

  // Low strain / recovery
  if (strain < 4 || workout.sportType === 'Recovery') {
    return {
      label: 'Ready to Go',
      text: 'This light session kept stress low. You are well-positioned for a normal or harder session tomorrow if your plan calls for it.',
      bgColour: '#DCFCE7',
      textColour: '#166534',
      icon: <CheckCircle size={16} />,
    };
  }

  // Default
  return {
    label: 'Follow Your Plan',
    text: 'This session added manageable load. Check your recovery score in the morning and adjust the next session based on how you feel.',
    bgColour: '#EFF6FF',
    textColour: '#1E40AF',
    icon: <Info size={16} />,
  };
}

// ===== ZONE PROFILE DESCRIPTION =====

function getZoneProfileDescription(zonePcts: { z1: number; z2: number; z3: number; z4: number; z5: number }, sport: string): string {
  const dominant = zonePcts.z1 >= zonePcts.z2 && zonePcts.z1 >= zonePcts.z3 && zonePcts.z1 >= zonePcts.z4 && zonePcts.z1 >= zonePcts.z5 ? 'Zone 1'
    : zonePcts.z2 >= zonePcts.z1 && zonePcts.z2 >= zonePcts.z3 && zonePcts.z2 >= zonePcts.z4 && zonePcts.z2 >= zonePcts.z5 ? 'Zone 2'
    : zonePcts.z3 >= zonePcts.z1 && zonePcts.z3 >= zonePcts.z2 && zonePcts.z3 >= zonePcts.z4 && zonePcts.z3 >= zonePcts.z5 ? 'Zone 3'
    : zonePcts.z4 >= zonePcts.z1 && zonePcts.z4 >= zonePcts.z2 && zonePcts.z4 >= zonePcts.z3 && zonePcts.z4 >= zonePcts.z5 ? 'Zone 4'
    : 'Zone 5';

  const easyTotal = zonePcts.z1 + zonePcts.z2;

  if (easyTotal > 80) {
    if (sport === 'Run') return 'Aerobic base run — mostly easy running building endurance.';
    if (sport === 'Bike') return 'Endurance ride — long, steady effort in aerobic zones.';
    if (sport === 'Swim') return 'Easy aerobic swimming — technique and endurance focus.';
    return 'Mostly easy aerobic work — good for building aerobic capacity.';
  }

  if (zonePcts.z4 > 25 || zonePcts.z5 > 15) {
    if (sport === 'Run') return 'Hard run — significant time at threshold or above. Quality interval or tempo work.';
    if (sport === 'Bike') return 'High-intensity ride — threshold or VO2 work. Demanding session.';
    return 'High-intensity work — significant time at threshold or above.';
  }

  if (zonePcts.z3 > 25) {
    if (sport === 'Run') return 'Tempo-style run — steady effort in the tempo zone.';
    if (sport === 'Bike') return 'Tempo or sweet spot ride — moderate-to-hard sustained effort.';
    return 'Moderate-to-hard effort with good tempo zone time.';
  }

  return `Mixed profile with dominant time in ${dominant}. Balanced effort across zones.`;
}

// ===== COMPONENTS =====

function SectionLabel({ children }: { children: string }) {
  return <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3 ml-1">{children}</p>;
}

function MetricCard({ icon, label, value, sub, colour = '#0B1E17' }: { icon: React.ReactNode; label: string; value: string; sub: string; colour?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${colour}15`, color: colour }}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-1.5"><span className="text-lg font-bold text-[#0B1E17]">{value}</span>{sub && <span className="text-[11px] text-gray-400">{sub}</span>}</div>
      </div>
    </div>
  );
}

function ZoneRow({ label, minutes, pct, range, colour, description }: { label: string; minutes: number; pct: number; range: string; colour: string; description: string }) {
  if (minutes === 0) return null;
  return (
    <div className="flex items-center gap-3">
      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: colour }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#0B1E17]">{label} <span className="text-[10px] text-gray-400 font-normal">({range}% maxHR)</span></span>
          <span className="text-sm font-bold text-[#0B1E17]">{minutes}m</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: colour }} />
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5">{description} &middot; {pct}% of session</p>
      </div>
    </div>
  );
}

function ContextStat({ label, value, colour }: { label: string; value: string; colour: string }) {
  return (
    <div className="text-center">
      <p className="text-xl font-bold" style={{ color: colour }}>{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-gray-400">{label}</p>
    </div>
  );
}

function Loading() {
  return (<div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" /></div>);
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-[#F4F6F3] flex flex-col items-center justify-center px-6">
      <p className="text-2xl font-bold text-[#0B1E17] mb-2">Session not found</p>
      <p className="text-sm text-gray-400 mb-6">This session may have been removed or the link is incorrect.</p>
      <button onClick={onBack} className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0B1E17] text-white text-sm font-medium hover:opacity-90 transition-opacity">
        <ArrowLeft size={16} /> Go Back
      </button>
    </div>
  );
}

// ===== HELPERS =====

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getStrainColour(strain: number): string { if (strain < 8) return '#22C55E'; if (strain < 12) return '#D9FF00'; if (strain < 16) return '#F59E0B'; if (strain < 19) return '#F97316'; return '#EF4444'; }
function getRecoveryColour(score: number): string { if (score >= 80) return '#D9FF00'; if (score >= 65) return '#22C55E'; if (score >= 50) return '#F59E0B'; if (score >= 35) return '#F97316'; return '#EF4444'; }

const SPORT_COLOURS: Record<string, string> = {
  Swim: '#3B82F6', Bike: '#F59E0B', Run: '#EF4444',
  Strength: '#8B5CF6', Hybrid: '#10B981', Recovery: '#06B6D4', Rest: '#94A3B8',
};

const ZONE_COLOURS = {
  z1: '#94A3B8',
  z2: '#22C55E',
  z3: '#F59E0B',
  z4: '#EF4444',
  z5: '#8B5CF6',
};
