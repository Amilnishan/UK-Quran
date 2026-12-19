import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameItem, GameRound } from '../../data/game-content';
import { useSaveGameResult } from '../../hooks/useSaveGameResult';

const PALETTE = [
  '--palette-1', '--palette-2', '--palette-3', '--palette-4', '--palette-5',
  '--palette-6', '--palette-7', '--palette-8', '--palette-9', '--palette-10'
] as const;

const MAX_LIVES = 5;
const POINTS_PER_TILE = 10;
const FALL_SPEED_PX_PER_SEC = 42;

type GameState = 'start' | 'shuffle' | 'falling' | 'feedback' | 'gameover';

interface TileObj {
  ch: string;
  name: string;
  el: HTMLDivElement;
  baseLeft: number;
  baseTop: number;
  fallOffset: number;
  vy: number;
  grounded: boolean;
  timeAcc: number;
  speedX: number;
  speedY: number;
  ampX: number;
  ampY: number;
  phaseX: number;
  phaseY: number;
  rotSpeed: number;
  rotAmp: number;
  phaseR: number;
}

export interface FallingGameProps {
  levelKey: 'level1' | 'level2';
  badgeLabel: string;
  rounds: GameRound[];
  displayProp: 'ch' | 'name';
  speakTimes: number;
  computeColumns: (count: number) => number;
}

const ALPHABET_STRIP = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'
];

export function FallingGame({
  levelKey,
  badgeLabel,
  rounds,
  displayProp,
  speakTimes,
  computeColumns
}: FallingGameProps) {
  const navigate = useNavigate();
  const saveGameResult = useSaveGameResult();
  const saveRef = useRef(saveGameResult);
  saveRef.current = saveGameResult;

  const maxScore = useMemo(
    () => rounds.reduce((sum, r) => sum + r.targets.length, 0) * POINTS_PER_TILE,
    [rounds]
  );

  const previewWords = useMemo(() => {
    if (levelKey !== 'level2') return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const r of rounds) {
      for (const item of r.tiles) {
        if (out.length < 18 && !seen.has(item.name)) {
          seen.add(item.name);
          out.push(item.name.replace(/\s+/g, ''));
        }
      }
    }
    return out;
  }, [levelKey, rounds]);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const startScreenRef = useRef<HTMLDivElement | null>(null);
  const playWrapRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const promptWrapRef = useRef<HTMLDivElement | null>(null);
  const speakerBtnRef = useRef<HTMLButtonElement | null>(null);
  const promptLabelRef = useRef<HTMLDivElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const gameoverRef = useRef<HTMLDivElement | null>(null);

  const [livesUi, setLivesUi] = useState(MAX_LIVES);
  const [lostIdx, setLostIdx] = useState<number | null>(null);
  const [scoreUi, setScoreUi] = useState(0);
  const [gameoverTitle, setGameoverTitle] = useState('Game Over');
  const [saveStatus, setSaveStatus] = useState<{ text: string; isError: boolean }>({
    text: '',
    isError: false
  });

  const actionsRef = useRef<{
    start: () => void;
    replay: () => void;
    speakCurrent: () => void;
  } | null>(null);

  useEffect(() => {
    const board = boardRef.current;
    const startScreen = startScreenRef.current;
    const playWrap = playWrapRef.current;
    const hud = hudRef.current;
    const promptWrap = promptWrapRef.current;
    const speakerBtn = speakerBtnRef.current;
    const promptLabel = promptLabelRef.current;
    const feedback = feedbackRef.current;
    const gameoverScreen = gameoverRef.current;
    if (
      !board || !startScreen || !playWrap || !hud || !promptWrap ||
      !speakerBtn || !promptLabel || !feedback || !gameoverScreen
    ) {
      return;
    }

    let disposed = false;
    let rafId = 0;
    const timers: number[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!disposed) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let audioCtx: AudioContext | null = null;
    const audioBufferCache: Record<string, AudioBuffer> = {};
    const audioInflight: Record<string, Promise<AudioBuffer | null>> = {};

    const ensureAudio = () => {
      if (!audioCtx) {
        try {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (Ctx) audioCtx = new Ctx();
        } catch {
          // ignore
        }
      } else if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    };

    const decodeAudioUrl = (url: string): Promise<AudioBuffer | null> => {
      if (!url) return Promise.resolve(null);
      if (audioBufferCache[url]) return Promise.resolve(audioBufferCache[url]);
      if (url in audioInflight) return audioInflight[url];
      ensureAudio();
      if (!audioCtx || typeof audioCtx.decodeAudioData !== 'function') {
        return Promise.resolve(null);
      }
      const p = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((buf) => audioCtx!.decodeAudioData(buf))
        .then((decoded) => {
          audioBufferCache[url] = decoded;
          return decoded;
        })
        .catch(() => null)
        .finally(() => {
          delete audioInflight[url];
        });
      audioInflight[url] = p;
      return p;
    };

    const tone = (freq: number, start: number, dur: number, type: OscillatorType, gainVal: number) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = 0;
      osc.connect(g);
      g.connect(audioCtx.destination);
      const t0 = audioCtx.currentTime + start;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gainVal, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const playSuccess = () => {
      tone(587, 0, 0.14, 'sine', 0.2);
      tone(880, 0.11, 0.22, 'sine', 0.2);
    };
    const playFail = () => {
      tone(320, 0, 0.16, 'sawtooth', 0.12);
      tone(190, 0.1, 0.24, 'sawtooth', 0.12);
    };

    const speak = async (item: GameItem | null, onComplete?: () => void) => {
      if (disposed || !item || !item[displayProp] || !item.audio) {
        onComplete?.();
        return;
      }
      let completed = false;
      const finishAudio = () => {
        if (completed || disposed) return;
        completed = true;
        speakerBtn.classList.remove('speaking');
        onComplete?.();
      };

      ensureAudio();
      const buffer =
        audioBufferCache[item.audio] || (audioCtx ? await decodeAudioUrl(item.audio) : null);
      if (disposed) return;

      if (audioCtx && buffer) {
        try {
          if (audioCtx.state === 'suspended') await audioCtx.resume();
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          src.connect(audioCtx.destination);
          speakerBtn.classList.add('speaking');
          src.onended = finishAudio;
          src.start(0);
          return;
        } catch {
          speakerBtn.classList.remove('speaking');
        }
      }

      const audio = new Audio(item.audio);
      audio.preload = 'auto';
      audio.onplay = () => speakerBtn.classList.add('speaking');
      audio.onended = finishAudio;
      audio.onerror = finishAudio;
      audio.play().catch(finishAudio);
    };

    const speakPrompt = (item: GameItem, times: number, onComplete: () => void) => {
      if (times <= 1) {
        void speak(item, onComplete);
        return;
      }
      void speak(item, () => {
        schedule(() => speakPrompt(item, times - 1, onComplete), 1000);
      });
    };

    let state: GameState = 'start';
    let currentRoundIndex = 0;
    let activeRoundLetters: GameItem[] = [];
    let targetQueue: GameItem[] = [];
    let target: GameItem | null = null;
    let tiles: TileObj[] = [];
    let lives = MAX_LIVES;
    let score = 0;
    let lastTs = 0;
    let boardW = 0;
    let boardH = 0;
    let feedbackTimer = 0;

    const showFeedback = (text: string, good: boolean) => {
      feedback.textContent = text;
      feedback.className = `fg-feedback show ${good ? 'good' : 'bad'}`;
      window.clearTimeout(feedbackTimer);
      feedbackTimer = schedule(() => {
        feedback.className = 'fg-feedback';
      }, 850);
    };

    const hasVisibleTargetOnBoard = () =>
      Boolean(target && tiles.some((t) => t.ch === target!.ch && t.el.style.visibility !== 'hidden'));

    const loadRound = (roundIdx: number) => {
      const round = rounds[roundIdx];
      activeRoundLetters = round.tiles.slice();
      targetQueue = round.targets.slice();
    };

    const measureBoard = () => {
      const r = board.getBoundingClientRect();
      boardW = r.width;
      boardH = r.height;
    };

    const shuffleTiles = () => {
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
    };

    const layoutTiles = (withTransition: boolean) => {
      measureBoard();
      shuffleTiles();
      const cols = computeColumns(tiles.length);
      const rows = Math.ceil(tiles.length / cols);
      const cellW = boardW / cols;
      const gap = 12;
      const tileH = tiles.reduce((max, t) => Math.max(max, t.el.offsetHeight || 80), 0);
      const cellH = tileH + gap;
      const topPad = Math.max(4, (boardH - cellH * rows) / 2);

      tiles.forEach((t, i) => {
        if (withTransition) t.el.classList.add('repositioning');
        const col = i % cols;
        const row = Math.floor(i / cols);
        const w = t.el.offsetWidth || 80;
        const h = t.el.offsetHeight || 80;
        const cx = col * cellW + cellW / 2;
        const cy = topPad + row * cellH + cellH / 2;
        const left = Math.max(4, Math.min(boardW - w - 4, cx - w / 2));
        const top = Math.max(4, cy - h / 2);

        t.baseLeft = left;
        t.baseTop = top;
        t.fallOffset = 0;
        t.grounded = false;
        t.el.style.left = `${left}px`;
        t.el.style.top = `${top}px`;
        t.el.style.visibility = 'visible';
        t.el.style.opacity = '1';
        t.el.style.transform = 'translate(0,0) rotate(0deg)';
        t.el.classList.remove('dim', 'correct-pop', 'wrong-shake');
      });

      if (withTransition) {
        schedule(() => {
          tiles.forEach((t) => t.el.classList.remove('repositioning'));
        }, 900);
      }
    };

    const persistScore = async () => {
      setSaveStatus({ text: 'Saving result...', isError: false });
      const outcome = await saveRef.current(levelKey, score);
      if (disposed) return;
      if (outcome.skippedGuest) {
        setSaveStatus({ text: '', isError: false });
      } else {
        setSaveStatus({ text: outcome.message, isError: !outcome.saved });
      }
    };

    const gameOver = async () => {
      state = 'gameover';
      promptWrap.classList.remove('visible');
      setGameoverTitle('انتهت اللعبة');
      await persistScore();
      schedule(() => gameoverScreen.classList.add('visible'), 2000);
    };

    const winGame = async () => {
      state = 'gameover';
      promptWrap.classList.remove('visible');
      setGameoverTitle('أحسنت! فزت');
      await persistScore();
      schedule(() => gameoverScreen.classList.add('visible'), 700);
    };

    const loseLifeCore = () => {
      lives = Math.max(0, lives - 1);
      setLostIdx(lives);
      schedule(() => {
        setLostIdx(null);
        setLivesUi(lives);
      }, 480);
    };

    const afterLifeLoss = () => {
      if (lives <= 0) void gameOver();
      else nextRound();
    };

    const handleMissed = () => {
      if (state !== 'falling') return;
      state = 'feedback';
      loseLifeCore();
      playFail();
      if (hasVisibleTargetOnBoard()) void speak(target);
      showFeedback('لقد فاتك الحرف!', false);
      schedule(afterLifeLoss, 2000);
    };

    const onTileTap = (t: TileObj) => {
      if (state !== 'falling' || !target) return;
      ensureAudio();

      if (t.ch === target.ch) {
        state = 'feedback';
        score += POINTS_PER_TILE;
        setScoreUi(score);
        playSuccess();
        t.el.classList.add('correct-pop');
        tiles.forEach((o) => {
          if (o !== t) o.el.classList.add('dim');
        });
        t.el.style.visibility = 'visible';
        t.el.style.opacity = '1';
        showFeedback('أحسنت! ✨', true);
        schedule(() => {
          tiles.forEach((o) => {
            if (o !== t) o.el.classList.remove('dim');
          });
          t.el.classList.remove('correct-pop');
          nextRound();
        }, 2000);
      } else {
        state = 'feedback';
        loseLifeCore();
        playFail();
        t.el.classList.add('wrong-shake');
        showFeedback('حاول مرة أخرى', false);
        schedule(afterLifeLoss, 2000);
      }
    };

    const buildTiles = (letterSet?: GameItem[]) => {
      const set = letterSet || rounds[0].tiles;
      const motionScale =
        set.length >= 28 ? 0.72 : set.length >= 21 ? 0.8 : set.length >= 14 ? 0.9 : 1;

      board.innerHTML = '';
      tiles = set.map((item, i) => {
        const el = document.createElement('div');
        el.className = 'fg-tile';
        el.textContent = item[displayProp];
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', item.name);
        el.style.setProperty('--tile-color', `var(${PALETTE[i % PALETTE.length]})`);
        board.appendChild(el);

        const t: TileObj = {
          ch: item.ch,
          name: item.name,
          el,
          baseLeft: 0,
          baseTop: 0,
          fallOffset: 0,
          vy: 0,
          grounded: false,
          timeAcc: Math.random() * 10,
          speedX: 0.5 + Math.random() * 0.4,
          speedY: 0.4 + Math.random() * 0.4,
          ampX: reduceMotion ? 4 : (10 + Math.random() * 10) * motionScale,
          ampY: reduceMotion ? 3 : (6 + Math.random() * 8) * motionScale,
          phaseX: Math.random() * 6.28,
          phaseY: Math.random() * 6.28,
          rotSpeed: 0.3 + Math.random() * 0.3,
          rotAmp: reduceMotion ? 2 : (5 + Math.random() * 5) * motionScale,
          phaseR: Math.random() * 6.28
        };

        el.addEventListener('click', () => onTileTap(t));
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            onTileTap(t);
          }
        });
        return t;
      });
    };

    const advanceRound = () => {
      if (currentRoundIndex >= rounds.length - 1) {
        void winGame();
        return;
      }
      currentRoundIndex += 1;
      loadRound(currentRoundIndex);
      state = 'shuffle';
      promptWrap.classList.remove('visible');
      buildTiles(activeRoundLetters);
      layoutTiles(true);
      schedule(startRound, 2000);
    };

    const completeRound = () => {
      state = 'feedback';
      promptWrap.classList.remove('visible');
      const n = currentRoundIndex + 1;
      const msg =
        n === 1
          ? '1st round completed'
          : n === 2
            ? '2nd round completed'
            : n === 3
              ? '3rd round completed'
              : '4th round completed';
      showFeedback(msg, true);
      schedule(() => {
        if (currentRoundIndex >= rounds.length - 1) void winGame();
        else advanceRound();
      }, 1800);
    };

    const nextRound = () => {
      state = 'shuffle';
      promptWrap.classList.remove('visible');
      activeRoundLetters = rounds[currentRoundIndex].tiles.slice();
      buildTiles(activeRoundLetters);
      layoutTiles(true);
      schedule(startRound, 900);
    };

    const startRound = () => {
      if (state === 'gameover') return;
      if (!targetQueue.length) {
        completeRound();
        return;
      }

      target = targetQueue.shift() ?? null;
      if (!target) return;

      promptLabel.textContent = target[displayProp];
      void decodeAudioUrl(target.audio);
      if (targetQueue[0]) void decodeAudioUrl(targetQueue[0].audio);

      tiles.forEach((t) => {
        t.vy = FALL_SPEED_PX_PER_SEC;
        t.fallOffset = 0;
        t.grounded = false;
      });

      state = 'shuffle';
      promptWrap.classList.add('visible');

      if (hasVisibleTargetOnBoard()) {
        speakPrompt(target, speakTimes, () => {
          if (state !== 'gameover') state = 'falling';
        });
      } else {
        state = 'falling';
      }
    };

    const loop = (ts: number) => {
      if (disposed) return;
      const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0;
      lastTs = ts;

      tiles.forEach((t) => {
        t.timeAcc += dt;
        const swayX = Math.sin(t.timeAcc * t.speedX + t.phaseX) * t.ampX;
        const swayY = Math.cos(t.timeAcc * t.speedY + t.phaseY) * t.ampY * 0.5;
        const rot = Math.sin(t.timeAcc * t.rotSpeed + t.phaseR) * t.rotAmp;

        if (state === 'falling' && !t.grounded) {
          t.fallOffset += t.vy * dt;
          if (t.baseTop + t.fallOffset >= boardH) {
            t.grounded = true;
            t.el.style.visibility = 'hidden';
            if (target && t.ch === target.ch) handleMissed();
          }
        }

        t.el.style.transform = `translate3d(${swayX.toFixed(1)}px,${(swayY + t.fallOffset).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
      });

      rafId = window.requestAnimationFrame(loop);
    };

    actionsRef.current = {
      start: () => {
        ensureAudio();
        lives = MAX_LIVES;
        score = 0;
        currentRoundIndex = 0;
        setLivesUi(MAX_LIVES);
        setLostIdx(null);
        setScoreUi(0);
        setSaveStatus({ text: '', isError: false });
        setGameoverTitle('انتهت اللعبة');

        loadRound(currentRoundIndex);
        startScreen.style.display = 'none';
        board.style.display = 'block';
        playWrap.style.display = 'none';
        hud.classList.add('visible');
        gameoverScreen.classList.remove('visible');

        buildTiles(activeRoundLetters);
        state = 'shuffle';
        layoutTiles(true);
        schedule(startRound, 2000);
      },
      replay: () => {
        state = 'start';
        gameoverScreen.classList.remove('visible');
        hud.classList.remove('visible');
        startScreen.style.display = 'flex';
        board.style.display = 'none';
        playWrap.style.display = 'flex';
        targetQueue = [];
        activeRoundLetters = [];
        target = null;
        layoutTiles(false);
      },
      speakCurrent: () => {
        if (target && hasVisibleTargetOnBoard() && (state === 'falling' || state === 'feedback')) {
          ensureAudio();
          void speak(target);
        }
      }
    };

    const handleResize = () => {
      if (state === 'start' || state === 'gameover') layoutTiles(false);
    };
    window.addEventListener('resize', handleResize);

    buildTiles();
    rafId = window.requestAnimationFrame((ts) => {
      layoutTiles(false);
      lastTs = ts;
      rafId = window.requestAnimationFrame(loop);
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', handleResize);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }, [levelKey, rounds, displayProp, speakTimes, computeColumns]);

  const grade = scoreUi / maxScore >= 0.8 ? 'Excellent' : scoreUi / maxScore >= 0.5 ? 'Good' : 'Try Again';

  return (
    <div dir="rtl" className={`fg-root ${levelKey === 'level2' ? 'fg-level-2' : ''}`}>
      <div
        className="fg-blob"
        style={{
          width: '38vmax',
          height: '38vmax',
          top: '-14vmax',
          left: '-10vmax',
          background: 'radial-gradient(circle, #DCEBFB, transparent 70%)'
        }}
      />
      <div
        className="fg-blob"
        style={{
          width: '32vmax',
          height: '32vmax',
          bottom: '-12vmax',
          right: '-8vmax',
          background: 'radial-gradient(circle, #FCE7EE, transparent 70%)'
        }}
      />
      <div
        className="fg-blob"
        style={{
          width: '26vmax',
          height: '26vmax',
          bottom: '20vh',
          left: '-6vmax',
          background: 'radial-gradient(circle, #FFF4DA, transparent 70%)'
        }}
      />

      {/* Back to Learn Arabic button */}
      <button
        type="button"
        onClick={() => navigate('/learn-arabic')}
        aria-label="Back to Learn Arabic"
        className="fixed left-3 top-3 z-20 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/60 bg-white/85 text-[#174f82] shadow-md backdrop-blur-sm hover:bg-white"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
      </button>

      {/* HUD */}
      <div ref={hudRef} className="fg-hud">
        <div className="flex gap-1.5" aria-live="polite">
          {Array.from({ length: MAX_LIVES }, (_, i) => {
            const filled = i < livesUi;
            return (
              <svg
                key={i}
                viewBox="0 0 24 24"
                className={`fg-heart ${lostIdx === i ? 'lost' : ''}`}
                aria-hidden="true"
              >
                <path
                  d="M12 21s-7.2-4.6-9.7-9C.5 8.6 2 5 5.4 5c2 0 3.4 1.2 4.6 2.7C11.2 6.2 12.6 5 14.6 5 18 5 19.5 8.6 21.7 12c-2.5 4.4-9.7 9-9.7 9z"
                  fill={filled ? '#FF4D6D' : 'none'}
                  stroke={filled ? 'none' : '#D8D3C8'}
                  strokeWidth="1.6"
                />
              </svg>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-white py-1.5 pl-2.5 pr-3.5 text-base font-bold text-[#2A2B31] shadow-[0_4px_14px_rgba(0,0,0,0.08)]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
            <path
              d="M12 2l2.9 6.6L22 9.3l-5 4.9 1.2 7L12 17.8 5.8 21.2 7 14.2 2 9.3l7.1-.7L12 2z"
              fill="#F2A705"
            />
          </svg>
          <span>{scoreUi}</span>
        </div>
      </div>

      {/* Prompt Speaker */}
      <div ref={promptWrapRef} className="fg-prompt-wrap">
        <div
          ref={promptLabelRef}
          aria-live="polite"
          className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#6B6D78] shadow-[0_3px_10px_rgba(0,0,0,0.06)]"
        />
        <button
          ref={speakerBtnRef}
          type="button"
          onClick={() => actionsRef.current?.speakCurrent()}
          aria-label="Play the sound again"
          className="fg-speaker flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-0 shadow-[0_8px_18px_rgba(47,143,224,0.4)]"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #5FB0F5, #2F8FE0 55%, #1E6FC2 100%)'
          }}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="#fff" />
            <path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M19 6a9 9 0 0 1 0 12"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              opacity=".7"
            />
          </svg>
        </button>
      </div>

      <div ref={feedbackRef} role="status" className="fg-feedback" />
      <div ref={boardRef} className="fg-board" />

      {/* Start Screen */}
      <div
        ref={startScreenRef}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-start px-[18px] pb-[7vh] pt-[6vh] text-center"
        style={{
          background:
            'linear-gradient(180deg, rgba(5,13,22,.12), rgba(7,15,23,.18) 44%, rgba(11,17,25,.24))'
        }}
      >
        <div
          className="relative z-10 w-[min(820px,calc(100vw-28px))] rounded-[32px] border border-white/40 px-6 pb-4 pt-5 shadow-[0_28px_60px_rgba(7,18,28,0.28)] backdrop-blur-xl"
          style={{
            background:
              'linear-gradient(150deg, rgba(17,28,39,.62), rgba(77,122,155,.18) 32%, rgba(17,28,39,.54))'
          }}
        >
          <div className="mb-2.5 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.22em] text-white/90">
            {badgeLabel}
          </div>

          {levelKey === 'level1' ? (
            <div dir="rtl" className="flex flex-wrap justify-center gap-2.5 p-2">
              {ALPHABET_STRIP.map((ch) => (
                <span
                  key={ch}
                  className="grid h-[42px] w-[42px] place-items-center rounded-[14px] border border-white/15 bg-white/15 text-2xl font-extrabold text-white shadow-md"
                >
                  {ch}
                </span>
              ))}
            </div>
          ) : (
            <div dir="rtl" className="grid grid-cols-3 gap-2 p-2 sm:grid-cols-4 sm:gap-2.5">
              {previewWords.map((word) => (
                <span
                  key={word}
                  className="grid min-h-[42px] place-items-center whitespace-nowrap rounded-[14px] border border-white/15 bg-white/15 px-1.5 py-1 text-sm font-extrabold text-white shadow-md sm:text-lg"
                >
                  {word}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Start Button */}
      <div
        ref={playWrapRef}
        className="absolute bottom-[max(4vh,12px)] left-1/2 z-[5] flex -translate-x-1/2 items-center"
      >
        <button
          type="button"
          onClick={() => actionsRef.current?.start()}
          aria-label="Start game"
          className="relative flex min-h-[64px] w-[min(330px,calc(100vw-64px))] cursor-pointer items-center justify-between gap-3 rounded-[22px] border border-white/80 px-3.5 py-3 text-xl font-extrabold tracking-wider text-white shadow-[0_14px_28px_rgba(9,20,34,0.35)] transition-transform hover:-translate-y-1"
          style={{
            background:
              'linear-gradient(135deg, #102843 0%, #12365d 26%, #1a4d79 52%, #2c7ad3 100%)'
          }}
        >
          <span className="flex-1 text-center">START GAME</span>
          <span className="grid h-[46px] w-[46px] place-items-center rounded-2xl bg-white/95 text-[#1a4477]">
            <svg viewBox="0 0 24 24" className="ml-0.5 h-[18px] w-[18px]" fill="currentColor">
              <path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.1 6.2a1.1 1.1 0 0 1 0 1.8l-9.1 6.2c-.7.5-1.6-.1-1.6-.9V5.8z" />
            </svg>
          </span>
        </button>
      </div>

      {/* Game Over Screen */}
      <div ref={gameoverRef} className="fg-gameover">
        <h2 className="m-0 mb-1 text-[clamp(1.8rem,6vw,2.6rem)] font-extrabold text-[#2A2B31]">
          {gameoverTitle}
        </h2>
        <p className="m-0 mb-3 text-lg font-bold text-[#1E6FC2]">
          Score: <b className="text-2xl">{scoreUi}</b> / <b className="text-2xl">{maxScore}</b>
        </p>
        <p className="m-0 mb-4 text-2xl font-extrabold text-[#1FA35C]">{grade}</p>
        {saveStatus.text && (
          <p
            aria-live="polite"
            className={`m-0 mb-3 text-sm font-semibold ${
              saveStatus.isError ? 'text-[#E9455A]' : 'text-[#1FA35C]'
            }`}
          >
            {saveStatus.text}
          </p>
        )}
        <button
          type="button"
          onClick={() => actionsRef.current?.replay()}
          className="flex cursor-pointer items-center gap-2.5 rounded-full border-0 px-7 py-3.5 text-lg font-bold text-white shadow-[0_10px_22px_rgba(47,143,224,0.4)]"
          style={{ background: 'linear-gradient(135deg, #5FB0F5, #1E6FC2)' }}
        >
          <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" aria-hidden="true">
            <path
              d="M4 12a8 8 0 1 1 2.6 5.9"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M4 17v-5h5"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Replay Game
        </button>
        <button
          type="button"
          onClick={() => navigate('/learn-arabic')}
          className="mt-3 cursor-pointer rounded-full border border-[#1E6FC2]/35 bg-white px-6 py-2.5 text-base font-bold text-[#1E6FC2]"
        >
          Back to Learn Arabic
        </button>
      </div>
    </div>
  );
}
