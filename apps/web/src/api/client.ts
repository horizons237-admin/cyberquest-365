import type { ApiError, Certificate, FriendsResponse, GradeLevel, Lab, LabSubmission, TodayResponse, LeaderboardEntry, MeStats, User } from '../types';
import type {
  AdminAuditResponse,
  AdminDashboard,
  AdminLabsResponse,
  AdminLabFull,
  AdminUser,
  AdminUserDetail,
  AdminUsersResponse,
  CreateLabInput,
  UpdateLabInput,
} from '../types/admin';

const API_URL = import.meta.env.VITE_API_URL || '';

let accessToken: string | null = localStorage.getItem('cq365_access') || null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('cq365_access', token);
  else localStorage.removeItem('cq365_access');
}

export function getAccessToken() {
  return accessToken;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        setAccessToken(null);
        return null;
      }
      const data = (await res.json()) as { accessToken: string };
      setAccessToken(data.accessToken);
      return data.accessToken;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retry && !path.includes('/auth/login') && !path.includes('/auth/register')) {
    const newToken = await refreshAccessToken();
    if (newToken) return request<T>(path, options, false);
  }

  if (!res.ok) {
    let err: ApiError = { code: 'UNKNOWN', messageKey: 'error.internal' };
    try {
      const body = await res.json();
      if (body?.error) err = body.error;
    } catch {
      /* ignore */
    }
    const e = new Error(err.messageKey) as Error & { apiError: ApiError; status: number };
    e.apiError = err;
    e.status = res.status;
    throw e;
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function register(email: string, pseudo: string, password: string) {
  const data = await request<{ accessToken: string; user: User }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, pseudo, password }),
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function login(email: string, password: string) {
  const data = await request<{ accessToken: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function logout() {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } finally {
    setAccessToken(null);
  }
}

export async function fetchMe() {
  return request<{ user: User; stats: MeStats }>('/api/me');
}

export async function updateProfile(data: {
  pseudo?: string;
  certificateName?: string;
  emailReminders?: boolean;
  avatarUrl?: string | null;
}) {
  return request<{ user: User }>('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteAccount(confirmPseudo: string) {
  return request<void>('/api/me', {
    method: 'DELETE',
    body: JSON.stringify({ confirmPseudo }),
  });
}

export async function fetchGrades() {
  return request<{ grades: GradeLevel[] }>('/api/grades');
}

/** Issue (or return the existing) certificate for the current season year. */
export async function issueCertificate() {
  return request<{ certificate: Certificate }>('/api/me/certificate', { method: 'POST' });
}

/** Public certificate verification — no auth required. */
export async function verifyCertificate(code: string) {
  return request<{ valid: true; certificate: Certificate }>(
    `/api/verify/${encodeURIComponent(code)}`
  );
}

/** True when the API has Google OAuth configured (shows the login button). */
export async function fetchGoogleEnabled() {
  try {
    const data = await request<{ enabled: boolean }>('/api/auth/google/enabled');
    return data.enabled;
  } catch {
    return false;
  }
}

/** Start the Google OAuth flow — full-page redirect to the consent screen. */
export function startGoogleLogin() {
  window.location.assign(`${API_URL}/api/auth/google`);
}

/** Complete the Google OAuth flow: store the access token from the callback URL. */
export function completeGoogleLogin(token: string) {
  setAccessToken(token);
}

export async function uploadAvatar(image: Blob) {
  return request<{ avatarUrl: string }>('/api/me/avatar', {
    method: 'PUT',
    headers: { 'Content-Type': image.type },
    body: image,
  });
}

export async function removeAvatar() {
  return request<void>('/api/me/avatar', { method: 'DELETE' });
}

export async function fetchFriends() {
  return request<FriendsResponse>('/api/friends');
}

export async function inviteFriend(pseudo: string) {
  return request<{ status: 'pending' | 'accepted'; user: { pseudo: string } }>('/api/friends', {
    method: 'POST',
    body: JSON.stringify({ pseudo }),
  });
}

export async function acceptFriend(friendshipId: string) {
  return request<{ ok: true }>(`/api/friends/${encodeURIComponent(friendshipId)}/accept`, { method: 'POST' });
}

export async function removeFriend(friendshipId: string) {
  return request<void>(`/api/friends/${encodeURIComponent(friendshipId)}`, { method: 'DELETE' });
}

const contentLang = (lang: string) => (lang === 'fr' ? 'fr' : 'en');

export async function fetchLabs(month: number | undefined, lang: string) {
  const q = new URLSearchParams({ lang: contentLang(lang) });
  if (month) q.set('month', String(month));
  return request<{ labs: Lab[] }>(`/api/labs?${q}`);
}

export async function fetchToday(lang: string) {
  return request<TodayResponse>(`/api/labs/today?lang=${contentLang(lang)}`);
}

export async function fetchLab(id: string, lang: string) {
  return request<{ lab: Lab }>(`/api/labs/${encodeURIComponent(id)}?lang=${contentLang(lang)}`);
}

export async function revealHint(id: string, lang: string) {
  return request<{ hintsUsed: number; hintsTotal: number; hints: string[]; score: number }>(
    `/api/labs/${encodeURIComponent(id)}/hints?lang=${contentLang(lang)}`,
    { method: 'POST' }
  );
}

export async function submitLab(id: string, flag: string) {
  return request<{ submission: LabSubmission }>(`/api/labs/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ flag }),
  });
}

export async function fetchLeaderboard(params: {
  scope: 'month' | 'year' | 'all';
  year?: number;
  month?: number;
  limit?: number;
}) {
  const sp = new URLSearchParams();
  sp.set('scope', params.scope);
  if (params.year) sp.set('year', String(params.year));
  if (params.month) sp.set('month', String(params.month));
  if (params.limit) sp.set('limit', String(params.limit));
  return request<{
    scope: string;
    year?: number;
    month?: number;
    entries: LeaderboardEntry[];
  }>(`/api/leaderboard?${sp}`);
}

/* ----------------------------- Web Push ----------------------------- */

export async function pushVapidKey() {
  return request<{ enabled: boolean; publicKey: string | null }>('/api/push/vapid-public-key');
}

export async function pushStatus() {
  return request<{ enabled: boolean; subscribed: boolean; count: number }>('/api/push/status');
}

export async function pushSubscribe(data: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  return request<{ ok: true; id: string }>('/api/push/subscribe', {

// ---------------------------------------------------------------------------
// Admin (all endpoints require an authenticated ADMIN)
// ---------------------------------------------------------------------------

export async function fetchAdminDashboard() {
  return request<AdminDashboard>('/api/admin/dashboard');
}

export async function fetchAdminUsers(params: {
  page?: number;
  pageSize?: number;
  q?: string;
  role?: 'USER' | 'ADMIN';
  sort?: 'createdAt' | 'pseudo' | 'email';
  dir?: 'asc' | 'desc';
}) {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.pageSize) sp.set('pageSize', String(params.pageSize));
  if (params.q) sp.set('q', params.q);
  if (params.role) sp.set('role', params.role);
  if (params.sort) sp.set('sort', params.sort);
  if (params.dir) sp.set('dir', params.dir);
  return request<AdminUsersResponse>(`/api/admin/users?${sp}`);
}

export async function fetchAdminUser(id: string) {
  return request<AdminUserDetail>(`/api/admin/users/${encodeURIComponent(id)}`);
}

export async function setAdminUserRole(id: string, role: 'USER' | 'ADMIN') {
  return request<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export async function setAdminUserDisabled(id: string, disabled: boolean) {
  return request<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(id)}/disabled`, {
    method: 'PATCH',
    body: JSON.stringify({ disabled }),
  });
}

export async function resetAdminUserProgress(id: string, confirmPseudo: string) {
  return request<{ ok: true; submissionsDeleted: number; scoresDeleted: number; progressDeleted: number }>(
    `/api/admin/users/${encodeURIComponent(id)}/reset-progress`,
    { method: 'POST', body: JSON.stringify({ confirmPseudo }) }
  );
}

export async function deleteAdminUser(id: string, confirmPseudo: string) {
  return request<void>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ confirmPseudo }),
  });
}

export async function fetchAdminLabs(params: {
  page?: number;
  pageSize?: number;
  month?: number;
  category?: string;
  state?: 'locked' | 'unlocked';
}) {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.pageSize) sp.set('pageSize', String(params.pageSize));
  if (params.month) sp.set('month', String(params.month));
  if (params.category) sp.set('category', params.category);
  if (params.state) sp.set('state', params.state);
  return request<AdminLabsResponse>(`/api/admin/labs?${sp}`);
}

export async function createAdminLab(data: CreateLabInput) {
  return request<{ lab: AdminLabFull }>('/api/admin/labs', {    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function pushUnsubscribe(endpoint: string) {
  return request<{ ok: true }>('/api/push/subscribe', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });
}

/* ------------------------ In-app notifications ------------------------ */

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  url?: string | null;
  read: boolean;
  createdAt: string;
};

export async function fetchNotifications(limit = 20) {
  return request<{ items: NotificationItem[]; unreadCount: number }>(
    `/api/notifications?limit=${limit}`
  );
}

export async function markNotificationRead(id: string) {
  return request<{ ok: true }>(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    { method: 'PATCH' }
  );
}

export async function markAllNotificationsRead() {
  return request<{ ok: true }>('/api/notifications/read-all', {
    method: 'PATCH',
  });
}

export async function updateAdminLab(id: string, data: UpdateLabInput) {
  return request<{ lab: AdminLabFull }>(`/api/admin/labs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function unlockAdminLab(id: string) {
  return request<{ lab: AdminLabFull }>(`/api/admin/labs/${encodeURIComponent(id)}/unlock`, {
    method: 'POST',
  });
}

export async function rotateAdminLabFlag(id: string) {
  return request<{ ok: true; labId: string }>(`/api/admin/labs/${encodeURIComponent(id)}/rotate-flag`, {
    method: 'POST',
  });
}

/** Reveal a lab's flag — audited server-side, only call after explicit user action. */
export async function fetchAdminLabFlag(id: string) {
  return request<{ labId: string; flag: string }>(`/api/admin/labs/${encodeURIComponent(id)}/flag`);
}

export async function recomputeRankings(year?: number, month?: number) {
  return request<{ ok: true; updated: number }>('/api/admin/recompute-rankings', {
    method: 'POST',
    body: JSON.stringify({ ...(year ? { year } : {}), ...(month ? { month } : {}) }),
  });
}

export async function rotateAllFlags() {
  return request<{ ok: true; rotated: number }>('/api/admin/rotate-flags', { method: 'POST' });
}

export async function reseed2027(previewUnlockCount = 0, wipeProgress = true) {
  return request<{
    ok: true;
    year: number;
    labsCreated: number;
    previewUnlockCount: number;
    currentlyUnlocked: number;
    sample: { id: string; title: string; unlockAt: string }[];
  }>('/api/admin/reseed-2027', {
    method: 'POST',
    body: JSON.stringify({ previewUnlockCount, wipeProgress }),
  });
}

export async function fetchAdminAudit(params: {
  page?: number;
  pageSize?: number;
  action?: string;
}) {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.pageSize) sp.set('pageSize', String(params.pageSize));
  if (params.action) sp.set('action', params.action);
  return request<AdminAuditResponse>(`/api/admin/audit?${sp}`);
}