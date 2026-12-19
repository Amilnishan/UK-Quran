import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

type Lang = 'ml' | 'en';

interface HarakatCardItem {
  mode: 'fathah' | 'kesrah' | 'dammah' | 'sukoon';
  symbol: string;
  title: string;
  ml: string;
  en: string;
}

const HARAKAT_CARDS: HarakatCardItem[] = [
  {
    mode: 'fathah',
    symbol: 'ـَ',
    title: 'Fat-hah',
    ml: "അറബി അക്ഷരത്തെ 'അ' എന്ന് ചലിപ്പിക്കാൻ ഉപയോഗിക്കുന്നു.",
    en: "Makes the Arabic letter sound like 'a'."
  },
  {
    mode: 'kesrah',
    symbol: 'ـِ',
    title: 'Kas-rah',
    ml: "അറബി അക്ഷരത്തെ 'ഇ' എന്ന് ചലിപ്പിക്കാൻ ഉപയോഗിക്കുന്നു.",
    en: "Makes the Arabic letter sound like 'i'."
  },
  {
    mode: 'dammah',
    symbol: 'ـُ',
    title: 'Damm-ah',
    ml: "അറബി അക്ഷരത്തെ 'ഉ' എന്ന് ചലിപ്പിക്കാൻ ഉപയോഗിക്കുന്നു.",
    en: "Makes the Arabic letter sound like 'u'."
  },
  {
    mode: 'sukoon',
    symbol: 'ـْ',
    title: 'Su-koon',
    ml: "അറബി അക്ഷരത്തെ 'അ്' എന്ന് ചലിപ്പിക്കാൻ ഉപയോഗിക്കുന്നു.",
    en: 'Stops the Arabic letter without adding a vowel sound.'
  }
];

export function Level2Page() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>('ml');

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'ml' ? 'en' : 'ml'));
  };

  return (
    <div className="min-h-dvh w-full bg-[#F4F5F7] pb-10">
      <header className="mx-auto flex max-w-[820px] items-center gap-3.5 px-5 pb-2 pt-[18px]">
        <button
          type="button"
          onClick={() => navigate('/learn-arabic')}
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

        <h1 className="m-0 text-lg font-bold tracking-[0.02em] text-[#5c4b37]">
          Letters with Harakat
        </h1>

        <button
          type="button"
          onClick={toggleLanguage}
          aria-label={lang === 'ml' ? 'Switch language to English' : 'Switch language to Malayalam'}
          className="ml-auto cursor-pointer rounded-lg border border-[#d8ddea] bg-white px-3 py-2 text-[13px] font-semibold text-[#252b78] hover:bg-slate-50"
        >
          {lang === 'ml' ? 'ENG' : 'MAL'}
        </button>
      </header>

      <main
        aria-label="Harakat lessons"
        className="mx-auto mt-3 flex max-w-[820px] flex-col gap-3 px-4 sm:px-5"
      >
        {/* Intro Card */}
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="m-0 mb-3 flex h-10 items-center justify-center rounded-[11px] bg-[#eaf0ff] text-center text-base font-extrabold text-[#4b4b4b]">
            {lang === 'ml' ? 'ഹറക്കത്തുകളെ കുറിച്ച് പഠിക്കാം' : 'Learn about Harakat'}
          </p>

          <div className="rounded-[11px] bg-[#eaf0ff] p-4">
            <p className="m-0 mb-3 text-sm font-semibold leading-relaxed text-[#4b4b4b]">
              {lang === 'ml'
                ? 'അറബി അക്ഷരങ്ങളെ അ, ഇ, ഉ, അം, അൻ, ഇൻ, ഉൻ എന്നിങ്ങനെ ചലിപ്പിക്കാൻ നമ്മൾ ഉപയോഗിക്കുന്ന ചിഹ്നങ്ങളാണ് നമ്മൾ ഇനി പഠിക്കുന്നത്.'
                : 'We are going to learn the symbols used to give Arabic letters the sounds a, i, u, am, an, in, and un.'}
            </p>
            <p
              dir="rtl"
              className="m-0 mb-3 overflow-hidden whitespace-nowrap rounded-[10px] bg-white text-center text-[clamp(24px,8vw,54px)] leading-relaxed text-[#4b4b4b]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              ـَــــــِــــــُــــــْــــــًــــــٍــــــٌ
            </p>
            <p
              dir="rtl"
              className="m-0 text-right leading-relaxed text-[#4b4b4b]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              بارك الله فيك
            </p>
          </div>
        </section>

        {/* Harakat Lesson Cards */}
        {HARAKAT_CARDS.map((card) => (
          <button
            key={card.mode}
            type="button"
            onClick={() => navigate(`/learn-arabic/level2/${card.mode}`)}
            className="flex min-h-[76px] w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-[#e1e5ef]/85 bg-white px-3.5 py-3 text-left shadow-[0_10px_24px_rgba(39,47,83,0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(39,47,83,0.16)]"
          >
            <span
              lang="ar"
              dir="rtl"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-[#eaf0ff] text-[34px] leading-none text-[#252b78]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              {card.symbol}
            </span>

            <span className="min-w-0 flex-1">
              <h2 className="m-0 text-[15px] font-bold leading-tight text-[#121212]">
                {card.title}
              </h2>
              <p className="m-0 mt-0.5 text-xs leading-snug text-[#858585]">
                {lang === 'ml' ? card.ml : card.en}
              </p>
            </span>

            <svg
              width="22"
              height="22"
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
