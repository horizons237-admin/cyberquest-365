export type Category =
  | 'WEB'
  | 'IA_LLM'
  | 'AGENTS'
  | 'CICD'
  | 'CLOUD'
  | 'CRYPTO_RESEAU'
  | 'AUTRES';

export type LabState = 'locked' | 'unlocked' | 'completed';

export type GradeId = 'novice' | 'apprenti' | 'hacker' | 'maitre' | 'legende';

export interface User {
  id: string;
  email: string;
  pseudo: string;
  avatarUrl: string | null;
  certificateName?: string | null;
  emailReminders?: boolean;
  role: 'USER' | 'ADMIN';
}

export interface GradeInfo {
  id: GradeId;
  labelKey: string;
  minXp?: number;
  maxXp?: number | null;
}

export interface Lab {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  description?: string | null;
  theory?: string | null;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: string;
  maxScore: number;
  state: LabState;
  score: number | null;
  xpEarned: number | null;
  submittedAt: string | null;
}

export interface MeStats {
  totalXp: number;
  labsCompleted: number;
  avgScore: number | null;
  grade: GradeInfo;
  xpToNextGrade: number | null;
  xpByCategory: Record<string, number>;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  pseudo: string;
  avatarUrl: string | null;
  xp: number;
  labsDone: number;
  grade: GradeInfo;
  variation: number | null;
  isCurrentUser: boolean;
}

export interface ApiError {
  code: string;
  messageKey: string;
  details?: unknown;
}
