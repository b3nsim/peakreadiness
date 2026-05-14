// ============================================================================
// WHOOP API Client
// ============================================================================
//
// Thin fetch wrapper around WHOOP REST API endpoints.
// Automatically injects Authorization: Bearer <token> headers.
// Handles 401 responses by refreshing the token and retrying once.
//
// ENDPOINTS:
//   GET /v1/user/profile              → WhoopUser
//   GET /v1/recovery                  → Paginated<WhoopRecovery>
//   GET /v1/cycle                     → Paginated<WhoopCycle>
//   GET /v1/workout                   → Paginated<WhoopWorkout>
//   GET /v1/sleep                     → Paginated<WhoopSleep>
//
// PAGINATION:
//   All list endpoints return {records, next_token, total_count}.
//   Pass next_token as ?nextToken=xxx to fetch the next page.
//   client.fetchAllPages() handles this automatically.
//
// RATE LIMITS (documented):
//   - 100 requests per 60 seconds per user
//   - 429 response triggers automatic exponential backoff retry
// ============================================================================

import type {
  WhoopUser, WhoopRecovery, WhoopCycle, WhoopWorkout, WhoopSleep,
  WhoopPaginated,
} from './types';
import { getAccessToken, refreshAccessToken, isAuthenticated } from './auth';

const API_BASE = 'https://api.prod.whoop.com/developer';

// ---- RATE LIMIT TRACKER ----
let _consecutive429s = 0;

// ============================================================================
// LOW-LEVEL REQUEST
// ============================================================================

/**
 * Core fetch wrapper.
 * Injects auth header, handles 401 refresh, 429 backoff.
 * Retries failed requests once after token refresh.
 */
async function whoopFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isAuthenticated()) {
    throw new WhoopAuthError('Not authenticated — call initiateAuth() first');
  }

  const token = getAccessToken();
  if (!token) {
    throw new WhoopAuthError('Access token not available — try refreshAccessToken()');
  }

  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...options.headers,
    },
  });

  // 401 → try refresh once
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      throw new WhoopAuthError('Session expired — please reconnect WHOOP');
    }
    // Retry with new token
    const newToken = getAccessToken();
    const retryResponse = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${newToken}`,
        Accept: 'application/json',
        ...options.headers,
      },
    });

    if (retryResponse.status === 401) {
      throw new WhoopAuthError('Session expired after refresh — please reconnect WHOOP');
    }
    return handleResponse<T>(retryResponse, url);
  }

  // 429 → exponential backoff
  if (response.status === 429) {
    _consecutive429s++;
    const delay = Math.min(1000 * Math.pow(2, _consecutive429s), 30000);
    console.warn(`WHOOP rate limited. Waiting ${delay}ms before retry...`);
    await sleep(delay);

    const retryResponse = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${getAccessToken()}`,
        Accept: 'application/json',
        ...options.headers,
      },
    });

    if (retryResponse.ok) _consecutive429s = 0;
    return handleResponse<T>(retryResponse, url);
  }

  _consecutive429s = 0;
  return handleResponse<T>(response, url);
}

async function handleResponse<T>(response: Response, url: string): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new WhoopAPIError(
      `WHOOP API error (${response.status}): ${text}`,
      response.status,
      url,
    );
  }

  // 204 No Content
  if (response.status === 204) return {} as T;

  return response.json() as Promise<T>;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

export class WhoopAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WhoopAuthError';
  }
}

export class WhoopAPIError extends Error {
  status: number;
  endpoint: string;

  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = 'WhoopAPIError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

// ============================================================================
// USER PROFILE
// ============================================================================

/** GET /v1/user/profile — basic profile info */
export async function getUserProfile(): Promise<WhoopUser> {
  return whoopFetch<WhoopUser>('/v1/user/profile');
}

// ============================================================================
// RECOVERY
// ============================================================================

/**
 * GET /v1/recovery — paginated recovery scores.
 *
 * @param start — ISO date for earliest record
 * @param end   — ISO date for latest record (default: now)
 * @param limit — records per page (max 50)
 * @param nextToken — pagination cursor from previous response
 */
export async function getRecovery(
  start?: string,
  end?: string,
  limit = 25,
  nextToken?: string,
): Promise<WhoopPaginated<WhoopRecovery>> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  params.set('limit', String(limit));
  if (nextToken) params.set('nextToken', nextToken);

  const qs = params.toString();
  return whoopFetch<WhoopPaginated<WhoopRecovery>>(`/v1/recovery${qs ? '?' + qs : ''}`);
}

// ============================================================================
// CYCLES
// ============================================================================

/**
 * GET /v1/cycle — daily strain and summary data.
 *
 * @param start — ISO date for earliest record
 * @param end   — ISO date for latest record
 * @param limit — records per page (max 50)
 * @param nextToken — pagination cursor
 */
export async function getCycles(
  start?: string,
  end?: string,
  limit = 25,
  nextToken?: string,
): Promise<WhoopPaginated<WhoopCycle>> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  params.set('limit', String(limit));
  if (nextToken) params.set('nextToken', nextToken);

  const qs = params.toString();
  return whoopFetch<WhoopPaginated<WhoopCycle>>(`/v1/cycle${qs ? '?' + qs : ''}`);
}

// ============================================================================
// WORKOUTS
// ============================================================================

/**
 * GET /v1/workout — individual workout sessions.
 *
 * @param start — ISO date for earliest record
 * @param end   — ISO date for latest record
 * @param limit — records per page (max 50)
 * @param nextToken — pagination cursor
 */
export async function getWorkouts(
  start?: string,
  end?: string,
  limit = 25,
  nextToken?: string,
): Promise<WhoopPaginated<WhoopWorkout>> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  params.set('limit', String(limit));
  if (nextToken) params.set('nextToken', nextToken);

  const qs = params.toString();
  return whoopFetch<WhoopPaginated<WhoopWorkout>>(`/v1/workout${qs ? '?' + qs : ''}`);
}

// ============================================================================
// SLEEP
// ============================================================================

/**
 * GET /v1/sleep — sleep events.
 *
 * @param start — ISO date for earliest record
 * @param end   — ISO date for latest record
 * @param limit — records per page (max 50)
 * @param nextToken — pagination cursor
 */
export async function getSleep(
  start?: string,
  end?: string,
  limit = 25,
  nextToken?: string,
): Promise<WhoopPaginated<WhoopSleep>> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  params.set('limit', String(limit));
  if (nextToken) params.set('nextToken', nextToken);

  const qs = params.toString();
  return whoopFetch<WhoopPaginated<WhoopSleep>>(`/v1/sleep${qs ? '?' + qs : ''}`);
}

// ============================================================================
// FULL SYNC (auto-pagination)
// ============================================================================

export interface SyncOptions {
  /** Days back to sync (default: 60) */
  days?: number;
  /** Records per page (max 50) */
  limit?: number;
  /** Called after each page with progress info */
  onProgress?: (entity: string, page: number, total: number | null) => void;
}

/**
 * Fetch ALL pages for a given entity type.
 * Handles pagination automatically and returns a flat array.
 */
async function fetchAllPages<T>(
  fetchPage: (token?: string) => Promise<WhoopPaginated<T>>,
  entityName: string,
  onProgress?: SyncOptions['onProgress'],
): Promise<T[]> {
  const results: T[] = [];
  let nextToken: string | null = null;
  let page = 0;

  do {
    const response = await fetchPage(nextToken || undefined);
    results.push(...response.records);
    nextToken = response.next_token;
    page++;
    onProgress?.(entityName, page, response.total_count ?? null);
  } while (nextToken);

  return results;
}

/**
 * Sync all WHOOP data for the past N days.
 * This is the main entry point for the "Sync" button.
 *
 * Returns raw WHOOP entities. Pass to mapWhoopToPeakReadiness() for conversion.
 */
export async function syncAllData(options: SyncOptions = {}): Promise<{
  recoveries: WhoopRecovery[];
  cycles: WhoopCycle[];
  workouts: WhoopWorkout[];
  sleep: WhoopSleep[];
}> {
  const days = options.days ?? 60;
  const limit = options.limit ?? 50;
  const end = new Date().toISOString();
  const start = new Date(Date.now() - days * 86400000).toISOString();

  // Refresh token proactively before a big sync
  await refreshAccessToken();

  // Fetch all pages in parallel (they are independent)
  const [recoveries, cycles, workouts, sleep] = await Promise.all([
    fetchAllPages(
      token => getRecovery(start, end, limit, token),
      'recovery',
      options.onProgress,
    ),
    fetchAllPages(
      token => getCycles(start, end, limit, token),
      'cycles',
      options.onProgress,
    ),
    fetchAllPages(
      token => getWorkouts(start, end, limit, token),
      'workouts',
      options.onProgress,
    ),
    fetchAllPages(
      token => getSleep(start, end, limit, token),
      'sleep',
      options.onProgress,
    ),
  ]);

  return { recoveries, cycles, workouts, sleep };
}
