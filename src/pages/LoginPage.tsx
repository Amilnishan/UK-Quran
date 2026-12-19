import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const A2HS_ADDED_KEY = 'ukquran_a2hs_added';
const A2HS_DISMISSED_KEY = 'ukquran_a2hs_dismissed';

function isIosDevice(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function isStandaloneMode(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

function shouldShowA2hs(): boolean {
  return !localStorage.getItem(A2HS_ADDED_KEY) && !localStorage.getItem(A2HS_DISMISSED_KEY);
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, enterGuestMode, authError, clearAuthError } = useAuth();
  const { showToast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [enteringGuest, setEnteringGuest] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showA2hs, setShowA2hs] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);

  // Handle ?error=account_removed from query param or AuthContext
  useEffect(() => {
    const queryError = searchParams.get('error');
    if (queryError === 'account_removed' || authError === 'account_removed') {
      showToast('This account no longer exists. Please contact your administrator.', 'error');
      clearAuthError();
      if (queryError) {
        const next = new URLSearchParams(searchParams);
        next.delete('error');
        setSearchParams(next, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, authError, clearAuthError, showToast]);

  // PWA Add-to-Home-Screen prompt (Android/Chrome + iOS tip)
  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      if (shouldShowA2hs()) {
        setShowA2hs(true);
        setShowIosTip(false);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    if (isIosDevice() && !isStandaloneMode() && shouldShowA2hs()) {
      setShowA2hs(true);
      setShowIosTip(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleGuestClick = () => {
    setEnteringGuest(true);
    enterGuestMode();
    navigate('/guest');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const userInput = identifier.trim();
    const userPass = password.trim();
    if (!userInput || !userPass) return;

    const isEmailLogin = userInput.includes('@');
    setSubmitting(true);

    try {
      const result = await login(userInput, userPass);
      navigate(result.redirectTo, { replace: true });
    } catch (err) {
      console.error('Login error:', err);
      const customMessage =
        err instanceof Error &&
        (err.message.includes('no longer exists') || err.message.includes('Contact Administrator'))
          ? err.message
          : null;

      showToast(
        customMessage ??
          (isEmailLogin
            ? 'Login Failed: Invalid Email or Password.'
            : 'Invalid Student ID or PIN.'),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToHome = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      localStorage.setItem(A2HS_ADDED_KEY, 'true');
    } else {
      localStorage.setItem(A2HS_DISMISSED_KEY, 'true');
    }
    setShowA2hs(false);
    setDeferredPrompt(null);
  };

  const handleDismissA2hs = () => {
    localStorage.setItem(A2HS_DISMISSED_KEY, 'true');
    setShowA2hs(false);
  };

  return (
    <div
      className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-[#0d1322] px-3 py-4"
      style={{
        backgroundImage:
          'linear-gradient(rgba(10, 15, 26, 0.65), rgba(10, 15, 26, 0.65)), url("/images/Background/download.webp")',
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat'
      }}
    >
      <div className="relative z-10 flex w-[min(450px,94vw)] flex-col items-center rounded-[20px] border border-white/15 bg-[#111827]/78 px-5 py-7 text-center text-white shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:rounded-[24px] sm:px-8 sm:py-9">
        {/* Logo Header */}
        <header className="mb-6 w-full text-center">
          <div className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-black/40">
            <img
              src="/images/Logo/logo-black-icon.webp"
              alt="UK Quran Logo"
              width={70}
              height={70}
              className="h-[70px] w-[70px] rounded-full border-[3px] border-white object-cover"
            />
          </div>
          <h1 className="m-0 mt-2.5 text-[clamp(1.8rem,3vw,2.2rem)] font-bold tracking-tight text-white">
            UK Quran
          </h1>
        </header>

        {/* Landing Content */}
        {!showForm ? (
          <div className="animate-fade-in flex w-full flex-col items-center text-center">
            <h2 className="m-0 mb-2 text-[clamp(1.6rem,2.5vw,2rem)] font-bold text-white">
              Learn the Holy Quran
            </h2>
            <p className="m-0 mb-4 text-[1.1rem] font-medium text-slate-200">
              with Tajweed &amp; Qira&apos;at
            </p>
            <p className="m-0 mb-7 max-w-[380px] text-[0.95rem] leading-relaxed text-slate-300">
              Master Quran recitation, practice Tajweed rules, and track your journey under guided
              instruction.
            </p>

            <div className="flex w-full flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="h-12 w-full cursor-pointer rounded-[14px] border border-white/20 bg-slate-800 text-base font-bold text-white shadow-[0_10px_25px_rgba(0,0,0,0.25)] transition-all hover:-translate-y-0.5 hover:bg-slate-700"
              >
                Login to Account ➔
              </button>

              <button
                type="button"
                disabled={enteringGuest}
                onClick={handleGuestClick}
                className="flex h-12 w-full cursor-pointer items-center justify-center rounded-[14px] border border-white/25 bg-white/12 text-[0.95rem] font-semibold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/22 disabled:opacity-70"
              >
                {enteringGuest ? (
                  <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  '📖 Explore Free Lessons (Guest)'
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Account Login Form */
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="animate-fade-in flex w-full flex-col text-left"
          >
            <div className="mb-5 flex w-full items-center justify-between">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-slate-300 hover:text-white hover:underline"
              >
                ← Back
              </button>
              <span className="text-base font-bold text-white">Account Login</span>
            </div>

            <label htmlFor="input-id" className="mb-1.5 text-[0.85rem] font-semibold text-white">
              Student ID or Email
            </label>
            <input
              id="input-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ID or email@domain.com"
              autoComplete="username"
              required
              className="mb-[18px] h-12 w-full rounded-xl border border-white/20 bg-white/95 px-4 text-[0.95rem] text-slate-900 outline-none focus:border-indigo-500 focus:ring-[3px] focus:ring-indigo-500/25"
            />

            <label
              htmlFor="input-password"
              className="mb-1.5 text-[0.85rem] font-semibold text-white"
            >
              PIN / Password
            </label>
            <div className="relative mb-6 flex w-full items-center">
              <input
                id="input-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••"
                autoComplete="current-password"
                required
                className="h-12 w-full rounded-xl border border-white/20 bg-white/95 pl-4 pr-11 text-[0.95rem] text-slate-900 outline-none focus:border-indigo-500 focus:ring-[3px] focus:ring-indigo-500/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent text-slate-500 hover:text-slate-700"
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current" aria-hidden="true">
                    <path d="M2.1 3.5 3.5 2.1l18.4 18.4-1.4 1.4-3.2-3.2c-1.5.5-3 .8-4.3.8-5.5 0-9.7-3.5-11.5-7 .7-1.4 1.8-2.8 3.2-4l-2.6-2.6Zm8.2 8.2 1.9 1.9a2.3 2.3 0 0 0-1.9-1.9Zm2.1-3.8a4.5 4.5 0 0 1 4.4 4.4l2.1 2.1c1.7-1.2 3-2.6 3.8-4-1.8-3.5-6-7-11.5-7-1.1 0-2.3.1-3.5.4l1.8 1.8c.9-.4 1.9-.7 2.9-.7Z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current" aria-hidden="true">
                    <path d="M12 5c-5.5 0-9.7 3.5-11.5 7 1.8 3.5 6 7 11.5 7s9.7-3.5 11.5-7C21.7 8.5 17.5 5 12 5Zm0 11.5A4.5 4.5 0 1 1 12 8a4.5 4.5 0 0 1 0 9Zm0-2.2A2.3 2.3 0 1 0 12 9.7a2.3 2.3 0 0 0 0 4.6Z" />
                  </svg>
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full cursor-pointer items-center justify-center rounded-[14px] border border-white/20 bg-slate-800 text-base font-bold text-white shadow-[0_10px_25px_rgba(0,0,0,0.25)] transition-all hover:-translate-y-0.5 hover:bg-slate-700 disabled:opacity-70"
            >
              {submitting ? (
                <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                'Login ➔'
              )}
            </button>
          </form>
        )}

        {showForm && (
          <footer className="mt-7 text-center text-[0.85rem] text-white/80">
            <p className="m-0">© 2026 UK QURAN • PRIVACY &amp; TERMS</p>
          </footer>
        )}
      </div>

      {/* PWA Install Prompt */}
      {showA2hs && (
        <div
          aria-live="polite"
          className="fixed bottom-[18px] left-1/2 z-[9999] w-[min(420px,92%)] -translate-x-1/2"
        >
          <div className="rounded-[24px] border border-slate-900/10 bg-white/97 p-[18px] pb-3.5 shadow-[0_22px_60px_rgba(15,23,42,0.14)]">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#111827] text-[22px] text-white">
                📱
              </span>
              <div>
                <p className="m-0 text-base font-bold text-slate-900">
                  Add UK Quran to your Home Screen
                </p>
                <p className="m-0 mt-1.5 text-[0.92rem] leading-snug text-slate-600">
                  Install the app for faster access and a better experience.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {deferredPrompt && (
                <button
                  type="button"
                  onClick={() => void handleAddToHome()}
                  className="cursor-pointer rounded-2xl border-0 bg-[#111827] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800"
                >
                  Add
                </button>
              )}
              <button
                type="button"
                onClick={handleDismissA2hs}
                className="cursor-pointer border-0 bg-transparent px-2 py-2 text-sm font-bold text-slate-900 hover:underline"
              >
                Maybe later
              </button>
            </div>

            {showIosTip && (
              <p className="m-0 mt-3.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[0.92rem] leading-relaxed text-slate-700">
                Tap the share icon, then choose <strong>Add to Home Screen</strong>.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
