import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleButton } from '../components/GoogleButton';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { Logo } from '../components/Logo';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      const key = (err as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
      setError(key ? t(key) : t('error.unauthorized'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="mb-6 flex justify-center">
        <Logo size={48} link={false} />
      </div>
      <h1 className="font-display text-2xl font-semibold text-slate-100">{t('auth.loginTitle')}</h1>
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-800 bg-cq-panel p-6">
        {error && (
          <div role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block text-sm text-slate-400">
            {t('auth.email')}
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm text-slate-400">
            {t('auth.password')}
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-emerald-600 py-2.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {busy ? t('common.loading') : t('auth.submitLogin')}
        </button>
        <GoogleButton />
        <p className="text-center text-sm text-slate-400">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="text-emerald-400 hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      </form>
    </div>
  );
}
