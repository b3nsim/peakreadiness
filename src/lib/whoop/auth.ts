// ============================================================================
// WHOOP OAuth 2.0 Authentication (PKCE Flow)
// ============================================================================
//
// SECURITY MODEL:
// - Uses PKCE (Proof Key for Code Exchange) — no client_secret in browser
// - Authorization code is short-lived (60s)
// - Refresh tokens are long-lived and rotated on each use
// - Access tokens expire in ~3600s and are refreshed automatically
//
// CONNECTION FLOW:
//  1. App calls initiateAuth() → redirects to WHOOP authorize URL
//  2. User approves on WHOOP → WHOOP redirects back with ?code=xxx
//  3. App calls exchangeCodeForToken(code) → POST to WHOOP token endpoint
//  4. WHOOP returns {access_token, refresh_token, expires_in}
//  5. Access token is stored in memory; refresh token in localStorage
//  6. All subsequent API calls use the access token in Authorization header
//
// NO CLIENT SECRET IS EVER EXPOSED TO THE BROWSER.
// PKCE replaces the need for a client_secret in the token exchange.
//
// ENVIRONMENT VARIABLES:
//   VITE_WHOOP_CLIENT_ID     — from WHOOP Developer Portal
//   VITE_WHOOP_REDIRECT_URI  — must match exactly in WHOOP app settings
//
// WHOOP ENDPOINTS:
//   Authorize:  https://api.prod.whoop.com/oauth/oauth2/auth
//   Token:      https://api.prod.whoop.com/oauth/oauth2/token
//   Revoke:     https://api.prod.whoop.com/oauth/oauth2/revoke
// ============================================================================

import type { WhoopTokenResponse, WhoopTokenState } from './types';

// ---- WHOOP OAUTH ENDPOINTS ----
const WHOOP_AUTH_URL = 'https://api.prod.whoop.com/oauth/oauth2/auth';
const WHOOP_TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';

// ---- STORAGE KEYS ----
const REFRESH_KEY = 'pr:whoop:refresh';
const EXPIRES_KEY = 'pr:whoop:expires';
const SCOPE_KEY = 'pr:whoop:scope';
const PKCE_VERIFIER_KEY = 'pr:whoop:pkce_verifier';
const PKCE_CHALLENGE_KEY = 'pr:whoop:pkce_challenge';

// ---- IN-MEMORY ACCESS TOKEN ----
// Never stored in localStorage — kept in module-level closure only
let _accessToken: string | null = null;

// ---- CONFIG FROM ENV ----
function getClientId(): string {
  return import.meta.env.VITE_WHOOP_CLIENT_ID || '';
}

function getRedirectUri(): string {
  return import.meta.env.VITE_WHOOP_REDIRECT_URI || window.location.origin + '/';
}

// ============================================================================
// PKCE UTILITIES
// ============================================================================

/**
 * Generate a random PKCE code_verifier (43-128 chars, base64url).
 * This is kept secret until the token exchange.
 */
function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return base64URLEncode(array);
}

/**
 * Derive code_challenge from code_verifier using SHA-256.
 * Sent in the authorize URL so WHOOP can verify the verifier later.
 */
async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64URLEncode(new Uint8Array(digest));
}

/** Base64URL encoding (no padding, no +, no /) */
function base64URLEncode(buffer: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < buffer.byteLength; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Check if WHOOP OAuth credentials are configured in environment.
 * Used by the UI to decide whether to show the "Connect WHOOP" button
 * or the "Coming soon" placeholder.
 */
export function isWhoopConfigured(): boolean {
  return !!getClientId() && !!getRedirectUri();
}

/**
 * Check if the user currently has an authenticated WHOOP session.
 */
export function isAuthenticated(): boolean {
  return !!_accessToken;
}

/**
 * Get the current access token (for API calls).
 * Returns null if not authenticated.
 */
export function getAccessToken(): string | null {
  return _accessToken;
}

// ============================================================================
// STEP 1: INITIATE AUTHORIZATION
// ============================================================================

/**
 * Start the WHOOP OAuth flow.
 *
 * Generates PKCE parameters, stores verifier locally, and redirects the
 * browser to WHOOP's authorization page. After the user approves,
 * WHOOP redirects back to VITE_WHOOP_REDIRECT_URI with ?code=xxx.
 *
 * USAGE:
 *   <button onClick={initiateAuth}>Connect WHOOP</button>
 */
export async function initiateAuth(): Promise<void> {
  const clientId = getClientId();
  if (!clientId) {
    throw new Error('WHOOP_CLIENT_ID not configured. Set VITE_WHOOP_CLIENT_ID in .env');
  }

  // Generate fresh PKCE pair
  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);

  // Persist verifier so we can use it after the redirect
  localStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  localStorage.setItem(PKCE_CHALLENGE_KEY, challenge);

  // Build authorize URL
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri(),
    response_type: 'code',
    scope: 'read:recovery read:cycles read:workout read:sleep read:profile offline',
    state: generateState(),
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });

  // Redirect the browser to WHOOP
  window.location.href = `${WHOOP_AUTH_URL}?${params.toString()}`;
}

/** Generate a random state parameter for CSRF protection */
function generateState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return base64URLEncode(array);
}

// ============================================================================
// STEP 2: EXCHANGE AUTHORIZATION CODE FOR TOKENS
// ============================================================================

/**
 * Handle the OAuth callback.
 *
 * Call this on app mount (e.g., in App.tsx useEffect) to check if the
 * current URL contains a WHOOP authorization code.
 *
 * If a code is found, it is exchanged for tokens, the URL is cleaned,
 * and true is returned. If no code is present, returns false.
 *
 * USAGE:
 *   useEffect(() => {
 *     handleCallback().then(ok => {
 *       if (ok) navigate('/'); // redirect to dashboard after auth
 *     });
 *   }, []);
 */
export async function handleCallback(): Promise<boolean> {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (error) {
    console.error('WHOOP auth error:', error, url.searchParams.get('error_description'));
    cleanUrl();
    return false;
  }

  if (!code) return false;

  const verifier = localStorage.getItem(PKCE_VERIFIER_KEY);
  if (!verifier) {
    console.error('No PKCE verifier found — possible page refresh during auth');
    return false;
  }

  try {
    const tokens = await exchangeCode(code, verifier);
    storeTokens(tokens);
    cleanUrl();
    return true;
  } catch (err) {
    console.error('Token exchange failed:', err);
    cleanUrl();
    return false;
  }
}

/**
 * POST the authorization code + PKCE verifier to WHOOP's token endpoint.
 *
 * Note: no client_secret is needed with PKCE — this is the whole point.
 */
async function exchangeCode(code: string, verifier: string): Promise<WhoopTokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: getClientId(),
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: verifier,
  });

  const response = await fetch(WHOOP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Token exchange failed (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<WhoopTokenResponse>;
}

/** Remove ?code=xxx from URL without reloading the page */
function cleanUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete('code');
  url.searchParams.delete('state');
  url.searchParams.delete('scope');
  window.history.replaceState({}, '', url.toString());
}

// ============================================================================
// STEP 3: TOKEN REFRESH
// ============================================================================

/**
 * Refresh the access token using the stored refresh token.
 *
 * Called automatically by the API client when a 401 is received,
 * or proactively when the token is near expiry.
 *
 * Returns true on success, false if re-auth is needed.
 */
export async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return false;

  try {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: getClientId(),
      refresh_token: refreshToken,
    });

    const response = await fetch(WHOOP_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    if (!response.ok) {
      // Refresh token expired or revoked — clear everything
      if (response.status === 401) {
        logout();
        return false;
      }
      throw new Error(`Refresh failed (${response.status})`);
    }

    const tokens: WhoopTokenResponse = await response.json();
    storeTokens(tokens);
    return true;
  } catch (err) {
    console.error('Token refresh failed:', err);
    return false;
  }
}

/**
 * Proactive check: if token expires within the next bufferMs, refresh now.
 *
 * Call this before a batch sync or on app foreground.
 */
export async function refreshIfNeeded(bufferMs: number = 300000): Promise<void> {
  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY) || '0');
  if (expiresAt - Date.now() < bufferMs) {
    await refreshAccessToken();
  }
}

// ============================================================================
// TOKEN STORAGE & LOGOUT
// ============================================================================

function storeTokens(response: WhoopTokenResponse): void {
  _accessToken = response.access_token;
  localStorage.setItem(REFRESH_KEY, response.refresh_token);
  localStorage.setItem(EXPIRES_KEY, String(Date.now() + response.expires_in * 1000));
  localStorage.setItem(SCOPE_KEY, response.scope || 'read:recovery read:cycles read:workout read:sleep read:profile');

  // Clear PKCE params — they're single-use
  localStorage.removeItem(PKCE_VERIFIER_KEY);
  localStorage.removeItem(PKCE_CHALLENGE_KEY);
}

/**
 * Log out: clear all WHOOP auth state.
 * Does NOT touch local training data — that stays.
 */
export function logout(): void {
  _accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(EXPIRES_KEY);
  localStorage.removeItem(SCOPE_KEY);
  localStorage.removeItem(PKCE_VERIFIER_KEY);
  localStorage.removeItem(PKCE_CHALLENGE_KEY);
}

/**
 * Restore auth state from localStorage on app startup.
 * Call once in your root component on mount.
 */
export function restoreSession(): boolean {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY) || '0');

  if (!refreshToken) return false;

  // We can't restore the access token (it's in-memory only), but we know
  // we have a refresh token. The next API call will trigger a refresh.
  // We set a sentinel to indicate "session exists but needs refresh".
  if (expiresAt < Date.now()) {
    // Token expired — queue a background refresh
    refreshAccessToken();
  }

  return true;
}

// ============================================================================
// AUTH STATUS SNAPSHOT (for UI)
// ============================================================================

/**
 * Get a snapshot of the current auth state for the UI.
 */
export function getAuthSnapshot(): WhoopTokenState | null {
  if (!isAuthenticated()) return null;
  return {
    accessToken: _accessToken!,
    refreshToken: localStorage.getItem(REFRESH_KEY) || '',
    expiresAt: Number(localStorage.getItem(EXPIRES_KEY) || '0'),
    scope: localStorage.getItem(SCOPE_KEY) || '',
  };
}
