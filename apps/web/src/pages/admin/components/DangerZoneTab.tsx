import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { recomputeRankings, reseed2027, rotateAllFlags } from '../../../api/client';
import { useI18n } from '../../../context/I18nContext';
import { Card, TypedConfirm, apiErrorKey } from './shared';

type Feedback = { kind: 'ok' | 'err'; text: string } | null;

export function DangerZoneTab() {
  const { t } = useI18n();
  const [recomputeBusy, setRecomputeBusy] = useState(false);
  const [recomputeFb, setRecomputeFb] = useState<Feedback>(null);
  const [rotateBusy, setRotateBusy] = useState(false);
  const [rotateFb, setRotateFb] = useState<Feedback>(null);
  const [reseedBusy, setReseedBusy] = useState(false);
  const [reseedFb, setReseedFb] = useState<Feedback>(null);
  const [wipeProgress, setWipeProgress] = useState(true);
  const [previewUnlockCount, setPreviewUnlockCount] = useState('0');

  const run = async (
    setBusy: (b: boolean) => void,
    setFb: (f: Feedback) => void,
    fn: () => Promise<string>
  ) => {
    setBusy(true);
    setFb(null);
    try {
      setFb({ kind: 'ok', text: await fn() });
    } catch (err) {
      const key = apiErrorKey(err);
      setFb({ kind: 'err', text: key ? t(key) : t('error.internal') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-red-900/60 bg-red-500/5 p-4 text-sm text-red-300"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p>{t('admin.danger.intro')}</p>
      </div>

      <Card danger title={t('admin.danger.recomputeTitle')}>
        <p className="mb-4 text-sm text-slate-400">{t('admin.danger.recomputeWarning')}</p>
        <TypedConfirm
          label={t('admin.danger.confirmLabel', { word: 'RECOMPUTE' })}
          confirmWord="RECOMPUTE"
          buttonLabel={t('admin.danger.recompute')}
          busy={recomputeBusy}
          feedback={recomputeFb}
          onConfirm={() =>
            void run(setRecomputeBusy, setRecomputeFb, async () => {
              const res = await recomputeRankings();
              return t('admin.danger.recomputeDone', { count: res.updated });
            })
          }
        />
      </Card>

      <Card danger title={t('admin.danger.rotateTitle')}>
        <p className="mb-4 text-sm text-slate-400">{t('admin.danger.rotateWarning')}</p>
        <TypedConfirm
          label={t('admin.danger.confirmLabel', { word: 'ROTATE' })}
          confirmWord="ROTATE"
          buttonLabel={t('admin.danger.rotate')}
          busy={rotateBusy}
          feedback={rotateFb}
          onConfirm={() =>
            void run(setRotateBusy, setRotateFb, async () => {
              const res = await rotateAllFlags();
              return t('admin.danger.rotateDone', { count: res.rotated });
            })
          }
        />
      </Card>

      <Card danger title={t('admin.danger.reseedTitle')}>
        <p className="mb-4 text-sm text-slate-400">{t('admin.danger.reseedWarning')}</p>
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={wipeProgress}
              onChange={(e) => setWipeProgress(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-red-600"
            />
            {t('admin.danger.reseedWipe')}
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            {t('admin.danger.reseedPreview')}
            <input
              type="number"
              min={0}
              max={365}
              value={previewUnlockCount}
              onChange={(e) => setPreviewUnlockCount(e.target.value)}
              className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 focus:border-emerald-600 focus:outline-none"
            />
          </label>
        </div>
        <TypedConfirm
          label={t('admin.danger.confirmLabel', { word: 'RESEED' })}
          confirmWord="RESEED"
          buttonLabel={t('admin.danger.reseed')}
          busy={reseedBusy}
          feedback={reseedFb}
          onConfirm={() =>
            void run(setReseedBusy, setReseedFb, async () => {
              const res = await reseed2027(Number(previewUnlockCount) || 0, wipeProgress);
              return t('admin.danger.reseedDone', { count: res.labsCreated });
            })
          }
        />
      </Card>

      <p className="text-xs text-slate-600">{t('admin.danger.audited')}</p>
    </div>
  );
}
