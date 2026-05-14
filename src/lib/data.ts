import type { DailyTrainingData, Workout, HeartRateZones, SportType, AthleteProfile, TrendPoint } from '@/types';

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return (s >>> 0) / 4294967296;
  };
}

function fmt(d: Date): string { return d.toISOString().split('T')[0]; }
function addDays(d: Date, days: number): Date { const r = new Date(d); r.setDate(r.getDate() + days); return r; }
function clamp(n: number, min: number, max: number): number { return Math.max(min, Math.min(max, n)); }
function r0(n: number): number { return Math.round(n); }
function r1(n: number): number { return Math.round(n * 10) / 10; }

export const DEFAULT_PROFILE: AthleteProfile = {
  name: 'Alex', age: 32, weightKg: 72, maxHeartRate: 185,
  restingHeartRateBaseline: 48, hrvBaseline: 62, ftpWatts: 280,
};

const SPORTS: SportType[] = ['Swim', 'Bike', 'Run', 'Strength', 'Hybrid', 'Recovery'];

function generateZones(sport: SportType, intensity: number, duration: number, rand: () => number): HeartRateZones {
  const z: HeartRateZones = { zone1Minutes: 0, zone2Minutes: 0, zone3Minutes: 0, zone4Minutes: 0, zone5Minutes: 0 };
  const warmup = Math.min(10, Math.round(duration * 0.12));
  z.zone1Minutes += Math.round(warmup * 0.6);
  z.zone2Minutes += warmup - z.zone1Minutes;
  const cooldown = Math.min(8, Math.round(duration * 0.08));
  z.zone1Minutes += cooldown;

  const work = duration - warmup - cooldown;
  if (work <= 0) return z;

  const dist = () => rand() * 0.3 + 0.35;

  if (sport === 'Swim') {
    if (intensity < 0.4) { z.zone2Minutes += r0(work * dist()); z.zone1Minutes += work - z.zone2Minutes; }
    else if (intensity < 0.7) { z.zone3Minutes += r0(work * dist()); z.zone4Minutes += r0(work * dist() * 0.6); z.zone2Minutes += work - z.zone3Minutes - z.zone4Minutes; }
    else { z.zone4Minutes += r0(work * dist()); z.zone5Minutes += r0(work * dist() * 0.5); z.zone3Minutes += work - z.zone4Minutes - z.zone5Minutes; }
  } else if (sport === 'Bike') {
    if (intensity < 0.4) { z.zone2Minutes += r0(work * dist() * 1.2); z.zone1Minutes += work - z.zone2Minutes; }
    else if (intensity < 0.7) { z.zone2Minutes += r0(work * dist() * 0.8); z.zone3Minutes += r0(work * dist()); z.zone4Minutes += work - z.zone2Minutes - z.zone3Minutes; }
    else { z.zone3Minutes += r0(work * dist() * 0.7); z.zone4Minutes += r0(work * dist()); z.zone5Minutes += work - z.zone3Minutes - z.zone4Minutes; }
  } else if (sport === 'Run') {
    if (intensity < 0.4) { z.zone2Minutes += r0(work * dist() * 1.1); z.zone1Minutes += work - z.zone2Minutes; }
    else if (intensity < 0.7) { z.zone2Minutes += r0(work * dist() * 0.7); z.zone3Minutes += r0(work * dist()); z.zone4Minutes += work - z.zone2Minutes - z.zone3Minutes; }
    else { z.zone4Minutes += r0(work * dist()); z.zone3Minutes += r0(work * dist() * 0.6); z.zone5Minutes += work - z.zone4Minutes - z.zone5Minutes; }
  } else if (sport === 'Strength') {
    z.zone3Minutes += r0(work * dist()); z.zone4Minutes += r0(work * dist() * 0.8); z.zone2Minutes += work - z.zone3Minutes - z.zone4Minutes;
  } else if (sport === 'Hybrid') {
    z.zone2Minutes += r0(work * dist() * 0.6); z.zone3Minutes += r0(work * dist()); z.zone4Minutes += work - z.zone2Minutes - z.zone3Minutes;
  } else {
    z.zone1Minutes += r0(work * dist() * 1.5); z.zone2Minutes += work - z.zone1Minutes;
  }

  const total = z.zone1Minutes + z.zone2Minutes + z.zone3Minutes + z.zone4Minutes + z.zone5Minutes;
  const diff = duration - total;
  if (diff > 0) z.zone1Minutes += diff;
  if (diff < 0) {
    const keys: (keyof HeartRateZones)[] = ['zone5Minutes', 'zone4Minutes', 'zone3Minutes', 'zone2Minutes', 'zone1Minutes'];
    let remaining = -diff;
    for (const key of keys) { const trim = Math.min(remaining, z[key]); z[key] -= trim; remaining -= trim; if (remaining <= 0) break; }
  }
  return z;
}

function generateWorkout(date: string, sport: SportType, intensity: number, profile: AthleteProfile, rand: () => number, idx: number): Workout | null {
  if (sport === 'Rest') return null;
  const durRanges: Record<SportType, [number, number]> = {
    Swim: intensity < 0.4 ? [30, 45] : intensity < 0.7 ? [45, 75] : [60, 90],
    Bike: intensity < 0.4 ? [60, 120] : intensity < 0.7 ? [90, 180] : [120, 240],
    Run: intensity < 0.4 ? [30, 60] : intensity < 0.7 ? [45, 75] : [60, 120],
    Strength: [30, 60], Hybrid: [60, 120], Recovery: [20, 45], Rest: [0, 0],
  };
  const [minD, maxD] = durRanges[sport];
  const duration = r0(minD + rand() * (maxD - minD));
  const hrMin = intensity < 0.4 ? 110 : intensity < 0.7 ? 135 : 155;
  const hrMax2 = intensity < 0.4 ? 135 : intensity < 0.7 ? 155 : profile.maxHeartRate;
  const avgHR = r0(hrMin + rand() * (hrMax2 - hrMin));
  const mxHR = r0(avgHR + 5 + rand() * (profile.maxHeartRate - avgHR - 5));
  const zones = generateZones(sport, intensity, duration, rand);
  const wStrain = r1(clamp(sport === 'Recovery' ? rand() * 3 + 1 : rand() * 9 + 2, 1, 12));

  let distanceKm: number | undefined;
  if (sport === 'Swim') distanceKm = r1(duration * (1.5 + rand() * 0.8) / 100);
  else if (sport === 'Bike') distanceKm = r1((duration / 60) * (25 + rand() * 20));
  else if (sport === 'Run') distanceKm = r1((duration / 60) * (60 / (4 + rand() * 2)));

  const calories = r0((avgHR - 48) * profile.weightKg * 0.009 * duration);

  const titles: Record<SportType, string[]> = {
    Swim: ['Easy Technique', 'Threshold Sets', 'Aerobic Base', 'Sprint Intervals', 'Open Water'],
    Bike: ['Zone 2 Endurance', 'Tempo Ride', 'Sweet Spot', 'Long Ride', 'Recovery Spin', 'FTP Test'],
    Run: ['Easy Aerobic', 'Tempo Run', 'Intervals', 'Long Run', 'Recovery Jog', 'Hill Repeats'],
    Strength: ['Functional Strength', 'Core', 'Posterior Chain', 'Maintenance'],
    Hybrid: ['Brick: Bike→Run', 'Swim→Bike', 'Duathlon Sim', 'Triathlon Sim'],
    Recovery: ['Easy Spin', 'Mobility', 'Pool Recovery', 'Yoga Flow'],
    Rest: ['Rest Day'],
  };
  const title = titles[sport][Math.floor(rand() * titles[sport].length)];

  return {
    id: `w-${date}-${idx}`, date, sportType: sport, title, durationMinutes: duration,
    workoutStrain: wStrain, averageHeartRate: avgHR, maxHeartRate: mxHR, zones, distanceKm, calories,
  };
}

export function generateMockTrainingData(
  days: number = 60,
  profile: AthleteProfile = DEFAULT_PROFILE,
  seed: number = 42,
): DailyTrainingData[] {
  const rand = seededRandom(seed);
  const data: DailyTrainingData[] = [];
  const CYCLE: string[] = ['build', 'build', 'peak', 'recovery', 'base', 'build', 'peak', 'recovery', 'taper'];

  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(new Date(), -i);
    const dateStr = fmt(date);
    const dow = date.getDay();
    const wi = Math.floor((days - 1 - i) / 7);
    const wt = CYCLE[wi % CYCLE.length];
    const [minS, maxS] = wt === 'build' ? [5, 7] : wt === 'peak' ? [6, 8] : wt === 'recovery' ? [2, 4] : wt === 'taper' ? [3, 5] : [4, 6];
    const isRest = (wt === 'recovery' && (dow === 0 || dow === 6)) || (dow === 1 && wt !== 'peak');
    const isSunday = dow === 0;
    let numWorkouts = isRest ? 0 : isSunday ? r0(1 + rand() * 2) : r0(minS / 5 + rand() * (maxS / 5));
    if (!isRest && !isSunday && numWorkouts < 1) numWorkouts = 1;
    if (numWorkouts > 2) numWorkouts = 2;

    const workouts: Workout[] = [];
    for (let w = 0; w < numWorkouts; w++) {
      const sport = isSunday ? (rand() > 0.5 ? 'Bike' : 'Run') : SPORTS[Math.floor(rand() * SPORTS.length)];
      const intensity = sport === 'Recovery' ? 0.2 : rand() * 0.8 + 0.2;
      const wk = generateWorkout(dateStr, sport, intensity, profile, rand, w);
      if (wk) workouts.push(wk);
    }

    const rawStrain = workouts.reduce((s, w) => s + w.workoutStrain, 0);
    const dailyStrain = r1(rawStrain > 0 ? clamp(21 * (1 - Math.exp(-rawStrain / 20)), 0, 21) : 0);
    const fatigue = dow === 0 ? 0.9 : dow / 7;

    let rec = 72 + rand() * 18 - fatigue * 8 - (dailyStrain / 21) * 12;
    if (wt === 'recovery') rec += 12;
    if (isRest) rec += 8;
    if (dailyStrain === 0) rec += 5;
    if (rand() > 0.85) rec -= 10 + rand() * 8;

    let hrv = 62 - fatigue * 6 - (dailyStrain / 21) * 8;
    if (wt === 'recovery') hrv += 6;
    if (isRest) hrv += 4;

    let rhr = 48 + fatigue * 2.5 + (dailyStrain / 21) * 4;
    if (isRest) rhr -= 2;

    let sleepPerf = 78 + rand() * 15;
    if (dailyStrain > 15) sleepPerf -= 8 + rand() * 10;
    if (rand() > 0.9) sleepPerf -= 15 + rand() * 12;

    let sleepEff = 84 + rand() * 10;
    let sleepHours = 7.2 + rand() * 1.2;
    if (dailyStrain > 15) sleepHours -= 0.4 + rand() * 0.6;
    if (rand() > 0.9) sleepHours -= 1.2 + rand() * 0.8;

    data.push({
      date: dateStr, recoveryScore: r0(clamp(rec, 20, 98)),
      hrvRmssd: r0(clamp(hrv, 35, 90)), restingHeartRate: r0(clamp(rhr, 40, 58)),
      sleepPerformance: r0(clamp(sleepPerf, 45, 98)), sleepEfficiency: r0(clamp(sleepEff, 72, 97)),
      sleepDurationHours: r1(clamp(sleepHours, 5.0, 9.0)), dailyStrain, workouts,
    });
  }
  return data;
}

const KEY = 'pr:data2';

export function loadData(): DailyTrainingData[] | null {
  if (typeof window === 'undefined') return null;
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function saveData(data: DailyTrainingData[]): void {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full */ }
}

export function clearData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY);
}

export function getToday(): string { return fmt(new Date()); }

export function formatDayLabel(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatDisplayDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

export function toTrendPoints(data: DailyTrainingData[]): TrendPoint[] {
  return data.map(d => ({
    date: d.date, shortLabel: formatDayLabel(d.date),
    recoveryScore: d.recoveryScore, hrvRmssd: d.hrvRmssd, restingHeartRate: d.restingHeartRate,
    sleepPerformance: d.sleepPerformance, sleepDurationHours: d.sleepDurationHours,
    dailyStrain: d.dailyStrain, workoutCount: d.workouts.length,
    totalDurationMinutes: d.workouts.reduce((s, w) => s + w.durationMinutes, 0),
  }));
}
