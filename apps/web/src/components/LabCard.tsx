import { Lock, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { Lab } from '../types';

const CATEGORY_CLASS: Record<string, string> = {
  WEB: 'badge-WEB',
  IA_LLM: 'badge-IA_LLM',
  AGENTS: 'badge-AGENTS',
  CICD: 'badge-CICD',
  CLOUD: 'badge-CLOUD',
  CRYPTO_RESEAU: 'badge-CRYPTO_RESEAU',
  AUTRES: 'badge-AUTRES',
};

interface LabCardProps {
  lab: Lab;
  onSelect?: (lab: Lab) => void;
}

export function LabCard({ lab, onSelect }: LabCardProps) {
  const { t, locale } = useI18n();
  const isLocked = lab.state === 'locked';
  const isDone = lab.state === 'completed';

  const unlockDate = new Date(lab.unlockAt).toLocaleDateString(
    locale === 'fr' ? 'fr-FR' : locale === 'de' ? 'de-DE' : 'en-GB',
    { day: 'numeric', month: 'short' }
  );

  return (
    <button
      type="button"
      onClick={() => !isLocked && onSelect?.(lab)}
      disabled={isLocked}
      className={`group relative flex h-full w-full flex-col rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
        isLocked
          ? 'cursor-not-allowed border-slate-800/80 bg-slate-900/40 opacity-70'
          : isDone
            ? 'border-emerald-800/50 bg-emerald-950/30 hover:border-emerald-600/60'
            : 'border-slate-700 bg-cq-panel hover:border-emerald-600/50 hover:bg-slate-800/80'
      }`}
      aria-label={`${lab.id} — ${lab.title}`}
    >
      <div className="mb-2 flex items-start justify-between gap-1">
        <span className="font-mono text-xs font-semibold tracking-wide text-emerald-400/90">
          {lab.id}
        </span>
        <span className="text-[10px] text-slate-500">
          {lab.dayOfMonth}/{lab.month}
        </span>
      </div>

      <h3
        className={`mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug ${
          isLocked ? 'text-slate-500' : 'text-slate-100'
        }`}
      >
        {lab.title}
      </h3>

      <span
        className={`mb-2 inline-flex w-fit rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
          CATEGORY_CLASS[lab.category] ?? 'badge-AUTRES'
        }`}
      >
        {t(`category.${lab.category}`)}
      </span>

      <div
        className="mb-2 flex gap-0.5"
        aria-label={`${t('calendar.difficulty')}: ${lab.difficulty}/5`}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full ${
              i < lab.difficulty
                ? isLocked
                  ? 'bg-slate-600'
                  : 'bg-amber-500/80'
                : 'bg-slate-700'
            }`}
          />
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between text-[11px]">
        {isLocked ? (
          <span className="flex items-center gap-1 text-slate-500">
            <Lock className="h-3 w-3" aria-hidden />
            {t('calendar.unlocksOn', { date: unlockDate })}
          </span>
        ) : isDone ? (
          <>
            <span className="flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              {t('calendar.completed')}
            </span>
            <span className="font-mono text-slate-400">
              {lab.score ?? 0}/{lab.maxScore} · +{lab.xpEarned ?? 0} {t('calendar.xp')}
            </span>
          </>
        ) : (
          <>
            <span className="text-cyan-400/90">{t('calendar.unlocked')}</span>
            <span className="font-mono text-slate-400">
              {lab.xp} {t('calendar.xp')}
            </span>
          </>
        )}
      </div>
    </button>
  );
}
