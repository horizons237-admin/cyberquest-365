import type { ChallengeTemplate } from './types.js';
import { recon } from './templates/recon.js';
import { clientAuth } from './templates/clientAuth.js';
import { tampering } from './templates/tampering.js';
import { idor } from './templates/idor.js';
import { sessionTampering } from './templates/session.js';
import { pathTraversal } from './templates/pathTraversal.js';
import { sqli } from './templates/sqli.js';
import { xss } from './templates/xss.js';
import { llmGuard } from './templates/llmGuard.js';

export const TEMPLATES: Record<string, ChallengeTemplate> = Object.fromEntries(
  [recon, clientAuth, tampering, idor, sessionTampering, pathTraversal, sqli, xss, llmGuard].map((t) => [
    t.id,
    t,
  ])
);

export function getTemplate(id: string | null | undefined): ChallengeTemplate | null {
  return (id && TEMPLATES[id]) || null;
}

/** Full skill rotation used across the year. */
export const SKILL_ORDER = [
  'recon',
  'client-auth',
  'tampering',
  'idor',
  'session',
  'path-traversal',
  'sqli',
  'xss',
  'llm-guard',
] as const;

/**
 * Challenge calendar, keyed by "month-day".
 * Every day of the year maps to a playable template + variant.
 * Variants 0–7 so templates with 8 surfaces (e.g. idor) can rotate fully;
 * templates with only 4 variants should clamp in their handle/meta if needed.
 */
export const SCHEDULE: Record<string, [templateId: string, variant: number]> = {};

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

for (let month = 1; month <= 12; month++) {
  const dim = DAYS_IN_MONTH[month - 1];
  for (let day = 1; day <= dim; day++) {
    // Rotate skills; raise variant roughly every ~4 days of the month (0–7)
    const skillIndex = (month * 17 + day * 3) % SKILL_ORDER.length;
    const variant = Math.min(7, Math.floor((day - 1) / 4));
    SCHEDULE[`${month}-${day}`] = [SKILL_ORDER[skillIndex], variant];
  }
}

// Keep January web-track progression familiar (week-based, original order without llm-guard first weeks)
const JANUARY_ORDER = ['recon', 'client-auth', 'tampering', 'idor', 'session', 'path-traversal', 'sqli', 'xss'];
for (let day = 1; day <= 31; day++) {
  const week = Math.floor((day - 1) / 8);
  const order = week < 3 ? JANUARY_ORDER : JANUARY_ORDER.slice(1);
  // Clamp to 7 so idor (and future 8-variant templates) are reachable in January too
  SCHEDULE[`1-${day}`] = [order[(day - 1) % order.length], Math.min(week + Math.floor((day - 1) / 4) % 4, 7)];
}

// February stays LLM-focused (llm-guard currently has 4 variants → clamp 0–3)
for (let day = 1; day <= 28; day++) {
  const variant = Math.min(3, Math.floor((day - 1) / 7));
  SCHEDULE[`2-${day}`] = ['llm-guard', variant];
}

export function scheduledChallenge(
  month: number,
  day: number
): { template: ChallengeTemplate; variant: number } | null {
  const entry = SCHEDULE[`${month}-${day}`];
  const template = entry && getTemplate(entry[0]);
  if (!template) return null;
  const maxVariant = Math.max(0, (template.variants?.length ?? 1) - 1);
  const variant = Math.min(entry[1], maxVariant);
  return { template, variant };
}
