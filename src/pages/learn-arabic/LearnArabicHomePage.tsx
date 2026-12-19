import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { ARABIC_LETTERS_28 } from '../../data/game-content';
import { LEVEL3_LETTERS } from '../../data/level3-data';

type PanelState = 'closed' | 'menu' | 'letters';

export function LearnArabicHomePage() {
  const navigate = useNavigate();
  const { isGuest } = useAuth();

  const [level1State, setLevel1State] = useState<PanelState>('closed');
  const [level2Open, setLevel2Open] = useState(false);
  const [level3State, setLevel3State] = useState<PanelState>('closed');

  const handleBack = () => {
    navigate(isGuest ? '/guest' : '/student');
  };

  return (
    <AppShell
      title="LEARN ARABIC"
      activeMenuKey="learn-arabic"
      showBackButton
      onBack={handleBack}
    >
      <div className="mx-auto flex w-full max-w-[900px] flex-col pb-8">
        {/* LEVEL 1: Plain Arabic Letters */}
        <div>
          <button
            type="button"
            onClick={() =>
              setLevel1State((prev) =>
                prev === 'closed' || prev === 'letters' ? 'menu' : 'closed'
              )
            }
            aria-expanded={level1State !== 'closed'}
            className="mx-4 mt-4 flex min-h-[110px] w-[calc(100%-32px)] cursor-pointer items-center rounded-[20px] border-0 bg-white p-5 text-left shadow-[0_10px_25px_rgba(10,26,92,0.18)] sm:mx-5 sm:mt-5 sm:min-h-[120px] sm:w-[calc(100%-40px)]"
          >
            <div
              className="flex h-[120px] w-full items-center gap-4 rounded-[20px] bg-[length:100%_100%] bg-center bg-no-repeat px-4"
              style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
            >
              <div className="flex-1">
                <p className="m-0 mb-0.5 text-[11px] font-bold tracking-[0.12em] text-slate-900">
                  LEVEL 1
                </p>
                <p className="m-0 text-[15px] font-semibold text-slate-900">Arabic Letters</p>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`shrink-0 text-black transition-transform duration-200 ${
                  level1State !== 'closed' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </button>

          {level1State === 'menu' && (
            <div className="mt-1 flex flex-col gap-3 px-5 pb-5 pt-4">
              <button
                type="button"
                onClick={() => setLevel1State('letters')}
                className="flex w-full cursor-pointer items-center justify-start rounded-2xl border border-white bg-white px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-[#87a6e7] shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-transform hover:-translate-y-0.5"
              >
                Learn Arabic Letters
              </button>
              <button
                type="button"
                onClick={() => navigate('/learn-arabic/game/level1')}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#b1bde5] bg-[#87a6e7] px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-white shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-all hover:-translate-y-0.5 hover:brightness-105"
              >
                <span>LEVEL 1 EXAM</span>
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em]">
                  <span>PLAY</span>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </button>
            </div>
          )}

          {level1State === 'letters' && (
            <div className="flex flex-col gap-3 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5 sm:pt-[18px]">
              {ARABIC_LETTERS_28.map((letter, index) => (
                <button
                  key={letter.enName}
                  type="button"
                  onClick={() => navigate(`/learn-arabic/tracing/plain?letter=${index}`)}
                  className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-slate-100 bg-white px-3.5 py-3 text-left shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)]"
                >
                  <div
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[26px] font-semibold text-[#12309e]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {letter.char}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="m-0 text-[15px] font-bold text-slate-800">{letter.enName}</h4>
                    <p className="m-0 mt-0.5 text-xs text-[#8a8a8a]">
                      Learn to recognize and write
                    </p>
                  </div>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 text-[#b8bfd6]"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* LEVEL 2: Harakat */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setLevel2Open((prev) => !prev)}
            aria-expanded={level2Open}
            className="mx-4 mt-4 flex min-h-[110px] w-[calc(100%-32px)] cursor-pointer items-center rounded-[20px] border-0 bg-white p-5 text-left shadow-[0_10px_25px_rgba(10,26,92,0.18)] sm:mx-5 sm:min-h-[120px] sm:w-[calc(100%-40px)]"
          >
            <div
              className="flex h-[120px] w-full items-center gap-4 rounded-[20px] bg-[length:100%_100%] bg-center bg-no-repeat px-4"
              style={{ backgroundImage: 'url("/images/Banner/banner-3-reverse.webp")' }}
            >
              <div className="flex-1">
                <p className="m-0 mb-0.5 text-[11px] font-bold tracking-[0.12em] text-slate-900">
                  LEVEL 2
                </p>
                <p className="m-0 text-[15px] font-semibold text-slate-900">
                  Arabic Letters ( Harakat )
                </p>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`shrink-0 text-black transition-transform duration-200 ${
                  level2Open ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </button>

          {level2Open && (
            <div className="mt-1 flex flex-col gap-3 px-5 pb-5 pt-4">
              <button
                type="button"
                onClick={() => navigate('/learn-arabic/level2')}
                className="flex w-full cursor-pointer items-center justify-start rounded-2xl border border-white bg-white px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-[#87a6e7] shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-transform hover:-translate-y-0.5"
              >
                Learn Arabic Letters [ with Harakat ]
              </button>
              <button
                type="button"
                onClick={() => navigate('/learn-arabic/game/level2')}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#b1bde5] bg-[#87a6e7] px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-white shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-all hover:-translate-y-0.5 hover:brightness-105"
              >
                <span>LEVEL 2 EXAM</span>
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em]">
                  <span>PLAY</span>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* LEVEL 3: Connected Letters */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() =>
              setLevel3State((prev) =>
                prev === 'closed' || prev === 'letters' ? 'menu' : 'closed'
              )
            }
            aria-expanded={level3State !== 'closed'}
            className="mx-4 mt-4 flex min-h-[110px] w-[calc(100%-32px)] cursor-pointer items-center rounded-[20px] border-0 bg-white p-5 text-left shadow-[0_10px_25px_rgba(10,26,92,0.18)] sm:mx-5 sm:min-h-[120px] sm:w-[calc(100%-40px)]"
          >
            <div
              className="flex h-[120px] w-full items-center gap-4 rounded-[20px] bg-[length:100%_100%] bg-center bg-no-repeat px-4"
              style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
            >
              <div className="flex-1">
                <p className="m-0 mb-0.5 text-[11px] font-bold tracking-[0.12em] text-slate-900">
                  LEVEL 3
                </p>
                <p className="m-0 text-[15px] font-semibold text-slate-900">
                  Arabic Letters ( Connected )
                </p>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`shrink-0 text-black transition-transform duration-200 ${
                  level3State !== 'closed' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </button>

          {level3State === 'menu' && (
            <div className="mt-1 flex flex-col gap-3 px-5 pb-5 pt-4">
              <button
                type="button"
                onClick={() => setLevel3State('letters')}
                className="flex w-full cursor-pointer items-center justify-start rounded-2xl border border-white bg-white px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-[#87a6e7] shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-transform hover:-translate-y-0.5"
              >
                Learn Connected Arabic Letters
              </button>
              <button
                type="button"
                onClick={() => navigate('/learn-arabic/game/level3')}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#b1bde5] bg-[#87a6e7] px-4 py-3.5 text-left text-base font-bold tracking-[0.04em] text-white shadow-[0_8px_18px_rgba(18,48,158,0.24)] transition-all hover:-translate-y-0.5 hover:brightness-105"
              >
                <span>LEVEL 3 EXAM</span>
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em]">
                  <span>PLAY</span>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </button>
            </div>
          )}

          {level3State === 'letters' && (
            <div className="flex flex-col gap-3 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5 sm:pt-[18px]">
              {LEVEL3_LETTERS.map((letter, index) => (
                <button
                  key={letter.name}
                  type="button"
                  onClick={() => navigate(`/learn-arabic/level3?letter=${index}`)}
                  className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-slate-100 bg-white px-3.5 py-3 text-left shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)]"
                >
                  <div
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[26px] font-semibold text-[#12309e]"
                    style={{ fontFamily: 'var(--font-arabic)' }}
                  >
                    {letter.display}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="m-0 text-[15px] font-bold text-slate-800">{letter.name}</h4>
                    <p className="m-0 mt-0.5 text-xs text-[#8a8a8a]">Learn connected forms</p>
                  </div>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 text-[#b8bfd6]"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
