// ============================================================================
// WHOOP API Response Types
// https://developer.whoop.com/api
//
// These types mirror WHOOP's REST API response structure.
// They map to the /v1/cycle, /v1/recovery, /v1/workout, /v1/sleep endpoints.
// ============================================================================

// ---------------------------------------------------------------------------
// AUTH & TOKENS
// ---------------------------------------------------------------------------

/** WHOOP OAuth 2.0 token response */
export interface WhoopTokenResponse {
  /** Bearer access token — expires in ~3600s */
  access_token: string;
  /** Refresh token — long-lived, used to get new access tokens */
  refresh_token: string;
  /** Always "Bearer" */
  token_type: string;
  /** Seconds until access_token expires (default 3600) */
  expires_in: number;
  /** Space-separated scopes granted */
  scope?: string;
}

/** Stored token state including expiry tracking */
export interface WhoopTokenState {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // timestamp ms
  scope: string;
}

// ---------------------------------------------------------------------------
// USER PROFILE
// ---------------------------------------------------------------------------

/** WHOOP /v1/user profile */
export interface WhoopUser {
  user_id: number;
  email: string;
  first_name: string;
  last_name: string;
}

// ---------------------------------------------------------------------------
// RECOVERY
// ---------------------------------------------------------------------------

/** WHOOP /v1/recovery/{id} or /v1/recovery */
export interface WhoopRecovery {
  cycle_id: number;
  sleep_id: number;
  user_id: number;
  created_at: string; // ISO 8601
  updated_at: string;
  score_state: string; // "SCORED" | "PENDING" | "UNSCORABLE"
  /** Recovery score 0-100 (null if pending) */
  score: number | null;
  /** Recovery score components */
  recovery_score?: {
    user_calibrating: boolean;
    recovery_score: number;
    resting_heart_rate: number;
    hrv_rmssd: number;
    spo2: number | null;
    skin_temp_celsius: number | null;
  };
}

// ---------------------------------------------------------------------------
// CYCLE (DAILY SUMMARY)
// ---------------------------------------------------------------------------

/** WHOOP /v1/cycle — daily aggregate */
export interface WhoopCycle {
  cycle_id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
  start: string; // day start ISO
  end: string | null; // null if day is still open
  timezone_offset: string;
  score_state: string;
  /** Daily strain 0.0 - 21.0 */
  strain: number | null;
  kilojoule: number | null;
  average_heart_rate: number | null;
  max_heart_rate: number | null;
}

// ---------------------------------------------------------------------------
// WORKOUT
// ---------------------------------------------------------------------------

/** WHOOP /v1/workout — individual workout session */
export interface WhoopWorkout {
  workout_id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
  start: string;
  end: string;
  timezone_offset: string;
  sport_id: number;
  score_state: string;
  /** Workout strain 0.0 - 21.0 */
  strain: number | null;
  average_heart_rate: number | null;
  max_heart_rate: number | null;
  kilojoule: number | null;
  /** Zone breakdown in minutes */
  zone_durations: {
    zone_zero_milli: number; // ms in zone 0
    zone_one_milli: number;
    zone_two_milli: number;
    zone_three_milli: number;
    zone_four_milli: number;
    zone_five_milli: number;
  };
  /** GPS/distance data if available */
  distance?: number | null;
  /** Raw GPS readings if available */
  gps_records?: WhoopGpsRecord[];
}

export interface WhoopGpsRecord {
  time_offset: string;
  latitude: number;
  longitude: number;
  altitude: number;
}

/** WHOOP sport ID → human-readable name mapping */
export const WHOOP_SPORT_NAMES: Record<number, string> = {
  0: 'Activity', 1: 'Running', 2: 'Cycling', 3: 'Swimming',
  16: 'Functional Strength', 28: 'Open Water', 52: 'Yoga',
  53: 'Pilates', 71: 'Walking', 76: 'Hiking',
  // Add more as needed — full list at https://developer.whoop.com/api#tag/Sports
};

// ---------------------------------------------------------------------------
// SLEEP
// ---------------------------------------------------------------------------

/** WHOOP /v1/sleep — sleep event */
export interface WhoopSleep {
  sleep_id: number;
  user_id: number;
  created_at: string;
  updated_at: string;
  start: string;
  end: string;
  timezone_offset: string;
  nap: boolean;
  score_state: string;
  score: number | null; // 0-100 sleep performance
  /** Detailed sleep stages in ms */
  stage_summary?: {
    total_in_bed_time_milli: number;
    total_awake_time_milli: number;
    total_light_sleep_time_milli: number;
    total_slow_wave_sleep_time_milli: number;
    total_rem_sleep_time_milli: number;
    sleep_cycle_count: number;
    disturbance_count: number;
    // derived fields
    sleep_performance_percentage?: number;
    sleep_consistency_percentage?: number;
    sleep_efficiency_percentage?: number;
  };
  /** Respiratory rate during sleep */
  respiratory_rate?: number | null;
  /** Skin temperature during sleep (celsius) */
  skin_temp_celsius?: number | null;
  /** Blood oxygen saturation during sleep */
  spo2?: number | null;
}

// ---------------------------------------------------------------------------
// PAGINATION
// ---------------------------------------------------------------------------

/** WHOOP paginates list endpoints with a "next_token" cursor */
export interface WhoopPaginated<T> {
  records: T[];
  next_token: string | null;
  /** total count (not always present) */
  total_count?: number;
}
