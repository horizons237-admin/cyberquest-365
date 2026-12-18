import { useState } from 'react';
import { AlertTriangle, LayoutDashboard, ScrollText, Shield, Users, Wrench } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { DashboardTab } from './components/DashboardTab';
import { UsersTab } from './components/UsersTab';
import { LabsTab } from './components/LabsTab';
import { AuditTab } from './components/AuditTab';
import { DangerZoneTab } from './components/DangerZoneTab';

type Tab = 'dashboard' | 'users' | 'labs' | 'audit' | 'danger';

const TABS: { id: Tab; icon: React.ReactNode }[] = [
  { id: 'dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'users', icon: <Users className="h-4 w-4" /> },
  { id: 'labs', icon: <Wrench className="h-4 w-4" /> },
  { id: 'audit', icon: <ScrollText className="h-4 w-4" /> },
  { id: 'danger', icon: <AlertTriangle className="h-4 w-4" /> },
];

export function AdminPage() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('dashboard');

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div className="skeleton h-12" />
        <div className="skeleton mt-4 h-48" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="rounded-xl bg-amber-500/15 p-2.5">
          <Shield className="h-6 w-6 text-amber-300" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-100">{t('admin.title')}</h1>
          <p className="text-sm text-slate-500">{t('admin.subtitle')}</p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={t('admin.title')}
        className="mb-5 flex gap-1 overflow-x-auto rounded-lg border border-slate-700 bg-slate-900/50 p-1"
      >
        {TABS.map((tb) => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            aria-selected={tab === tb.id}
            onClick={() => setTab(tb.id)}
            className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === tb.id
                ? tb.id === 'danger'
                  ? 'bg-red-600/25 text-red-300'
                  : 'bg-emerald-600/25 text-emerald-300'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            {tb.icon}
            {t(`admin.tab.${tb.id}`)}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <DashboardTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'labs' && <LabsTab />}
      {tab === 'audit' && <AuditTab />}
      {tab === 'danger' && <DangerZoneTab />}
    </div>
  );
}
