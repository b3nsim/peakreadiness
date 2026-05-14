// ============================================================================
// WHOOP Integration — Public API
// ============================================================================
//
// Import everything WHOOP-related from this barrel file:
//
//   import { initiateAuth, syncAllData, mapWhoopToPeakReadiness, isWhoopConfigured } from '@/lib/whoop';
//
// ACTIVATION CHECKLIST (when ready to go live):
//   1. Create app at https://developer.whoop.com
//   2. Copy Client ID into .env as VITE_WHOOP_CLIENT_ID
//   3. Set VITE_WHOOP_REDIRECT_URI (must match WHOOP app settings exactly)
//   4. Remove the disabled state from the "Connect WHOOP" button in Settings
//   5. Add handleCallback() call on app mount in App.tsx
//   6. Replace mock data loader with syncAllData() + mergeWithLocalData()
//
// SECURITY REMINDERS:
//   - VITE_WHOOP_CLIENT_SECRET is NOT needed (PKCE flow)
//   - Never add NEXT_PUBLIC_ prefix to any WHOOP variable
//   - The access token lives in memory only; refresh token in localStorage
//
// TESTING WITHOUT WHOOP:
//   Keep VITE_WHOOP_CLIENT_ID empty → app falls back to mock data mode.
//   This is the default state for MVP.
// ============================================================================

// Auth
export {
  initiateAuth,
  handleCallback,
  refreshAccessToken,
  refreshIfNeeded,
  logout,
  restoreSession,
  isAuthenticated,
  isWhoopConfigured,
  getAuthSnapshot,
  getAccessToken,
} from './auth';

// API Client
export {
  getUserProfile,
  getRecovery,
  getCycles,
  getWorkouts,
  getSleep,
  syncAllData,
} from './client';

// Mapper
export {
  mapWhoopToPeakReadiness,
  mergeWithLocalData,
} from './mapper';

// Types
export type {
  WhoopTokenResponse,
  WhoopTokenState,
  WhoopUser,
  WhoopRecovery,
  WhoopCycle,
  WhoopWorkout,
  WhoopSleep,
  WhoopPaginated,
} from './types';

// Error classes
export { WhoopAuthError, WhoopAPIError } from './client';
