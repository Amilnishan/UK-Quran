import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LEVEL3_LETTERS } from '../../data/level3-data';
import { useSaveGameResult } from '../../hooks/useSaveGameResult';
import { playLevel3Audio, stopLevel3Audio } from '../../lib/level3-audio';

const ROUND_SIZES = [3, 6, 9, 12] as const;
const QUESTIONS_PER_ROUND = 7;
const MAX_LIVES = 5;
const POINTS_PER_QUESTION = 10;
const QUESTION_SECONDS = 10;

interface Level3QuizItem {
  letter: string;
  word: string;
}

const QUIZ_DATA: Level3QuizItem[] = LEVEL3_LETTERS.map(({ ar, gameWord }) => ({
  letter: ar,
  word: gameWord
}));
const MAX_SCORE = QUIZ_DATA.length * POINTS_PER_QUESTION; // 280

function shuffle<T>(values: readonly T[]): T[] {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function splitArabic(word: string): string[] {
  return Array.from(word).reduce<string[]>((parts, char) => {
    if (parts.length && /[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(char)) {
      parts[parts.length - 1] += char;
    } else {
      parts.push(char);
    }
    return parts;
  }, []);
}

export function GameLevel3Page() {
  const navigate = useNavigate();
  const saveGameResult = useSaveGameResult();

  const [phase, setPhase] = useState<'start' | 'playing' | 'end'>('start');
  const [score, setScore] = useState(0);
  const [livesLeft, setLivesLeft] = useState(MAX_LIVES);
  const [roundIndex, setRoundIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [target, setTarget] = useState<Level3QuizItem | null>(null);
  const [options, setOptions] = useState<Level3QuizItem[]>([]);
  const [locked, setLocked] = useState(false);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [wonGame, setWonGame] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ text: string; isError: boolean }>({
    text: '',
    isError: false
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const transitionRef = useRef<number | null>(null);
  const poolRef = useRef<Level3QuizItem[]>([]);
  const questionIdxRef = useRef(0);
  const roundIdxRef = useRef(0);
  const livesRef = useRef(MAX_LIVES);
  const scoreRef = useRef(0);
  const lockedRef = useRef(false);

  const ensureAudio = () => {
    if (!audioCtxRef.current) {
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) audioCtxRef.current = new Ctx();
      } catch {
        // ignore
      }
    } else if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  };

  const playTone = (freq: number, start: number, dur: number, type: OscillatorType, gainVal: number) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = 0;
    osc.connect(g);
    g.connect(ctx.destination);
    const t0 = ctx.currentTime + start;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (transitionRef.current !== null) {
      window.clearTimeout(transitionRef.current);
      transitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      stopLevel3Audio();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [clearTimers]);

  const finishGame = useCallback(
    async (won: boolean) => {
      clearTimers();
      stopLevel3Audio();
      lockedRef.current = true;
      setLocked(true);
      setWonGame(won);
      setPhase('end');
      setSaveStatus({ text: 'Saving result...', isError: false });
      const outcome = await saveGameResult('level3', scoreRef.current);
      if (outcome.skippedGuest) {
        setSaveStatus({ text: '', isError: false });
      } else {
        setSaveStatus({ text: outcome.message, isError: !outcome.saved });
      }
    },
    [clearTimers, saveGameResult]
  );

  const resolveQuestion = useCallback(
    (result: 'correct' | 'wrong' | 'timeout', word?: string) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      setLocked(true);
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (result === 'correct') {
        scoreRef.current += POINTS_PER_QUESTION;
        setScore(scoreRef.current);
        if (word) setSelectedWord(word);
        playTone(587, 0, 0.14, 'sine', 0.2);
        playTone(880, 0.11, 0.22, 'sine', 0.2);
        setFeedback({ text: 'Correct!', good: true });
      } else {
        livesRef.current -= 1;
        setLivesLeft(livesRef.current);
        if (result === 'timeout') {
          setFeedback({
            text: livesRef.current ? "Time's up!" : 'No lives left.',
            good: false
          });
        } else {
          if (word) setSelectedWord(word);
          playTone(320, 0, 0.16, 'sawtooth', 0.12);
          playTone(190, 0.1, 0.24, 'sawtooth', 0.12);
          setFeedback({
            text: livesRef.current ? 'Wrong answer.' : 'No lives left.',
            good: false
          });
        }
      }

      questionIdxRef.current += 1;

      if (livesRef.current <= 0) {
        transitionRef.current = window.setTimeout(() => void finishGame(false), 650);
      } else {
        transitionRef.current = window.setTimeout(() => {
          advanceRef.current();
        }, 650);
      }
    },
    [finishGame]
  );

  const presentQuestion = useCallback(
    (item: Level3QuizItem, rIdx: number) => {
      setTarget(item);
      setSelectedWord(null);
      setFeedback(null);
      lockedRef.current = false;
      setLocked(false);

      const decoys = shuffle(QUIZ_DATA.filter((d) => d.word !== item.word)).slice(
        0,
        ROUND_SIZES[rIdx] - 1
      );
      setOptions(shuffle([item, ...decoys]));

      playLevel3Audio(item.word).catch(() => {});

      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      setTimeLeft(QUESTION_SECONDS);
      let remaining = QUESTION_SECONDS;
      timerRef.current = window.setInterval(() => {
        if (lockedRef.current) return;
        remaining -= 1;
        setTimeLeft(remaining);
        if (remaining <= 0) {
          resolveQuestion('timeout');
        }
      }, 1000);
    },
    [resolveQuestion]
  );

  const advanceRef = useRef<() => void>(() => {});
  advanceRef.current = () => {
    clearTimers();
    if (livesRef.current <= 0) {
      void finishGame(false);
      return;
    }

    if (questionIdxRef.current >= poolRef.current.length) {
      if (roundIdxRef.current === ROUND_SIZES.length - 1) {
        void finishGame(true);
        return;
      }
      roundIdxRef.current += 1;
      setRoundIndex(roundIdxRef.current);
      questionIdxRef.current = 0;
      poolRef.current = shuffle(QUIZ_DATA).slice(
        roundIdxRef.current * QUESTIONS_PER_ROUND,
        (roundIdxRef.current + 1) * QUESTIONS_PER_ROUND
      );
    }

    const nextItem = poolRef.current[questionIdxRef.current];
    if (nextItem) {
      presentQuestion(nextItem, roundIdxRef.current);
    }
  };

  const startGame = () => {
    ensureAudio();
    clearTimers();
    scoreRef.current = 0;
    livesRef.current = MAX_LIVES;
    roundIdxRef.current = 0;
    questionIdxRef.current = 0;
    poolRef.current = shuffle(QUIZ_DATA).slice(0, QUESTIONS_PER_ROUND);

    setScore(0);
    setLivesLeft(MAX_LIVES);
    setRoundIndex(0);
    setSaveStatus({ text: '', isError: false });
    setPhase('playing');

    const first = poolRef.current[0];
    if (first) presentQuestion(first, 0);
  };

  const promptParts = useMemo(() => (target ? splitArabic(target.word) : []), [target]);

  return (
    <div
      className="min-h-dvh w-full pb-8 text-[#2a2b31]"
      style={{ background: 'linear-gradient(160deg, #fbfaf6, #f3f7fb)' }}
    >
      <div className="mx-auto min-h-dvh w-full max-w-[760px] px-2.5 sm:px-[18px]">
        <header
          className="relative -mx-2.5 mb-4 px-16 py-4 text-center text-white shadow-[0_8px_24px_rgba(20,48,92,0.16)] sm:-mx-[18px] sm:px-[76px] sm:py-[18px]"
          style={{ background: 'linear-gradient(135deg, #174f82, #246b9f)' }}
        >
          <button
            type="button"
            onClick={() => {
              stopLevel3Audio();
              clearTimers();
              navigate('/learn-arabic');
            }}
            aria-label="Back to Learn Arabic"
            className="absolute left-3 top-3.5 grid h-11 w-11 cursor-pointer place-items-center rounded-full border-0 bg-white text-[#174f82] sm:left-[18px] sm:top-[18px] sm:h-12 sm:w-12"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6 sm:h-[27px] sm:w-[27px]"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="m-0 text-xl font-extrabold sm:text-[28px]">
            Level 3: Connected Letters
          </h1>
        </header>

        {/* HUD */}
        {phase === 'playing' && (
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1" aria-label={`${livesLeft} lives remaining`}>
              {Array.from({ length: MAX_LIVES }, (_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`text-[25px] leading-none ${
                    i < livesLeft ? 'text-[#ff4d6d]' : 'text-[#e7e3da]'
                  }`}
                >
                  {i < livesLeft ? '♥' : '♡'}
                </span>
              ))}
            </div>
            <div className="rounded-full bg-white px-3 py-2 text-sm font-bold text-[#1e6fc2] shadow-[0_5px_16px_rgba(20,48,92,0.1)]">
              Round {roundIndex + 1} / {ROUND_SIZES.length}
            </div>
            <div className="rounded-full bg-white px-3 py-2 text-sm font-bold text-[#3d4b5d] shadow-[0_5px_16px_rgba(20,48,92,0.1)]">
              Time: {timeLeft}
            </div>
            <div className="rounded-full bg-white px-3 py-2 text-sm font-bold text-[#3d4b5d] shadow-[0_5px_16px_rgba(20,48,92,0.1)]">
              Score: {score}
            </div>
          </div>
        )}

        {/* Main Game Card */}
        <main className="min-h-[540px] rounded-[24px] bg-white p-4 shadow-[0_12px_30px_rgba(20,48,92,0.12)] sm:p-5">
          {phase === 'start' && (
            <section className="flex min-h-[420px] flex-col items-center justify-center text-center">
              <h2 className="m-0 mb-2 text-[26px] font-bold">Choose the connected word</h2>
              <p className="m-0 mb-5 max-w-[470px] leading-relaxed text-[#6b6d78]">
                First, see the letters separately, such as{' '}
                <strong
                  dir="rtl"
                  className="whitespace-nowrap"
                  style={{ fontFamily: 'var(--font-arabic)' }}
                >
                  أَ + كَ + لَ
                </strong>
                . Then choose the correctly connected Arabic word. You have 5 lives.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="cursor-pointer rounded-full border-0 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_9px_20px_rgba(30,111,194,0.25)]"
                style={{ background: 'linear-gradient(135deg, #2f8fe0, #1e6fc2)' }}
              >
                START GAME
              </button>
            </section>
          )}

          {phase === 'playing' && target && (
            <section>
              <div className="mb-3 mt-1 text-center">
                <p className="m-0 mb-2 text-[15px] font-bold text-[#6b6d78]">
                  Connect these letters
                </p>
                <div
                  dir="rtl"
                  className="flex min-h-[56px] flex-wrap items-center justify-center gap-2 text-[30px] leading-relaxed sm:text-[34px]"
                  style={{ fontFamily: 'var(--font-arabic)' }}
                >
                  {promptParts.map((part, idx) => (
                    <span key={`${part}-${idx}`} className="inline-flex items-center gap-2">
                      <span>{part}</span>
                      {idx < promptParts.length - 1 && (
                        <span className="font-sans text-[19px] font-extrabold text-[#a2a8b2]">
                          +
                        </span>
                      )}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playLevel3Audio(target.word).catch(() => {});
                  }}
                  aria-label="Replay word audio"
                  className="mt-2 cursor-pointer rounded-full border-0 bg-[#edf5fc] px-4 py-2 text-sm font-extrabold text-[#1e6fc2] hover:bg-[#dcecfb]"
                >
                  🔊 Replay word
                </button>
              </div>

              <div
                aria-live="polite"
                className={`mb-2 min-h-[28px] text-center text-[17px] font-extrabold ${
                  feedback?.good ? 'text-[#1fa35c]' : 'text-[#e9455a]'
                }`}
              >
                {feedback?.text ?? ''}
              </div>

              <div className="grid min-h-[285px] grid-cols-2 content-center gap-3 sm:grid-cols-3">
                {options.map((option) => {
                  const isSelected = selectedWord === option.word;
                  const isCorrect = option.word === target.word;
                  const stateClass =
                    locked && isSelected
                      ? isCorrect
                        ? 'border-[#1fa35c] bg-[#eaf8ef]'
                        : 'border-[#e9455a] bg-[#fff0ef]'
                      : 'border-[#e1e8f0] bg-[#f9fbfd] hover:-translate-y-0.5 hover:border-[#8cb9df]';

                  return (
                    <button
                      key={option.word}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (lockedRef.current) return;
                        resolveQuestion(
                          option.word === target.word ? 'correct' : 'wrong',
                          option.word
                        );
                      }}
                      className={`grid min-h-[88px] cursor-pointer place-items-center rounded-[18px] border-2 p-2.5 shadow-[0_4px_12px_rgba(20,48,92,0.06)] transition-all disabled:pointer-events-none ${stateClass}`}
                    >
                      <span
                        dir="rtl"
                        className="whitespace-nowrap text-[28px] leading-relaxed text-[#173c5d] sm:text-[34px]"
                        style={{ fontFamily: 'var(--font-arabic)' }}
                      >
                        {option.word}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {phase === 'end' && (
            <section className="flex min-h-[420px] flex-col items-center justify-center text-center">
              <h2 className="m-0 mb-2 text-[26px] font-bold">
                {wonGame
                  ? 'Excellent! You completed Level 3.'
                  : 'Keep practising — you can try again.'}
              </h2>
              <p className="m-0 mb-3 text-base text-[#6b6d78]">
                Your score: <strong>{score}</strong> / <span>{MAX_SCORE}</span>
              </p>
              {saveStatus.text && (
                <p
                  aria-live="polite"
                  className={`m-0 mb-3 text-sm font-semibold ${
                    saveStatus.isError ? 'text-[#e9455a]' : 'text-[#1fa35c]'
                  }`}
                >
                  {saveStatus.text}
                </p>
              )}
              <button
                type="button"
                onClick={startGame}
                className="cursor-pointer rounded-full border-0 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_9px_20px_rgba(30,111,194,0.25)]"
                style={{ background: 'linear-gradient(135deg, #2f8fe0, #1e6fc2)' }}
              >
                Replay Game
              </button>
              <button
                type="button"
                onClick={() => navigate('/learn-arabic')}
                className="mt-2.5 cursor-pointer rounded-full border-0 bg-[#edf5fc] px-6 py-3 text-sm font-extrabold text-[#1e6fc2]"
              >
                Back to Learn Arabic
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
