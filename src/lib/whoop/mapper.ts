// ============================================================================
// WHOOP → PeakReadiness Data Mapper
// ============================================================================
//
// Transforms WHOOP API responses into the PeakReadiness internal format
// (DailyTrainingData + Workout[]). This is the bridge layer.
//
// MAPPING OVERVIEW:
//   WhoopCycle        → dailyStrain, date
//   WhoopRecovery     → recoveryScore, hrvRmssd, restingHeartRate
//   WhoopSleep        → sleepPerformance, sleepEfficiency, sleepDurationHours
//   WhoopWorkout      → workouts[] (with zone mapping + sport type guessing)
//
// MERGE STRATEGY:
//   WHOOP returns separate entities. We merge them by cycle_id / date.
//   Cycles are the "daily container." Recovery, sleep, and workouts
//   attach to their matching cycle by date alignment.
//
// SPORT TYPE GUESSING:
//   WHOOP sport_id → PeakReadiness SportType (imperfect, uses heuristics).
//   When uncertain, falls back to 'Hybrid'.
// ============================================================================

import type { DailyTrainingData, Workout, SportType, HeartRateZones } from '@/types';
import type { WhoopRecovery, WhoopCycle, WhoopWorkout, WhoopSleep } from './types';
import { WHOOP_SPORT_NAMES } from './types';

// ---- WHOOP SPORT ID → PeakReadiness SportType ----
// This mapping is approximate. WHOOP has 100+ sport IDs.
// Add more mappings as needed for your athlete population.
const SPORT_ID_TO_TYPE: Record<number, SportType> = {
  0: 'Hybrid',         // Activity (generic)
  1: 'Run',            // Running
  2: 'Bike',           // Cycling
  3: 'Swim',           // Swimming
  4: 'Bike',           // Road cycling
  5: 'Bike',           // Mountain biking
  6: 'Bike',           // Spinning
  16: 'Strength',      // Functional Strength
  28: 'Swim',          // Open Water
  52: 'Recovery',      // Yoga
  53: 'Recovery',      // Pilates
  71: 'Run',           // Walking
  76: 'Run',           // Hiking
  // Triathlon is not a WHOOP sport — it's typically logged as Swim + Bike + Run
};

/** Convert WHOOP zone durations (ms) to PeakReadiness zone minutes */
function mapZones(whoopZones: WhoopWorkout['zone_durations']): HeartRateZones {
  const msToMin = (ms: number) => Math.round(ms / 60000);
  return {
    zone1Minutes: msToMin(whoopZones.zone_one_milli),
    zone2Minutes: msToMin(whoopZones.zone_two_milli),
    zone3Minutes: msToMin(whoopZones.zone_three_milli),
    zone4Minutes: msToMin(whoopZones.zone_four_milli),
    zone5Minutes: msToMin(whoopZones.zone_five_milli),
  };
}

/** Guess PeakReadiness SportType from WHOOP sport_id */
function mapSportType(sportId: number): SportType {
  return SPORT_ID_TO_TYPE[sportId] || 'Hybrid';
}

/** Get a human-readable title from WHOOP workout data */
function mapWorkoutTitle(whoop: WhoopWorkout): string {
  const sportName = WHOOP_SPORT_NAMES[whoop.sport_id] || 'Workout';
  const durationMin = Math.round(
    (new Date(whoop.end).getTime() - new Date(whoop.start).getTime()) / 60000,
  );
  // Simple title: "Morning Run 45min" style
  const hour = new Date(whoop.start).getHours();
  const timeLabel = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  return `${timeLabel} ${sportName} ${durationMin}min`;
}

// ============================================================================
// INDIVIDUAL ENTITY MAPPERS
// ============================================================================

/** Map a WHOOP cycle to the core daily fields */
function mapCycleToDaily(cycle: WhoopCycle): Partial<DailyTrainingData> {
  const date = cycle.start.split('T')[0]; // "2025-01-15T05:00:00" → "2025-01-15"
  return {
    date,
    dailyStrain: cycle.strain ?? 0,
  };
}

/** Map a WHOOP recovery record */
function mapRecoveryToDaily(recovery: WhoopRecovery): Partial<DailyTrainingData> {
  const score = recovery.score ?? recovery.recovery_score?.recovery_score ?? 0;
  const hrv = recovery.recovery_score?.hrv_rmssd ?? 0;
  const rhr = recovery.recovery_score?.resting_heart_rate ?? 0;
  return {
    recoveryScore: Math.round(score),
    hrvRmssd: Math.round(hrv),
    restingHeartRate: Math.round(rhr),
  };
}

/** Map a WHOOP sleep record */
function mapSleepToDaily(sleep: WhoopSleep): Partial<DailyTrainingData> {
  const stage = sleep.stage_summary;
  if (!stage) return {};

  const totalMs = stage.total_in_bed_time_milli;
  const awakeMs = stage.total_awake_time_milli;
  const sleepMs = totalMs - awakeMs;
  const hours = sleepMs / 3600000;

  // Efficiency = time asleep / time in bed
  const efficiency = totalMs > 0
    ? Math.round((sleepMs / totalMs) * 100)
    : 0;

  // WHOOP sleep score is the performance metric
  const performance = sleep.score ?? stage.sleep_performance_percentage ?? 0;

  return {
    sleepPerformance: Math.round(performance),
    sleepEfficiency: efficiency,
    sleepDurationHours: Math.round(hours * 10) / 10,
  };
}

/** Map a single WHOOP workout to a PeakReadiness Workout */
function mapWhoopWorkout(ww: WhoopWorkout): Workout {
  const startDate = new Date(ww.start);
  const endDate = new Date(ww.end);
  const durationMin = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
  const dateStr = ww.start.split('T')[0];

  return {
    id: String(ww.workout_id),
    date: dateStr,
    sportType: mapSportType(ww.sport_id),
    title: mapWorkoutTitle(ww),
    durationMinutes: durationMin,
    workoutStrain: ww.strain ?? 0,
    averageHeartRate: ww.average_heart_rate ? Math.round(ww.average_heart_rate) : 0,
    maxHeartRate: ww.max_heart_rate ? Math.round(ww.max_heart_rate) : 0,
    zones: mapZones(ww.zone_durations),
    distanceKm: ww.distance ? Math.round(ww.distance * 100) / 100 : undefined,
    calories: ww.kilojoule ? Math.round(ww.kilojoule * 0.239) : undefined, // kJ → kcal
  };
}

// ============================================================================
// MERGE & DAILY BUILDER
// ============================================================================

/**
 * Merge all WHOOP entities into PeakReadiness DailyTrainingData[] format.
 *
 * ALGORITHM:
 *   1. Create a map of date → partial DailyTrainingData from cycles
 *   2. Merge recovery data into matching dates
 *   3. Merge sleep data into matching dates
 *   4. Group workouts by date and attach
 *   5. Fill gaps with defaults, sort chronologically
 *
 * @returns {DailyTrainingData[]} — ready for scoring engine
 */
export function mapWhoopToPeakReadiness(
  cycles: WhoopCycle[],
  recoveries: WhoopRecovery[],
  sleepEvents: WhoopSleep[],
  workouts: WhoopWorkout[],
): DailyTrainingData[] {
  const dailyMap = new Map<string, Partial<DailyTrainingData>>();

  // Step 1: Cycles create the daily skeleton
  for (const cycle of cycles) {
    const date = cycle.start.split('T')[0];
    const existing = dailyMap.get(date) || {};
    dailyMap.set(date, {
      ...existing,
      ...mapCycleToDaily(cycle),
      // Ensure workouts array exists
      workouts: (existing as DailyTrainingData).workouts || [],
    });
  }

  // Step 2: Merge recovery data (match by cycle start date)
  // Recovery doesn't have a direct date field — we infer from the cycle reference
  // For simplicity, we map by cycle_id → date from the cycles array
  const cycleIdToDate = new Map<number, string>();
  for (const cycle of cycles) {
    cycleIdToDate.set(cycle.cycle_id, cycle.start.split('T')[0]);
  }
  for (const recovery of recoveries) {
    const date = cycleIdToDate.get(recovery.cycle_id);
    if (date) {
      const existing = dailyMap.get(date) || {};
      dailyMap.set(date, {
        ...existing,
        ...mapRecoveryToDaily(recovery),
        workouts: (existing as DailyTrainingData).workouts || [],
      });
    }
  }

  // Step 3: Merge sleep data (match by sleep start date)
  for (const sleep of sleepEvents) {
    if (sleep.nap) continue; // Skip naps for now
    const date = sleep.start.split('T')[0];
    const existing = dailyMap.get(date) || {};
    dailyMap.set(date, {
      ...existing,
      ...mapSleepToDaily(sleep),
      workouts: (existing as DailyTrainingData).workouts || [],
    });
  }

  // Step 4: Attach workouts by date
  const mappedWorkouts = workouts.map(mapWhoopWorkout);
  for (const workout of mappedWorkouts) {
    const existing = dailyMap.get(workout.date) || {};
    const existingWorkouts = (existing as DailyTrainingData).workouts || [];
    dailyMap.set(workout.date, {
      ...existing,
      workouts: [...existingWorkouts, workout],
    });
  }

  // Step 5: Convert map to sorted array + fill defaults
  const sortedDates = Array.from(dailyMap.keys()).sort();
  const result: DailyTrainingData[] = sortedDates.map(date => {
    const partial = dailyMap.get(date)!;
    return fillDefaults(date, partial);
  });

  return result;
}

/** Fill in any missing fields with sensible defaults */
function fillDefaults(date: string, partial: Partial<DailyTrainingData>): DailyTrainingData {
  return {
    date,
    recoveryScore: partial.recoveryScore ?? 50,
    hrvRmssd: partial.hrvRmssd ?? 55,
    restingHeartRate: partial.restingHeartRate ?? 50,
    sleepPerformance: partial.sleepPerformance ?? 70,
    sleepEfficiency: partial.sleepEfficiency ?? 85,
    sleepDurationHours: partial.sleepDurationHours ?? 7.5,
    dailyStrain: partial.dailyStrain ?? 0,
    workouts: partial.workouts ?? [],
  };
}

// ============================================================================
// INCREMENTAL SYNC HELPER
// ============================================================================

/**
 * Merge a fresh WHOOP sync with existing local data.
 * Newer data from WHOOP wins. This preserves any local notes or edits.
 */
export function mergeWithLocalData(
  whoopData: DailyTrainingData[],
  localData: DailyTrainingData[],
): DailyTrainingData[] {
  const whoopMap = new Map(whoopData.map(d => [d.date, d]));
  const localMap = new Map(localData.map(d => [d.date, d]));

  // All unique dates, sorted
  const allDates = Array.from(new Set([...whoopMap.keys(), ...localMap.keys()])).sort();

  return allDates.map(date => {
    const whoop = whoopMap.get(date);
    const local = localMap.get(date);

    if (!whoop) return local!; // No WHOOP data — keep local
    if (!local) return whoop;  // No local data — use WHOOP

    // Both exist — WHOOP wins for metrics, merge workouts (dedup by id)
    const workoutIds = new Set(local.workouts.map(w => w.id));
    const mergedWorkouts = [
      ...local.workouts,
      ...whoop.workouts.filter(w => !workoutIds.has(w.id)),
    ];

    return {
      ...whoop,
      workouts: mergedWorkouts,
      // Preserve local notes if any (future feature)
    };
  });
}
