import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { completeGoogleLogin } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

/**
 * Landing page for the Google OAuth callback — /auth/google?token=...
 * Stores the access token, loads the session, then redirects home.
 */
export function GoogleCallbackPage() {
  const [params] = useSearchParams();
  const { refreshMe } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = params.get('token');
    if (!token) {
      setError(t('error.googleFailed'));
      return;
    }

    completeGoogleLogin(token);
    refreshMe()
      .then(() => navigate('/', { replace: true }))
      .catch(() => {
        setError(t('error.googleFailed'));
      });
  }, [params, refreshMe, navigate, t]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-8">
          <h1 className="font-display text-lg font-semibold text-red-300">
            {t('error.googleFailed')}
          </h1>
        </div>
        <Link to="/login" className="text-sm text-emerald-400 hover:underline">
          ← {t('nav.login')}
        </Link>
      </div>
    );
  }

  return <div className="skeleton mx-auto h-64 max-w-md" />;
}
