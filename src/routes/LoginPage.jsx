import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandMark from '../components/BrandMark.jsx';
import SEO from '../components/SEO.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function GoogleIcon() {
  return (
    <svg className="auth-google__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate   = useNavigate();
  const location   = useLocation();
  const { user, authLoading, signIn, signInWithGoogle } = useAuth();
  const isPreproduction = import.meta.env.VITE_FIREBASE_PREPRODUCTION === 'true';
  const returnTo   = location.state?.returnTo
    || (isPreproduction && location.pathname !== '/login' ? `${location.pathname}${location.search}${location.hash}` : '/watch');

  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [showPw,      setShowPw]      = useState(false);
  const [error,       setError]       = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [googleBusy,  setGoogleBusy]  = useState(false);

  // If user is authenticated (e.g., from Google redirect), redirect to home
  useEffect(() => {
    console.log('[LoginPage] Auth state:', { authLoading, user: user?.uid, returnTo });
    if (!authLoading && user) {
      console.log('[LoginPage] User authenticated, redirecting to:', returnTo);
      navigate(returnTo, { replace: true });
    }
  }, [user, authLoading, navigate, returnTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);
    if (result.success) {
      navigate(returnTo, { replace: true });
    } else {
      setError(result.error);
    }
  };

  const handleGoogle = async () => {
    if (googleBusy) return;
    setError('');
    setGoogleBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result?.uid) {
        navigate(returnTo, { replace: true });
      }
    } catch (err) {
      const message = err?.message || t('auth.login.googleFailed');
      if (message && message !== '') {
        setError(message);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const busy = submitting || googleBusy;

  return (
    <div className="auth-screen">
      <SEO title="Connexion | Vuvio" description="Connexion a Vuvio." canonical="/login" robots="noindex,follow" />
      <div className="auth-panel">
        <Link to="/home" className="auth-brand" aria-label={t('auth.login.brandAria')}>
          <BrandMark size={34} showName />
        </Link>

        <div className="auth-card">
          <h1 className="auth-card__title">{t('auth.login.title')}</h1>
          <p className="auth-card__subtitle">{t('auth.login.subtitle')}</p>

          {error ? <p className="auth-error" role="alert">{error}</p> : null}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label className="auth-field__label" htmlFor="login-email">{t('auth.login.emailLabel')}</label>
              <div className="auth-field__control">
                <input
                  id="login-email"
                  className="auth-field__input"
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.login.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={busy}
                />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="login-password">{t('auth.login.passwordLabel')}</label>
              <div className="auth-field__control">
                <input
                  id="login-password"
                  className="auth-field__input"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={busy}
                />
                <button
                  type="button"
                  className="auth-field__toggle"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? t('auth.login.hidePassword') : t('auth.login.showPassword')}
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={17} strokeWidth={1.8} /> : <Eye size={17} strokeWidth={1.8} />}
                </button>
              </div>
            </div>

            <Link to="/forgot-password" className="auth-forgot">{t('auth.login.forgotPassword')}</Link>

            <button type="submit" className="auth-submit" disabled={busy || !email || !password}>
              {submitting ? <span className="auth-submit__spinner" aria-hidden="true" /> : <LogIn size={17} strokeWidth={2} aria-hidden="true" />}
              {submitting ? t('auth.login.submitting') : t('auth.login.submit')}
            </button>

            {!isPreproduction ? (
              <>
                <div className="auth-divider">{t('auth.login.or')}</div>
                <button type="button" className="auth-google" onClick={handleGoogle} disabled={busy}>
                  {googleBusy
                    ? <span className="auth-submit__spinner" aria-hidden="true" />
                    : <GoogleIcon />
                  }
                  {t('auth.login.continueWithGoogle')}
                </button>
              </>
            ) : null}
          </form>
        </div>

        {!isPreproduction ? (
          <p className="auth-footer">
            {t('auth.login.noAccount')}{' '}
            <Link to="/signup" state={{ returnTo }}>{t('auth.login.createOne')}</Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
