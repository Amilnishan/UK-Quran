import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';

export function GuestPage() {
  const navigate = useNavigate();
  const { role, loading, enterGuestMode } = useAuth();
  const hasAutoInitializedRef = useRef(false);

  // Auto-initialize guest mode on direct /guest URL visit when unauthenticated.
  // Guarded with a ref so clicking "Exit Guest Mode" does not re-enable it before navigation.
  useEffect(() => {
    if (loading || hasAutoInitializedRef.current) return;
    hasAutoInitializedRef.current = true;
    if (!role) {
      enterGuestMode();
    }
  }, [loading, role, enterGuestMode]);

  if (loading && !role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] text-slate-600">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-800" />
          <p className="text-sm font-medium">Loading Guest Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      title="Guest Learner"
      activeMenuKey="home"
      roleOverride={role ?? 'guest'}
      showAvatar
      avatarBg="#4A90E2"
      showDonateButton
    >
      <section className="px-5 pt-5 sm:px-8 sm:pt-6">
        <h1 className="m-0 mb-1 text-[22px] font-bold text-[#5C4B37]">Assalamu Alaikum</h1>
        <p className="m-0 text-[13px] text-[#888888]">
          Access Tajweed &amp; Qira&apos;at lessons freely.
        </p>
      </section>

      {/* Ask CTA Button */}
      <div className="mx-5 mt-2 flex justify-end sm:mx-8">
        <a
          href="https://fatawa.xyz/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask a question"
          className="ask-cta relative inline-flex min-h-[44px] shrink-0 items-center justify-center overflow-hidden rounded-l-[20px] bg-white text-sm font-bold text-[#99aceb] no-underline shadow-sm transition-colors hover:bg-slate-50"
        >
          <span className="ask-cta-label absolute whitespace-nowrap">Ask</span>
          <span className="ask-cta-question absolute whitespace-nowrap">have any questions ?</span>
        </a>
      </div>

      {/* Main Action Banners */}
      <section className="mt-5 grid grid-cols-1 gap-4 px-4 sm:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] sm:gap-5 sm:px-8">
        <button
          type="button"
          onClick={() => navigate('/learn-arabic')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-start rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
        >
          LEARN ARABIC
        </button>

        <button
          type="button"
          onClick={() => navigate('/qiraat')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-end rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-3.webp")' }}
        >
          QIRA&apos;AT
        </button>

        <button
          type="button"
          onClick={() => navigate('/thajweed')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-start rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
        >
          THAJWEED
        </button>
      </section>
    </AppShell>
  );
}
