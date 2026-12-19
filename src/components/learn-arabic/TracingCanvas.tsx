import { useEffect, useMemo, useRef, useState } from 'react';
import { getTracingLetters, type Point2D, type TracingMode } from '../../lib/tracing-strokes';

const MODE_SETTINGS: Record<
  TracingMode,
  { streakTarget: number; markChar: string; audioFolder: string; hasReferenceChar: boolean }
> = {
  plain: {
    streakTarget: 5,
    markChar: '',
    audioFolder: '/audios/arabic-letters/',
    hasReferenceChar: false
  },
  fathah: {
    streakTarget: 2,
    markChar: '\u064e',
    audioFolder: '/audios/letter-with-fathah/',
    hasReferenceChar: false
  },
  kesrah: {
    streakTarget: 2,
    markChar: '\u0650',
    audioFolder: '/audios/letter-with-kesrah/',
    hasReferenceChar: false
  },
  dammah: {
    streakTarget: 2,
    markChar: '\u064f',
    audioFolder: '/audios/letter-with-dammah/',
    hasReferenceChar: false
  },
  sukoon: {
    streakTarget: 2,
    markChar: '\u0652',
    audioFolder: '/audios/letter-with-sukoon/',
    hasReferenceChar: true
  }
};

const AUDIO_LETTERS_ORDER = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي'
];

const TOUCH_RADIUS = 18;
const STRAY_THRESHOLD = 26;
const DIACRITIC_TOUCH_RADIUS = 18;
const RESAMPLE_POINTS = 40;
const AVG_DEVIATION_LIMIT = 14;
const MAX_DEVIATION_LIMIT = 22;

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function minDistToSets(p: Point2D, sets: Point2D[][]): number {
  let best = Infinity;
  sets.forEach((dots) => {
    dots.forEach((g) => {
      const d = dist(p, g);
      if (d < best) best = d;
    });
  });
  return best;
}

function strokeIsNearGuide(stroke: Point2D[], guide: Point2D[]): boolean {
  return stroke.some((p) => minDistToSets(p, [guide]) <= STRAY_THRESHOLD);
}

function strokeDirectionOk(stroke: Point2D[], guide: Point2D[]): boolean {
  if (!stroke || stroke.length < 2) return false;
  return (
    dist(stroke[0], guide[0]) <= TOUCH_RADIUS * 2 &&
    dist(stroke[stroke.length - 1], guide[guide.length - 1]) <= TOUCH_RADIUS * 2
  );
}

function strokeLength(points: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += dist(points[i - 1], points[i]);
  return len;
}

function resamplePath(points: Point2D[], n: number): Point2D[] {
  if (points.length === 0) return [];
  if (points.length === 1) return new Array<Point2D>(n).fill(points[0]);
  const total = strokeLength(points);
  if (total === 0) return new Array<Point2D>(n).fill(points[0]);

  const step = total / (n - 1);
  const result: Point2D[] = [points[0]];
  let accumulated = 0;
  let i = 1;
  let prev = points[0];

  while (result.length < n && i < points.length) {
    const segLen = dist(prev, points[i]);
    if (accumulated + segLen >= step) {
      const remain = step - accumulated;
      const t = segLen === 0 ? 0 : remain / segLen;
      const newPt: Point2D = {
        x: prev.x + (points[i].x - prev.x) * t,
        y: prev.y + (points[i].y - prev.y) * t
      };
      result.push(newPt);
      prev = newPt;
      accumulated = 0;
    } else {
      accumulated += segLen;
      prev = points[i];
      i++;
    }
  }
  while (result.length < n) result.push(points[points.length - 1]);
  return result;
}

function boundingBoxOf(points: Point2D[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys)
  };
}

function normalizeToBox(points: Point2D[], targetBox: ReturnType<typeof boundingBoxOf>): Point2D[] {
  const box = boundingBoxOf(points);
  const MIN_SPAN = 40;
  const w = Math.max(box.maxX - box.minX, MIN_SPAN);
  const h = Math.max(box.maxY - box.minY, MIN_SPAN);
  const targetW = Math.max(targetBox.maxX - targetBox.minX, MIN_SPAN);
  const targetH = Math.max(targetBox.maxY - targetBox.minY, MIN_SPAN);
  const scale = Math.min(targetW / w, targetH / h);
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  const targetCx = (targetBox.minX + targetBox.maxX) / 2;
  const targetCy = (targetBox.minY + targetBox.maxY) / 2;
  return points.map((p) => ({
    x: targetCx + (p.x - cx) * scale,
    y: targetCy + (p.y - cy) * scale
  }));
}

function pathDeviation(userPoints: Point2D[], guidePoints: Point2D[]) {
  const guideBox = boundingBoxOf(guidePoints);
  const rsUser = resamplePath(normalizeToBox(userPoints, guideBox), RESAMPLE_POINTS);
  const rsGuide = resamplePath(guidePoints, RESAMPLE_POINTS);
  let sumFwd = 0;
  let maxFwd = 0;
  let sumRev = 0;
  let maxRev = 0;
  for (let i = 0; i < RESAMPLE_POINTS; i++) {
    const dFwd = dist(rsUser[i], rsGuide[i]);
    sumFwd += dFwd;
    if (dFwd > maxFwd) maxFwd = dFwd;
    const dRev = dist(rsUser[i], rsGuide[RESAMPLE_POINTS - 1 - i]);
    sumRev += dRev;
    if (dRev > maxRev) maxRev = dRev;
  }
  const avgFwd = sumFwd / RESAMPLE_POINTS;
  const avgRev = sumRev / RESAMPLE_POINTS;
  return avgFwd <= avgRev ? { avg: avgFwd, max: maxFwd } : { avg: avgRev, max: maxRev };
}

function isCorrectDirection(order: number[]): boolean {
  if (order.length < 2) return true;
  let forward = 0;
  let backward = 0;
  for (let i = 1; i < order.length; i++) {
    if (order[i] > order[i - 1]) forward++;
    else if (order[i] < order[i - 1]) backward++;
  }
  const n = order.length;
  let sumDiffSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = order[i] - i;
    sumDiffSq += diff * diff;
  }
  const spearmanLike = 1 - (6 * sumDiffSq) / (n * (n * n - 1) || 1);
  return forward >= backward && spearmanLike > 0;
}

export interface TracingCanvasProps {
  mode: TracingMode;
  initialLetterIndex: number;
  onExit: () => void;
}

export function TracingCanvas({ mode, initialLetterIndex, onExit }: TracingCanvasProps) {
  const settings = MODE_SETTINGS[mode];
  const letters = useMemo(() => getTracingLetters(mode), [mode]);
  const letterAudioUrls = useMemo(() => {
    const map: Record<string, string> = {};
    AUDIO_LETTERS_ORDER.forEach((char, idx) => {
      map[char] = `${settings.audioFolder}${String(idx + 1).padStart(2, '0')}.mp3`;
    });
    return map;
  }, [settings.audioFolder]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioBuffersRef = useRef<Record<string, AudioBuffer>>({});
  const audioInflightRef = useRef<Record<string, Promise<AudioBuffer | null>>>({});
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);

  // Mutable engine refs to avoid React re-renders per pointermove frame
  const stateRef = useRef({
    currentIndex: Math.max(0, Math.min(letters.length - 1, initialLetterIndex)),
    continuousCorrect: 0,
    drawMode: 'tracing' as 'tracing' | 'blank',
    touchedGuide: [] as boolean[],
    touchedHarakat: [] as boolean[],
    touchedDiacritic: [] as boolean[],
    strokePoints: [] as Point2D[],
    allStrokes: [] as Point2D[][],
    currentStroke: [] as Point2D[],
    guideTouchOrder: [] as number[],
    diacriticStrokeViolation: false,
    isDrawing: false,
    locked: false,
    evalTimer: null as number | null,
    signalTimer: null as number | null
  });

  const [uiIndex, setUiIndex] = useState(() =>
    Math.max(0, Math.min(letters.length - 1, initialLetterIndex))
  );
  const [uiStreak, setUiStreak] = useState(0);
  const [uiDrawMode, setUiDrawMode] = useState<'tracing' | 'blank'>('tracing');
  const [uiSignal, setUiSignal] = useState<'none' | 'correct' | 'wrong'>('none');

  // Cleanup audio contexts, timers & buffers on unmount
  useEffect(() => {
    const st = stateRef.current;
    return () => {
      if (st.evalTimer !== null) window.clearTimeout(st.evalTimer);
      if (st.signalTimer !== null) window.clearTimeout(st.signalTimer);
      if (fallbackAudioRef.current) {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current = null;
      }
      audioBuffersRef.current = {};
      audioInflightRef.current = {};
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Main canvas & pointer listener effect
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const st = stateRef.current;
    st.currentIndex = Math.max(0, Math.min(letters.length - 1, initialLetterIndex));
    st.continuousCorrect = 0;
    st.drawMode = 'tracing';

    const ensureAudioContext = (): AudioContext | null => {
      if (!audioCtxRef.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        audioCtxRef.current = new Ctx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    };

    const decodeLetterAudio = (char: string): Promise<AudioBuffer | null> => {
      const url = letterAudioUrls[char];
      if (!url) return Promise.resolve(null);
      if (audioBuffersRef.current[char]) return Promise.resolve(audioBuffersRef.current[char]);
      if (char in audioInflightRef.current) return audioInflightRef.current[char];

      const audioCtx = ensureAudioContext();
      if (!audioCtx || typeof audioCtx.decodeAudioData !== 'function') {
        return Promise.resolve(null);
      }

      const promise = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((buf) => audioCtx.decodeAudioData(buf))
        .then((decoded) => {
          audioBuffersRef.current[char] = decoded;
          return decoded;
        })
        .catch(() => null)
        .finally(() => {
          delete audioInflightRef.current[char];
        });

      audioInflightRef.current[char] = promise;
      return promise;
    };

    const playLetterAudio = async () => {
      const letter = letters[st.currentIndex];
      if (!letter) return;
      const url = letterAudioUrls[letter.char];
      if (!url) return;

      const audioCtx = ensureAudioContext();
      const buffer =
        audioBuffersRef.current[letter.char] ||
        (audioCtx ? await decodeLetterAudio(letter.char) : null);

      if (audioCtx && buffer) {
        try {
          if (audioCtx.state === 'suspended') await audioCtx.resume();
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          src.connect(audioCtx.destination);
          src.start(0);
          return;
        } catch {
          // Fall through to HTMLAudioElement
        }
      }

      if (fallbackAudioRef.current) {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current.currentTime = 0;
      }
      const audio = new Audio(url);
      fallbackAudioRef.current = audio;
      audio.play().catch((err) => console.warn('Letter audio could not play:', err));
    };

    const playFail = () => {
      const audioCtx = ensureAudioContext();
      if (!audioCtx) return;
      const tone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const t0 = audioCtx.currentTime + start;
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(0.12, t0 + 0.01);
        gain.gain.linearRampToValueAtTime(0, t0 + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + duration);
      };
      tone(320, 0, 0.16);
      tone(190, 0.1, 0.24);
    };

    const drawDirectionArrows = (dots: Point2D[]) => {
      for (let i = 0; i < dots.length - 1; i += 5) {
        const a = dots[i];
        const b = dots[Math.min(i + 1, dots.length - 1)];
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0,51,153,0.35)';
        ctx.fill();
        ctx.restore();
      }
    };

    const redraw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const letter = letters[st.currentIndex];
      const harakatDots = letter.harakatGuideDots || [];

      if (st.drawMode !== 'tracing') {
        const start = letter.guideDots[0];
        const end = letter.guideDots[letter.guideDots.length - 1];
        if (start && end) {
          ctx.beginPath();
          ctx.arc(start.x, start.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#2fbf71';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(end.x, end.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#d13b3b';
          ctx.fill();

          letter.diacriticDots.forEach((p) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#f2b705';
            ctx.fill();
          });

          if (harakatDots.length > 0) {
            [harakatDots[0], harakatDots[harakatDots.length - 1]].forEach((p, idx) => {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
              ctx.fillStyle = idx === 0 ? '#1a56ff' : '#d13b3b';
              ctx.fill();
            });
          }
        }
      } else {
        letter.guideDots.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, i === 0 ? 7 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = i === 0 ? '#1a56ff' : st.touchedGuide[i] ? '#2fbf71' : '#c7cde0';
          ctx.fill();
        });
        drawDirectionArrows(letter.guideDots);

        letter.diacriticDots.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = st.touchedDiacritic[i] ? '#2fbf71' : '#7c86b8';
          ctx.fill();
        });

        if (harakatDots.length > 0) {
          harakatDots.forEach((p, i) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, i === 0 ? 6 : 4.5, 0, Math.PI * 2);
            ctx.fillStyle = i === 0 ? '#1a56ff' : st.touchedHarakat[i] ? '#2fbf71' : '#c7cde0';
            ctx.fill();
          });
          drawDirectionArrows(harakatDots);
        }
      }

      const strokes = st.allStrokes.concat(st.currentStroke.length ? [st.currentStroke] : []);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1a1a2e';
      ctx.fillStyle = '#1a1a2e';
      ctx.lineWidth = 6;
      strokes.forEach((stroke) => {
        if (stroke.length === 1) {
          ctx.beginPath();
          ctx.arc(stroke[0].x, stroke[0].y, 3, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        if (stroke.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      });
    };

    const resetAttempt = () => {
      const l = letters[st.currentIndex];
      st.touchedGuide = new Array<boolean>(l.guideDots.length).fill(false);
      st.touchedHarakat = new Array<boolean>((l.harakatGuideDots || []).length).fill(false);
      st.touchedDiacritic = new Array<boolean>(l.diacriticDots.length).fill(false);
      st.allStrokes = [];
      st.currentStroke = [];
      st.strokePoints = [];
      st.guideTouchOrder = [];
      st.diacriticStrokeViolation = false;
      if (st.evalTimer !== null) {
        window.clearTimeout(st.evalTimer);
        st.evalTimer = null;
      }
    };

    const loadLetter = (index: number, resetStreak: boolean) => {
      st.currentIndex = (index + letters.length) % letters.length;
      if (resetStreak) {
        st.continuousCorrect = 0;
        st.drawMode = 'tracing';
        setUiStreak(0);
        setUiDrawMode('tracing');
      }
      resetAttempt();
      setUiIndex(st.currentIndex);
      setUiSignal('none');
      redraw();
      const l = letters[st.currentIndex];
      void decodeLetterAudio(l.char);
      const next = letters[(st.currentIndex + 1) % letters.length];
      if (next) void decodeLetterAudio(next.char);
    };

    const toCanvasCoords = (clientX: number, clientY: number): Point2D => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
      };
    };

    const registerPoint = (p: Point2D) => {
      st.strokePoints.push(p);
      const l = letters[st.currentIndex];
      l.guideDots.forEach((g, i) => {
        if (!st.touchedGuide[i] && dist(p, g) <= TOUCH_RADIUS) {
          st.touchedGuide[i] = true;
          st.guideTouchOrder.push(i);
        }
      });
      (l.harakatGuideDots || []).forEach((g, i) => {
        if (!st.touchedHarakat[i] && dist(p, g) <= TOUCH_RADIUS) {
          st.touchedHarakat[i] = true;
        }
      });
      l.diacriticDots.forEach((g, i) => {
        if (!st.touchedDiacritic[i] && dist(p, g) <= DIACRITIC_TOUCH_RADIUS) {
          st.touchedDiacritic[i] = true;
        }
      });
    };

    const evaluateAttempt = () => {
      if (st.locked || st.strokePoints.length === 0) return;
      const l = letters[st.currentIndex];
      const harakatDots = l.harakatGuideDots || [];
      const hasHarakat = harakatDots.length > 0;
      const strokesForEval = st.allStrokes.concat(st.currentStroke.length ? [st.currentStroke] : []);

      let harakatStroke: Point2D[] | null = null;
      if (hasHarakat) {
        harakatStroke =
          strokesForEval.find((s) => {
            if (s.length < 2) return false;
            const dev = pathDeviation(s, harakatDots);
            const shapeMatch = dev.avg <= AVG_DEVIATION_LIMIT && dev.max <= MAX_DEVIATION_LIMIT;
            const nearMatch =
              st.drawMode === 'tracing'
                ? strokeDirectionOk(s, harakatDots)
                : strokeIsNearGuide(s, harakatDots);
            return shapeMatch && nearMatch;
          }) || null;
      }

      let harakatOk = true;
      if (hasHarakat && st.drawMode === 'tracing') {
        const harakatGuideComplete =
          st.touchedHarakat.length === harakatDots.length && st.touchedHarakat.every(Boolean);
        harakatOk = harakatGuideComplete && Boolean(harakatStroke);
      }

      const letterGuideComplete =
        !hasHarakat ||
        (st.touchedGuide.length === l.guideDots.length && st.touchedGuide.every(Boolean));
      const candidateStrokes =
        harakatStroke && (st.drawMode === 'tracing' || strokesForEval.length > 1)
          ? strokesForEval.filter((s) => s !== harakatStroke)
          : strokesForEval;

      let mainStroke: Point2D[] = candidateStrokes[0] || [];
      let mainStrokeLen = strokeLength(mainStroke);
      candidateStrokes.forEach((s) => {
        const len = strokeLength(s);
        if (len > mainStrokeLen) {
          mainStroke = s;
          mainStrokeLen = len;
        }
      });
      if (mainStroke.length < 2 && candidateStrokes.length > 0) {
        mainStroke = candidateStrokes.flat();
      }

      let shapeOk = true;
      let strayed = false;
      let correctDirection = true;

      if (l.subGuideDots) {
        const [bodyGuide, innerGuide] = l.subGuideDots;
        const matchesGuide = (stroke: Point2D[], guide: Point2D[]) => {
          if (!stroke || stroke.length < 2) return false;
          const d = pathDeviation(stroke, guide);
          const shapeMatch = d.avg <= AVG_DEVIATION_LIMIT && d.max <= MAX_DEVIATION_LIMIT;
          const nearMatch = st.drawMode !== 'tracing' || strokeIsNearGuide(stroke, guide);
          const dirMatch = st.drawMode !== 'tracing' || strokeDirectionOk(stroke, guide);
          return shapeMatch && nearMatch && dirMatch;
        };
        const bodyStroke = candidateStrokes.find((s) => matchesGuide(s, bodyGuide)) || null;
        const innerMatch =
          Boolean(bodyStroke) &&
          candidateStrokes.some((s) => s !== bodyStroke && matchesGuide(s, innerGuide));
        shapeOk = Boolean(bodyStroke) && innerMatch;
        strayed =
          st.drawMode === 'tracing'
            ? st.strokePoints.some(
                (p) =>
                  minDistToSets(p, [bodyGuide, innerGuide, l.diacriticDots, harakatDots]) >
                  STRAY_THRESHOLD
              )
            : false;
        correctDirection = shapeOk;
      } else if (l.guideDots.length > 1) {
        if (mainStroke.length < 2) {
          shapeOk = false;
        } else {
          const primary = pathDeviation(mainStroke, l.guideDots);
          const primaryShapeOk =
            primary.avg <= AVG_DEVIATION_LIMIT && primary.max <= MAX_DEVIATION_LIMIT;
          const primaryStrayed =
            st.drawMode === 'tracing'
              ? st.strokePoints.some(
                  (p) => minDistToSets(p, [l.guideDots, l.diacriticDots, harakatDots]) > STRAY_THRESHOLD
                )
              : false;
          const primaryDirection =
            st.drawMode === 'tracing' ? isCorrectDirection(st.guideTouchOrder) : true;
          const primaryOk = primaryShapeOk && !primaryStrayed && primaryDirection;

          if (primaryOk || !l.altGuideDots) {
            shapeOk = primaryShapeOk;
            strayed = primaryStrayed;
            correctDirection = primaryDirection;
          } else {
            const alt = pathDeviation(mainStroke, l.altGuideDots);
            shapeOk = alt.avg <= AVG_DEVIATION_LIMIT && alt.max <= MAX_DEVIATION_LIMIT;
            strayed =
              st.drawMode === 'tracing'
                ? st.strokePoints.some(
                    (p) =>
                      minDistToSets(p, [l.altGuideDots!, l.diacriticDots, harakatDots]) >
                      STRAY_THRESHOLD
                  )
                : false;
            correctDirection = true;
          }
        }
      }

      const allDiacriticTouched =
        st.touchedDiacritic.length === l.diacriticDots.length && st.touchedDiacritic.every(Boolean);
      const correct =
        shapeOk &&
        allDiacriticTouched &&
        !strayed &&
        correctDirection &&
        !st.diacriticStrokeViolation &&
        (st.drawMode !== 'tracing' || (letterGuideComplete && harakatOk));

      st.locked = true;
      setUiSignal(correct ? 'correct' : 'wrong');

      if (correct) {
        void playLetterAudio();
        st.continuousCorrect = Math.min(st.continuousCorrect + 1, settings.streakTarget);
      } else {
        playFail();
      }

      const completedFinalTest = correct && st.drawMode === 'blank';
      st.drawMode = st.continuousCorrect >= settings.streakTarget ? 'blank' : 'tracing';
      setUiStreak(st.continuousCorrect);

      if (st.signalTimer !== null) window.clearTimeout(st.signalTimer);
      st.signalTimer = window.setTimeout(() => {
        setUiSignal('none');
        st.locked = false;
        if (completedFinalTest) {
          loadLetter(st.currentIndex + 1, true);
          return;
        }
        resetAttempt();
        setUiDrawMode(st.drawMode);
        redraw();
      }, 3000);
    };

    const pointerDown = (e: PointerEvent) => {
      if (st.locked) return;
      ensureAudioContext();
      void decodeLetterAudio(letters[st.currentIndex]?.char);
      st.isDrawing = true;
      if (st.evalTimer !== null) {
        window.clearTimeout(st.evalTimer);
        st.evalTimer = null;
      }
      const pos = toCanvasCoords(e.clientX, e.clientY);
      st.currentStroke = [pos];
      registerPoint(pos);
      redraw();
      e.preventDefault();
    };

    const pointerMove = (e: PointerEvent) => {
      if (!st.isDrawing || st.locked) return;
      const pos = toCanvasCoords(e.clientX, e.clientY);
      st.currentStroke.push(pos);
      registerPoint(pos);
      redraw();
      e.preventDefault();
    };

    const pointerUp = () => {
      if (!st.isDrawing) return;
      st.isDrawing = false;
      if (st.currentStroke.length >= 1) {
        st.allStrokes.push(st.currentStroke);
        const l = letters[st.currentIndex];
        if (l.diacriticDots.length >= 2) {
          const touchedInStroke = new Set<number>();
          st.currentStroke.forEach((p) => {
            l.diacriticDots.forEach((g, i) => {
              if (dist(p, g) <= DIACRITIC_TOUCH_RADIUS) touchedInStroke.add(i);
            });
          });
          if (touchedInStroke.size >= 2) st.diacriticStrokeViolation = true;
        }
      }
      st.currentStroke = [];
      redraw();
      st.evalTimer = window.setTimeout(evaluateAttempt, 1900);
    };

    // Expose controller methods via ref attributes on canvas element
    (canvas as HTMLCanvasElement & {
      __tracingActions?: {
        prev: () => void;
        next: () => void;
        clear: () => void;
        check: () => void;
      };
    }).__tracingActions = {
      prev: () => {
        ensureAudioContext();
        loadLetter(st.currentIndex - 1, true);
      },
      next: () => {
        ensureAudioContext();
        loadLetter(st.currentIndex + 1, true);
      },
      clear: () => {
        if (st.locked) return;
        ensureAudioContext();
        resetAttempt();
        redraw();
      },
      check: () => {
        if (st.locked) return;
        ensureAudioContext();
        void decodeLetterAudio(letters[st.currentIndex]?.char);
        if (st.evalTimer !== null) {
          window.clearTimeout(st.evalTimer);
          st.evalTimer = null;
        }
        evaluateAttempt();
      }
    };

    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerUp);

    loadLetter(st.currentIndex, true);

    return () => {
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerUp);
    };
  }, [letters, letterAudioUrls, initialLetterIndex, settings.streakTarget]);

  const activeLetter = letters[uiIndex] ?? letters[0];
  const triggerAction = (key: 'prev' | 'next' | 'clear' | 'check') => {
    const el = canvasRef.current as
      | (HTMLCanvasElement & {
          __tracingActions?: {
            prev: () => void;
            next: () => void;
            clear: () => void;
            check: () => void;
          };
        })
      | null;
    el?.__tracingActions?.[key]();
  };

  return (
    <div className="tr-root" dir="rtl">
      <div className="tr-card">
        <header className="tr-header">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div dir="ltr" className="text-[11px] tracking-[1px] text-[#c9d3f5]">
              {uiIndex + 1} / {letters.length}
            </div>
            <button
              type="button"
              onClick={onExit}
              aria-label="Back to letter list"
              title="Back to letter list"
              className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/12 text-white hover:bg-white/25"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
          </div>

          <div dir="ltr" className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => triggerAction('prev')}
              aria-label="Previous letter"
              className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/16 text-white hover:bg-white/30"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <div className="flex-1 text-sm text-[#e6ebff]" style={{ fontFamily: 'var(--font-arabic)' }}>
              <b className="font-semibold text-white">{activeLetter.enName}</b> · {activeLetter.arName}
            </div>

            <button
              type="button"
              onClick={() => triggerAction('next')}
              aria-label="Next letter"
              className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/16 text-white hover:bg-white/30"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div
            className="my-2.5 text-[64px] font-normal leading-none text-white"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            {activeLetter.char}
            {settings.markChar}
          </div>

          <div
            className={`mt-2 inline-block rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.4px] ${
              uiDrawMode === 'blank' ? 'bg-[#f2b705] text-[#3a2900]' : 'bg-white/18 text-white'
            }`}
          >
            {uiDrawMode === 'blank' ? 'BLANK MODE' : 'TRACING MODE'}
          </div>

          <div className="mt-3.5 flex items-center justify-center gap-1.5">
            {Array.from({ length: settings.streakTarget }, (_, i) => (
              <div key={i} className={`tr-streak-dot ${i < uiStreak ? 'filled' : ''}`} />
            ))}
          </div>

          <div dir="ltr" className="mt-2 text-[11px] tracking-[0.3px] text-[#c9d3f5]">
            {Math.min(uiStreak, settings.streakTarget)} / {settings.streakTarget} correct in a row
          </div>
        </header>

        <div className="p-4 pb-[18px]">
          <p dir="ltr" className="m-0 mb-3 min-h-[18px] text-center text-[13.5px] text-[#7a80a0]">
            {uiDrawMode === 'blank'
              ? `No guides this time — draw ${activeLetter.enName} from memory!`
              : 'Trace over the dotted guide, starting from the blue dot.'}
          </p>

          <div
            className={`tr-canvas-wrap ${
              uiSignal === 'correct' ? 'correct' : uiSignal === 'wrong' ? 'wrong' : ''
            }`}
          >
            {settings.hasReferenceChar && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 z-[1] -translate-y-1/2 text-[94px] leading-none text-[#7a80a0]"
                style={{ fontFamily: 'var(--font-arabic)' }}
              >
                {activeLetter.char === 'ا' ? 'يَ' : 'اَ'}
              </span>
            )}
            <canvas ref={canvasRef} width={320} height={240} className="block h-auto w-full" />
            <div className="tr-signal-icon tr-signal-correct text-[#1fa15b]" aria-hidden="true">
              ✓
            </div>
            <div className="tr-signal-icon tr-signal-wrong text-[#d13b3b]" aria-hidden="true">
              ×
            </div>
          </div>

          <div className="mt-3.5 flex gap-2.5">
            <button
              type="button"
              onClick={() => triggerAction('clear')}
              className="flex-1 cursor-pointer rounded-[14px] border-0 bg-[#eef1fb] px-2 py-3 text-sm font-semibold text-[#003399] hover:brightness-95"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => triggerAction('check')}
              className="flex-1 cursor-pointer rounded-[14px] border-0 bg-[#003399] px-2 py-3 text-sm font-semibold text-white hover:brightness-110"
            >
              Check ✓
            </button>
          </div>

          <p dir="ltr" className="m-0 mt-3.5 text-center text-[11px] leading-relaxed text-[#a7acc4]">
            Draw the letter with your finger or mouse. Get {settings.streakTarget} correct in a row
            to unlock Blank Mode — one mistake does not reset your streak.
          </p>
        </div>
      </div>
    </div>
  );
}
