import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ARABIC_LETTERS_28 } from '../../data/game-content';

const HARAKAT_META: Record<
  'fathah' | 'kesrah' | 'dammah' | 'sukoon',
  { title: string; mark: string; intro: string }
> = {
  fathah: {
    title: 'Fat-hah',
    mark: '\u064e',
    intro: 'Choose a letter to practice writing with Fat-hah.'
  },
  kesrah: {
    title: 'Kas-rah',
    mark: '\u0650',
    intro: 'Choose a letter to practice writing with Kas-rah.'
  },
  dammah: {
    title: 'Damm-ah',
    mark: '\u064f',
    intro: 'Choose a letter to practice writing with Damm-ah.'
  },
  sukoon: {
    title: 'Su-koon',
    mark: '\u0652',
    intro: 'Choose a letter to practice writing with Su-koon.'
  }
};

export function HarakatLessonPage() {
  const navigate = useNavigate();
  const { mode } = useParams<{ mode: string }>();

  const normalizedMode = mode === 'kasrah' ? 'kesrah' : mode;
  const meta =
    normalizedMode && normalizedMode in HARAKAT_META
      ? HARAKAT_META[normalizedMode as keyof typeof HARAKAT_META]
      : null;

  if (!meta || !normalizedMode) {
    return <Navigate to="/learn-arabic/level2" replace />;
  }

  return (
    <div className="min-h-dvh w-full bg-[#F4F5F7] pb-10">
      <header className="mx-auto flex max-w-[820px] items-center gap-3.5 px-5 pb-2 pt-[18px]">
        <button
          type="button"
          onClick={() => navigate('/learn-arabic/level2')}
          title="Go Back"
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[#8E785C] hover:bg-[#8E785C]/10"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#8E785C"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        <h1 className="m-0 text-lg font-bold tracking-[0.02em] text-[#5c4b37]">{meta.title}</h1>
      </header>

      <p className="mx-auto max-w-[820px] px-5 pb-3.5 pt-3 text-sm text-[#858585]">{meta.intro}</p>

      <main className="mx-auto flex max-w-[820px] flex-col gap-3 px-4 sm:px-5">
        {ARABIC_LETTERS_28.map((letter, index) => (
          <button
            key={letter.enName}
            type="button"
            onClick={() => navigate(`/learn-arabic/tracing/${normalizedMode}?letter=${index}`)}
            className="flex min-h-[76px] w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-[#e1e5ef]/85 bg-white px-3.5 py-3 text-left shadow-[0_10px_24px_rgba(39,47,83,0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(39,47,83,0.16)]"
          >
            <span
              lang="ar"
              dir="rtl"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-[#eaf0ff] text-[26px] leading-none text-[#252b78]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              {letter.char}
              {meta.mark}
            </span>

            <span className="min-w-0 flex-1">
              <h2 className="m-0 text-[15px] font-bold leading-tight text-[#121212]">
                {letter.enName}
              </h2>
              <p className="m-0 mt-0.5 text-xs leading-snug text-[#858585]">
                Learn to recognize and write
              </p>
            </span>

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-[#c0c5d2]"
              aria-hidden="true"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        ))}
      </main>
    </div>
  );
}
