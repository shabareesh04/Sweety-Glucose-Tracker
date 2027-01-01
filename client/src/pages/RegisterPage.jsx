import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateRegistration } from '../utils/validation';
import SweetyLogo from '../components/SweetyLogo';
import SunriseLandscape from '../components/SunriseLandscape';

function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const errors = validateRegistration(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await register(
        form.name.trim(),
        form.email.trim().toLowerCase(),
        form.password
      );
      setSuccessMessage('Account created! Redirecting to sign in...');
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            registeredMessage: 'Account created successfully! Please sign in.',
          },
        });
      }, 900);
    } catch (error) {
      setServerError(error.message || 'Could not create account.');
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
              Track your four daily checks, explore clean reports and stay
              organized effortlessly.
            </p>
          </div>

          <SunriseLandscape
            variant="auth"
            className="mt-auto block h-[240px] w-full"
          />
        </aside>

        {/* Right registration form */}
        <main className="p-7 sm:p-10 md:p-11">
          <div className="mb-5 md:hidden">
            <SweetyLogo size="lg" showSubtitle />
          </div>

          <h1 className="text-[28px] font-extrabold tracking-tight text-[#0f2b29]">
            Create account
          </h1>
          <p className="mt-1 text-sm text-[#627774]">
            Start your personal blood glucose tracker.
          </p>

          {successMessage && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#e9f8f3] px-3.5 py-2.5 text-sm font-medium text-[#006353]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
            {/* Full Name */}
            <div>
              <label
                htmlFor="register-name"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Maya Rao"
                value={form.name}
                onChange={handleChange('name')}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0f2b29] placeholder:text-[#90a39f] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                  fieldErrors.name
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
                }`}
                required
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Email
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={handleChange('email')}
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
                htmlFor="register-password"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  value={form.password}
                  onChange={handleChange('password')}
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
              {fieldErrors.password ? (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.password}
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#7a908c]">
                  Use 12+ characters (maximum 72 bytes).
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
              >
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm text-[#0f2b29] placeholder:text-[#90a39f] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                    fieldErrors.confirmPassword
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#7a908c] hover:bg-[#f0f7f5] hover:text-[#0f2b29] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || Boolean(successMessage)}
              className="btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#627774]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#007a66] hover:text-[#006353] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}

export default RegisterPage;
