import type { Category } from './index';

/** Admin-facing user (never includes passwordHash). */
export interface AdminUser {
  id: string;
  email: string;
  pseudo: string;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN';
  disabledAt: string | null;
  createdAt: string;
  loginType: 'password' | 'google';
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface AdminUserStats {
  totalXp: number;
  labsCompleted: number;
  avgScore: number | null;
  friendsCount: number;
}

export interface AdminRecentSubmission {
  labId: string;
  score: number;
  xpEarned: number;
  submittedAt: string;
}

export interface AdminUserDetail {
  user: AdminUser;
  stats: AdminUserStats;
  recentSubmissions: AdminRecentSubmission[];
}

export interface AdminDashboard {
  year: number;
  totalUsers: number;
  newUsers7d: number;
  submissionsToday: number;
  labsPerMonth: { month: number; labsDone: number }[];
  topPlayers: {
    rank: number;
    userId: string;
    pseudo: string;
    avatarUrl: string | null;
    xp: number;
    labsDone: number;
  }[];
}

/** Admin-facing lab row (never includes flagHash or the flag). */
export interface AdminLab {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: string;
  maxScore: number;
  challenge: string | null;
  variant: number | null;
  solves: number;
  hasFlag: boolean;
}

export interface AdminLabsResponse {
  labs: AdminLab[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

/** Full lab row returned by create/update/unlock (Prisma Lab model). */
export interface AdminLabFull {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: string;
  maxScore: number;
  description: string | null;
  theory: string | null;
  challenge: string | null;
  variant: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLabInput {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: string;
  maxScore?: number;
  description?: string;
}

export interface UpdateLabInput {
  title?: string;
  category?: Category;
  difficulty?: number;
  xp?: number;
  unlockAt?: string;
  maxScore?: number;
  description?: string | null;
  theory?: string | null;
}

export interface AdminAuditEntry {
  id: string;
  adminId: string | null;
  adminPseudo: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  details: unknown;
  createdAt: string;
}

export interface AdminAuditResponse {
  entries: AdminAuditEntry[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}
