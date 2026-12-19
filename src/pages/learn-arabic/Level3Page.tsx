import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LEVEL3_LETTERS, LEVEL3_SPECIAL_RULES } from '../../data/level3-data';
import { playLevel3Audio, stopLevel3Audio } from '../../lib/level3-audio';

const POSITION_LABELS = [
  ['initial', 'INITIAL', 'Start', 'The letter appears at the beginning of the word.', 'bg-[#dff5e7]'],
  ['medial', 'MEDIAL', 'Middle', 'The letter appears in the middle of the word.', 'bg-[#e4f1ff]'],
  ['final', 'FINAL', 'End', 'The letter appears at the end of the word.', 'bg-[#ffe3e1]']
] as const;

export function Level3Page() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = Number.parseInt(searchParams.get('letter') ?? '0', 10);
  const initialIndex =
    Number.isInteger(requested) && requested >= 0 && requested < LEVEL3_LETTERS.length
      ? requested
      : 0;

  const [index, setIndex] = useState(initialIndex);
  const [audioErrorIdx, setAudioErrorIdx] = useState<number | null>(null);

  useEffect(() => {
    setSearchParams({ letter: String(index) }, { replace: true });
    setAudioErrorIdx(null);
  }, [index, setSearchParams]);

  useEffect(() => {
    return () => stopLevel3Audio();
  }, []);

  const letter = LEVEL3_LETTERS[index];
  const specialRule = LEVEL3_SPECIAL_RULES[letter.name];

  const handlePlayWord = (word: string, formIdx: number) => {
    setAudioErrorIdx(null);
    playLevel3Audio(word).catch(() => {
      setAudioErrorIdx(formIdx);
    });
  };

  return (
    <div className="min-h-dvh w-full bg-[#f4f5f8] pb-10 text-[#1f2937]">
      <div className="mx-auto w-full max-w-[960px] px-3 sm:px-5">
        <header className="relative -mx-3 mb-6 bg-gradient-to-br from-[#174f82] to-[#236b9e] px-16 py-5 text-center text-white shadow-[0_8px_24px_rgba(20,48,92,0.16)] sm:-mx-5 sm:px-20">
          <button
            type="button"
            onClick={() => {
              stopLevel3Audio();
              navigate('/learn-arabic');
            }}
            aria-label="Back to Learn Arabic"
            className="absolute left-4 top-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full border-0 bg-white text-[#174f82] shadow-md sm:left-5 sm:h-12 sm:w-12"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6 sm:h-7 sm:w-7"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="m-0 text-xl font-extrabold sm:text-[27px]">
            Level 3: Connected Letters
          </h1>
          <p className="m-0 mt-1 text-sm font-semibold">
            {index + 1} / {LEVEL3_LETTERS.length}
          </p>
        </header>

        <main className="rounded-[20px] bg-white p-4 shadow-[0_10px_28px_rgba(20,48,92,0.13)] sm:p-6">
          <section className="mb-5 text-center">
            <div
              dir="rtl"
              className="text-[60px] leading-none text-[#174f82] sm:text-[70px]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              {letter.display}
            </div>
            <h2 className="m-0 mt-2 text-2xl font-bold">
              {letter.name} — {letter.ar}
            </h2>
            <p className="m-0 mt-1 text-sm text-[#6b7280]">
              See this letter at the beginning, middle, and end of a word.
            </p>
          </section>

          {/* 3 Position Cards (RTL visual order: Final | Medial | Initial) */}
          <section className="grid grid-cols-3 gap-2 sm:gap-4">
            {POSITION_LABELS.map(([className, title, subtitle, help, headerBg], formIndex) => {
              const word = letter.forms[formIndex];
              const orderClass =
                className === 'final'
                  ? 'order-1'
                  : className === 'medial'
                    ? 'order-2'
                    : 'order-3';

              return (
                <article
                  key={className}
                  className={`${orderClass} min-w-0 overflow-hidden rounded-2xl border-2 border-[#183b5d]`}
                >
                  <h3
                    className={`${headerBg} m-0 px-1 py-2 text-center text-[13px] font-bold sm:p-3 sm:text-lg`}
                  >
                    {title} <small className="text-[10px] font-medium sm:text-sm">({subtitle})</small>
                  </h3>
                  <div
                    dir="rtl"
                    className="grid min-h-[104px] place-items-center gap-2 px-1 py-2.5 sm:min-h-[142px] sm:px-3 sm:py-4"
                  >
                    <svg
                      viewBox="0 0 100 100"
                      role="img"
                      aria-label={word}
                      preserveAspectRatio="xMidYMid meet"
                      className="block h-[62px] w-full max-w-[190px] overflow-visible sm:h-[82px]"
                    >
                      <use
                        href={`${letter.svgSprite}#${className}`}
                        xlinkHref={`${letter.svgSprite}#${className}`}
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                      />
                    </svg>

                    <button
                      type="button"
                      onClick={() => handlePlayWord(word, formIndex)}
                      aria-label={`Play audio for ${word}`}
                      title="Play word audio"
                      className="grid h-[34px] w-[34px] cursor-pointer place-items-center rounded-full border-0 bg-[#eaf3ff] text-[#1e5d98] hover:bg-[#d4e8fb]"
                    >
                      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current" aria-hidden="true">
                        <path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.1-3.8v7.6a4.5 4.5 0 0 0 2.1-3.8zm0-8.5v2.1c2.9 1.2 5 4 5 7.4s-2.1 6.2-5 7.4v2.1c4.1-1.3 7-5.1 7-9.5s-2.9-8.2-7-9.5z" />
                      </svg>
                    </button>

                    {audioErrorIdx === formIndex && (
                      <span className="text-center text-[11px] text-[#e53935]">
                        Audio unavailable. Please try again.
                      </span>
                    )}
                  </div>
                  <p className="m-0 px-1 pb-2.5 text-center text-[10px] leading-snug text-[#6b7280] sm:px-3 sm:pb-3.5 sm:text-xs">
                    {help}
                  </p>
                </article>
              );
            })}
          </section>

          {/* Special Rules (Alif/Hamza, Ta/Taa Marbuta, Ha/Final Ha) */}
          {specialRule && (
            <section className="mt-5 overflow-hidden rounded-2xl border-2 border-[#d8e6f3] p-4">
              <h3 className="m-0 mb-3 text-base font-bold text-[#174f82]">{specialRule.title}</h3>

              {specialRule.forms ? (
                <div dir="rtl" className="mb-3 grid grid-cols-5 gap-1 sm:gap-2.5">
                  {specialRule.forms.map((form) => (
                    <div
                      key={form.label}
                      className="grid justify-items-center gap-1 rounded-xl bg-[#f7f9fc] px-1 py-2 text-center"
                    >
                      <span
                        className="text-[34px] leading-tight text-[#174f82] sm:text-[42px]"
                        style={{ fontFamily: 'var(--font-arabic)' }}
                      >
                        {form.symbol}
                      </span>
                      <span dir="ltr" className="text-[9px] leading-tight text-[#6b7280] sm:text-[11px]">
                        {form.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div dir="rtl" className="mb-3 flex justify-center gap-4">
                  {specialRule.showSymbol !== false && specialRule.symbol && (
                    <span
                      className="text-5xl leading-tight text-[#174f82]"
                      style={{ fontFamily: 'var(--font-arabic)' }}
                    >
                      {specialRule.symbol}
                    </span>
                  )}
                  {specialRule.connectedSymbol && (
                    <span
                      className="text-5xl leading-tight text-[#174f82]"
                      style={{ fontFamily: 'var(--font-arabic)' }}
                    >
                      {specialRule.connectedSymbol}
                    </span>
                  )}
                </div>
              )}

              <p className="m-0 text-sm leading-relaxed text-[#1f2937]">
                {specialRule.explanation}
              </p>

              {specialRule.examples?.map((ex) => (
                <div key={ex.word} className="mt-3.5 rounded-xl bg-[#f7f9fc] p-3 text-center">
                  <svg
                    viewBox="0 0 100 100"
                    role="img"
                    aria-label={ex.word}
                    preserveAspectRatio="xMidYMid meet"
                    className="mx-auto block h-[82px] w-full max-w-[360px]"
                  >
                    <use
                      href={`${ex.svgSprite}#${ex.svgSymbol}`}
                      xlinkHref={`${ex.svgSprite}#${ex.svgSymbol}`}
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                    />
                  </svg>
                </div>
              ))}
            </section>
          )}

          <p className="mt-5 rounded-[14px] bg-[#f7f9fc] px-4 py-3 text-center text-[13px] leading-relaxed text-[#667085]">
            The red letter is the letter you selected. Some Arabic letters do not connect to the
            letter after them, so their normal shape remains visible.
          </p>

          <nav aria-label="Lesson navigation" className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
              className="cursor-pointer rounded-full border-0 bg-[#eaf3ff] px-5 py-2.5 text-sm font-bold text-[#1e5d98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={index === LEVEL3_LETTERS.length - 1}
              onClick={() => setIndex((prev) => Math.min(LEVEL3_LETTERS.length - 1, prev + 1))}
              className="cursor-pointer rounded-full border-0 bg-[#2d78b6] px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        </main>
      </div>
    </div>
  );
}
