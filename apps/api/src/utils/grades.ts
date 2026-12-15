/**
 * CyberQuest 365 grades
 * 0-2000 Novice | 2000-8000 Apprenti Quester | 8000-20000 Hacker Confirmé
 * 20000-40000 Maître des Quêtes | 40000+ Légende CQ365
 */

export type GradeId = 'novice' | 'apprenti' | 'hacker' | 'maitre' | 'legende';

export interface Grade {
  id: GradeId;
  minXp: number;
  maxXp: number | null;
  /** i18n keys — frontend translates */
  labelKey: string;
}

export const GRADES: Grade[] = [
  { id: 'novice', minXp: 0, maxXp: 1999, labelKey: 'grade.novice' },
  { id: 'apprenti', minXp: 2000, maxXp: 7999, labelKey: 'grade.apprenti' },
  { id: 'hacker', minXp: 8000, maxXp: 19999, labelKey: 'grade.hacker' },
  { id: 'maitre', minXp: 20000, maxXp: 39999, labelKey: 'grade.maitre' },
  { id: 'legende', minXp: 40000, maxXp: null, labelKey: 'grade.legende' },
];

export function gradeFromXp(xp: number): Grade {
  for (let i = GRADES.length - 1; i >= 0; i--) {
    if (xp >= GRADES[i].minXp) return GRADES[i];
  }
  return GRADES[0];
}

export function xpToNextGrade(xp: number): number | null {
  const current = gradeFromXp(xp);
  const idx = GRADES.findIndex((g) => g.id === current.id);
  const next = GRADES[idx + 1];
  if (!next) return null;
  return next.minXp - xp;
}
