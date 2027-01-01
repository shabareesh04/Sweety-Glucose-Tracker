import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateLogin } from '../utils/validation';
import SweetyLogo from '../components/SweetyLogo';
import SunriseLandscape from '../components/SunriseLandscape';

function LoginPage() {
  const { user, loading, login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const registeredMessage = location.state?.registeredMessage || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (sessionMessage) {
        clearSessionMessage();
      }
    };
  }, [sessionMessage, clearSessionMessage]);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (sessionMessage) clearSessionMessage();

    const errors = validateLogin({ email, password });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login(email.trim().toLowerCase(), password);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message || 'Could not log in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-surface flex min-h-screen items-center justify-center px-4 py-8 sm:py-12">
      <div className="mx-auto grid w-full max-w-[900px] overflow-hidden rounded-[24px] border border-[#e2eeea] bg-white shadow-[0_18px_50px_-24px_rgba(0,109,91,0.18)] md:grid-cols-2">
        {/* Left serene illustrated panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#ebf9f4] md:flex">
          <div className="relative z-10 px-9 pt-10">
            <SweetyLogo size="md" />
            <h2 className="mt-10 text-[34px] font-extrabold leading-[1.15] tracking-tight text-[#0d4a40]">
              Your glucose log,
              <br />
              day by day.
            </h2>
            <p className="mt-4 max-w-[280px] text-[15px] leading-relaxed text-[#3a635c]">
              Record readings, spot patterns and look back at your progress.
            </p>
          </div>

          <SunriseLandscape
            variant="auth"
            className="mt-auto block h-[230px] w-full"
          />
        </aside>

        {/* Right sign-in form */}
        <main className="flex flex-col justify-center p-7 sm:p-11 md:p-12">
          <div className="mb-6 md:hidden">
            <SweetyLogo size="lg" showSubtitle />
          </div>

          <h1 className="text-[28px] font-extrabold tracking-tight text-[#0f2b29]">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[#627774]">
            Sign in to your glucose tracker.
          </p>

          {registeredMessage && (
            <div
              role="status"
              className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#e9f8f3] px-3.5 py-2.5 text-sm font-medium text-[#006353]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{registeredMessage}</span>
            </div>
          )}

          {sessionMessage && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-800"
            >
              {sessionMessage}
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                  setServerError('');
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0f2b29] placeholder:text-[#90a39f] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                  fieldErrors.email
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
                }`}
                required
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                    setServerError('');
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm text-[#0f2b29] placeholder:text-[#90a39f] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                    fieldErrors.password
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#7a908c] hover:bg-[#f0f7f5] hover:text-[#0f2b29] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#627774]">
            New to Sweety?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#007a66] hover:text-[#006353] hover:underline"
            >
              Create account
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}

export default LoginPage;
