import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Google OAuth 2.0 (authorization code flow) for "Sign in with Google".
 * Uses the global fetch + the existing jsonwebtoken dep (for the CSRF state token) —
 * no extra OAuth library. Disabled (and the login button hidden) until
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are set.
 */

const CONSENT_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

export function googleEnabled(): boolean {
  return env.GOOGLE_CLIENT_ID.length > 0 && env.GOOGLE_CLIENT_SECRET.length > 0;
}

export function googleRedirectUri(): string {
  return `${env.PUBLIC_URL.replace(/\/$/, '')}/api/auth/google/callback`;
}

/** Consent URL + a short-lived signed state token (CSRF protection). */
export function googleAuthUrl(): string {
  const state = jwt.sign({ type: 'google-oauth' }, env.JWT_ACCESS_SECRET, { expiresIn: '5m' });
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return `${CONSENT_URL}?${params.toString()}`;
}

export function verifyGoogleState(state: string): boolean {
  try {
    const payload = jwt.verify(state, env.JWT_ACCESS_SECRET) as { type?: string };
    return payload.type === 'google-oauth';
  } catch {
    return false;
  }
}

export interface GoogleProfile {
  email: string;
  name: string | null;
  picture: string | null;
}

/** Exchange the authorization code and return the verified Google profile. */
export async function googleProfileFromCode(code: string): Promise<GoogleProfile> {
  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: googleRedirectUri(),
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) throw new Error(`Google token exchange failed (${tokenRes.status})`);
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) throw new Error('Google: missing access_token');

  const infoRes = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoRes.ok) throw new Error(`Google userinfo failed (${infoRes.status})`);
  const info = (await infoRes.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!info.email || info.email_verified !== true) throw new Error('Google: unverified email');

  return { email: info.email, name: info.name ?? null, picture: info.picture ?? null };
}
