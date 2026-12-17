import { getTracingLetters } from "./tracing-strokes.js";

const MODE_SETTINGS = {
  plain: {
    streakTarget: 5,
    markChar: "",
    audioFolder: "../../audios/arabic-letters/",
    hasReferenceChar: false,
    listPage: "learn-arabic-without-harakat.html"
  },
  fathah: {
    streakTarget: 2,
    markChar: "\u064e",
    audioFolder: "../../audios/letter-with-fathah/",
    hasReferenceChar: false,
    listPage: "fat-hah.html"
  },
  kesrah: {
    streakTarget: 2,
    markChar: "\u0650",
    audioFolder: "../../audios/letter-with-kesrah/",
    hasReferenceChar: false,
    listPage: "kes-rah.html"
  },
  dammah: {
    streakTarget: 2,
    markChar: "\u064f",
    audioFolder: "../../audios/letter-with-dammah/",
    hasReferenceChar: false,
    listPage: "Damm-ah.html"
  },
  sukoon: {
    streakTarget: 2,
    markChar: "\u0652",
    audioFolder: "../../audios/letter-with-sukoon/",
    hasReferenceChar: true,
    listPage: "sukoon.html"
  }
};

const AUDIO_LETTERS_ORDER = [
  "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص",
  "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "هـ", "و", "ي"
];

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Initializes the interactive Arabic letter tracing canvas & evaluator for a given mode.
 */
export function initTracingApp(tracingMode = "plain") {
  const settings = MODE_SETTINGS[tracingMode] || MODE_SETTINGS.plain;
  const LETTERS = getTracingLetters(tracingMode);
  const STREAK_TARGET = settings.streakTarget;

  const TOUCH_RADIUS = 18;
  const STRAY_THRESHOLD = 26;
  const DIACRITIC_TOUCH_RADIUS = 18;
  const RESAMPLE_POINTS = 40;
  const AVG_DEVIATION_LIMIT = 14;
  const MAX_DEVIATION_LIMIT = 22;

  // Lazy per-letter audio cache (Web Audio buffer with <audio> fallback)
  const LETTER_AUDIO_URLS = {};
  AUDIO_LETTERS_ORDER.forEach((char, idx) => {
    LETTER_AUDIO_URLS[char] = `${settings.audioFolder}${String(idx + 1).padStart(2, "0")}.mp3`;
  });

  let audioContext;
  const audioBufferCache = Object.create(null);
  const audioDecodeInflight = Object.create(null);
  let activeFallbackAudio = null;

  function ensureAudioContext() {
    if (!audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioContext = new Ctx();
    }
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  }

  function decodeLetterAudio(char) {
    const url = LETTER_AUDIO_URLS[char];
    if (!url) return Promise.resolve(null);
    if (audioBufferCache[char]) return Promise.resolve(audioBufferCache[char]);
    if (audioDecodeInflight[char]) return audioDecodeInflight[char];

    const ctx = ensureAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== "function") return Promise.resolve(null);

    audioDecodeInflight[char] = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        audioBufferCache[char] = decoded;
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        delete audioDecodeInflight[char];
      });

    return audioDecodeInflight[char];
  }

  function playFallbackHtmlAudio(url) {
    if (!url) return;
    if (activeFallbackAudio) {
      activeFallbackAudio.pause();
      activeFallbackAudio.currentTime = 0;
    }
    const audio = new Audio(url);
    activeFallbackAudio = audio;
    audio.play().catch((err) => console.log("Letter audio could not play:", err));
  }

  function tone(frequency, start, duration, type = "sine", volume = 0.1) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const startTime = ctx.currentTime + start;
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  function playFail() {
    tone(320, 0, 0.16, "sawtooth", 0.12);
    tone(190, 0.1, 0.24, "sawtooth", 0.12);
  }

  async function playLetterAudio() {
    const letter = LETTERS[currentIndex];
    if (!letter) return;
    const url = LETTER_AUDIO_URLS[letter.char];
    if (!url) return;

    const ctx = ensureAudioContext();
    const buffer = audioBufferCache[letter.char] || (ctx ? await decodeLetterAudio(letter.char) : null);
    if (ctx && buffer) {
      try {
        if (ctx.state === "suspended") await ctx.resume();
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
        return;
      } catch {
        // Fall through to HTMLAudioElement fallback
      }
    }
    playFallbackHtmlAudio(url);
  }

  // State
  let currentIndex = 0;
  let continuousCorrect = 0;
  let mode = "tracing";
  let touchedGuide = [];
  let touchedHarakat = [];
  let touchedDiacritic = [];
  let strokePoints = [];
  let isDrawing = false;
  let evalTimer = null;
  let locked = false;
  let guideTouchOrder = [];
  let diacriticStrokeViolation = false;
  let allStrokes = [];
  let currentStroke = [];

  // DOM
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const canvasWrap = document.getElementById("canvasWrap");
  const bigChar = document.getElementById("bigChar");
  const referenceChar = document.getElementById("referenceChar");
  const namesLabel = document.getElementById("namesLabel");
  const idxLabel = document.getElementById("idxLabel");
  const modeBadge = document.getElementById("modeBadge");
  const streakDotsWrap = document.getElementById("streakDots");
  const streakLabel = document.getElementById("streakLabel");
  const instructionText = document.getElementById("instructionText");
  const backBtn = document.getElementById("backBtn");
  const nextBtn = document.getElementById("nextBtn");
  const listBtn = document.getElementById("listBtn");
  const clearBtn = document.getElementById("clearBtn");
  const checkBtn = document.getElementById("checkBtn");

  listBtn?.addEventListener("click", () => {
    window.location.href = settings.listPage;
  });

  streakDotsWrap.innerHTML = "";
  for (let i = 0; i < STREAK_TARGET; i++) {
    const d = document.createElement("div");
    d.className = "streak-dot";
    streakDotsWrap.appendChild(d);
  }
  const streakDotEls = Array.from(streakDotsWrap.children);

  function drawDirectionArrows(dots) {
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
      ctx.fillStyle = "rgba(0,51,153,0.35)";
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGuides() {
    const letter = LETTERS[currentIndex];
    const harakatDots = letter.harakatGuideDots || [];

    if (mode !== "tracing") {
      const start = letter.guideDots[0];
      const end = letter.guideDots[letter.guideDots.length - 1];
      if (!start || !end) return;

      ctx.beginPath();
      ctx.arc(start.x, start.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#2fbf71";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(end.x, end.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#d13b3b";
      ctx.fill();

      letter.diacriticDots.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#f2b705";
        ctx.fill();
      });

      if (harakatDots.length > 0) {
        const hStart = harakatDots[0];
        const hEnd = harakatDots[harakatDots.length - 1];
        [hStart, hEnd].forEach((p, idx) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = idx === 0 ? "#1a56ff" : "#d13b3b";
          ctx.fill();
        });
      }
      return;
    }

    letter.guideDots.forEach((p, i) => {
      const done = touchedGuide[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, i === 0 ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#1a56ff" : (done ? "#2fbf71" : "#c7cde0");
      ctx.fill();
    });

    drawDirectionArrows(letter.guideDots);

    letter.diacriticDots.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = touchedDiacritic[i] ? "#2fbf71" : "#7c86b8";
      ctx.fill();
    });

    if (harakatDots.length > 0) {
      harakatDots.forEach((p, i) => {
        const done = touchedHarakat[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, i === 0 ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? "#1a56ff" : (done ? "#2fbf71" : "#c7cde0");
        ctx.fill();
      });
      drawDirectionArrows(harakatDots);
    }
  }

  function drawUserStrokes(strokes) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1a1a2e";
    ctx.fillStyle = "#1a1a2e";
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
  }

  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGuides();
    drawUserStrokes(allStrokes.concat(currentStroke.length ? [currentStroke] : []));
  }

  function updateModeUI() {
    if (mode === "blank") {
      modeBadge.textContent = "BLANK MODE";
      modeBadge.className = "mode-badge blank";
      instructionText.textContent = `No guides this time — draw ${LETTERS[currentIndex].enName} from memory!`;
    } else {
      modeBadge.textContent = "TRACING MODE";
      modeBadge.className = "mode-badge tracing";
      instructionText.textContent = "Trace over the dotted guide, starting from the blue dot.";
    }
  }

  function updateStreakUI() {
    streakDotEls.forEach((d, i) => d.classList.toggle("filled", i < continuousCorrect));
    streakLabel.textContent = `${Math.min(continuousCorrect, STREAK_TARGET)} / ${STREAK_TARGET} correct in a row`;
  }

  function resetAttempt() {
    const l = LETTERS[currentIndex];
    touchedGuide = new Array(l.guideDots.length).fill(false);
    touchedHarakat = new Array((l.harakatGuideDots || []).length).fill(false);
    touchedDiacritic = new Array(l.diacriticDots.length).fill(false);
    allStrokes = [];
    currentStroke = [];
    strokePoints = [];
    guideTouchOrder = [];
    diacriticStrokeViolation = false;
    clearTimeout(evalTimer);
  }

  function loadLetter(index, resetStreak) {
    currentIndex = (index + LETTERS.length) % LETTERS.length;
    if (resetStreak) {
      continuousCorrect = 0;
      mode = "tracing";
    }
    resetAttempt();
    const l = LETTERS[currentIndex];
    bigChar.textContent = l.char + settings.markChar;
    if (settings.hasReferenceChar && referenceChar) {
      referenceChar.textContent = l.char === "ا" ? "يَ" : "اَ";
    }
    namesLabel.innerHTML = `<b>${l.enName}</b> · ${l.arName}`;
    idxLabel.textContent = `${currentIndex + 1} / ${LETTERS.length}`;
    updateModeUI();
    updateStreakUI();
    redraw();
    decodeLetterAudio(l.char);
    const nextLetter = LETTERS[(currentIndex + 1) % LETTERS.length];
    if (nextLetter) decodeLetterAudio(nextLetter.char);
  }

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function registerPoint(p) {
    strokePoints.push(p);
    const l = LETTERS[currentIndex];
    l.guideDots.forEach((g, i) => {
      if (!touchedGuide[i] && dist(p, g) <= TOUCH_RADIUS) {
        touchedGuide[i] = true;
        guideTouchOrder.push(i);
      }
    });
    (l.harakatGuideDots || []).forEach((g, i) => {
      if (!touchedHarakat[i] && dist(p, g) <= TOUCH_RADIUS) {
        touchedHarakat[i] = true;
      }
    });
    l.diacriticDots.forEach((g, i) => {
      if (!touchedDiacritic[i] && dist(p, g) <= DIACRITIC_TOUCH_RADIUS) {
        touchedDiacritic[i] = true;
      }
    });
  }

  function isCorrectDirection(order) {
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

  function minDistToSets(p, sets) {
    let best = Infinity;
    sets.forEach((dots) => {
      dots.forEach((g) => {
        const d = dist(p, g);
        if (d < best) best = d;
      });
    });
    return best;
  }

  function strokeIsNearGuide(stroke, guide) {
    return stroke.some((p) => minDistToSets(p, [guide]) <= STRAY_THRESHOLD);
  }

  function strokeDirectionOk(stroke, guide) {
    if (!stroke || stroke.length < 2) return false;
    return dist(stroke[0], guide[0]) <= TOUCH_RADIUS * 2 &&
           dist(stroke[stroke.length - 1], guide[guide.length - 1]) <= TOUCH_RADIUS * 2;
  }

  function strokeLength(points) {
    let len = 0;
    for (let i = 1; i < points.length; i++) len += dist(points[i - 1], points[i]);
    return len;
  }

  function resamplePath(points, n) {
    if (points.length === 0) return [];
    if (points.length === 1) return new Array(n).fill(points[0]);
    const total = strokeLength(points);
    if (total === 0) return new Array(n).fill(points[0]);

    const step = total / (n - 1);
    const result = [points[0]];
    let accumulated = 0;
    let i = 1;
    let prev = points[0];

    while (result.length < n && i < points.length) {
      const segLen = dist(prev, points[i]);
      if (accumulated + segLen >= step) {
        const remain = step - accumulated;
        const t = segLen === 0 ? 0 : remain / segLen;
        const newPt = { x: prev.x + (points[i].x - prev.x) * t, y: prev.y + (points[i].y - prev.y) * t };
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

  function boundingBoxOf(points) {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }

  function normalizeToBox(points, targetBox) {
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
    return points.map((p) => ({ x: targetCx + (p.x - cx) * scale, y: targetCy + (p.y - cy) * scale }));
  }

  function pathDeviation(userPoints, guidePoints) {
    const guideBox = boundingBoxOf(guidePoints);
    const rsUser = resamplePath(normalizeToBox(userPoints, guideBox), RESAMPLE_POINTS);
    const rsGuide = resamplePath(guidePoints, RESAMPLE_POINTS);
    let sumFwd = 0, maxFwd = 0, sumRev = 0, maxRev = 0;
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

  function checkDiacriticSeparation(stroke) {
    const l = LETTERS[currentIndex];
    if (l.diacriticDots.length < 2) return;
    const touchedInStroke = new Set();
    stroke.forEach((p) => {
      l.diacriticDots.forEach((g, i) => {
        if (dist(p, g) <= DIACRITIC_TOUCH_RADIUS) touchedInStroke.add(i);
      });
    });
    if (touchedInStroke.size >= 2) diacriticStrokeViolation = true;
  }

  function pointerDown(e) {
    if (locked) return;
    ensureAudioContext();
    decodeLetterAudio(LETTERS[currentIndex]?.char);
    isDrawing = true;
    clearTimeout(evalTimer);
    const pos = toCanvasCoords(e.clientX, e.clientY);
    currentStroke = [pos];
    registerPoint(pos);
    redraw();
    e.preventDefault();
  }

  function pointerMove(e) {
    if (!isDrawing || locked) return;
    const pos = toCanvasCoords(e.clientX, e.clientY);
    currentStroke.push(pos);
    registerPoint(pos);
    redraw();
    e.preventDefault();
  }

  function pointerUp() {
    if (!isDrawing) return;
    isDrawing = false;
    if (currentStroke.length >= 1) {
      allStrokes.push(currentStroke);
      checkDiacriticSeparation(currentStroke);
    }
    currentStroke = [];
    redraw();
    evalTimer = setTimeout(evaluateAttempt, 1900);
  }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  window.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);

  function evaluateAttempt() {
    if (locked || strokePoints.length === 0) return;

    const l = LETTERS[currentIndex];
    const harakatDots = l.harakatGuideDots || [];
    const hasHarakat = harakatDots.length > 0;
    const strokesForEval = allStrokes.concat(currentStroke.length ? [currentStroke] : []);

    let harakatStroke = null;
    if (hasHarakat) {
      harakatStroke = strokesForEval.find((s) => {
        if (s.length < 2) return false;
        const dev = pathDeviation(s, harakatDots);
        const shapeMatch = dev.avg <= AVG_DEVIATION_LIMIT && dev.max <= MAX_DEVIATION_LIMIT;
        const nearMatch = mode === "tracing"
          ? strokeDirectionOk(s, harakatDots)
          : strokeIsNearGuide(s, harakatDots);
        return shapeMatch && nearMatch;
      }) || null;
    }

    let harakatOk = true;
    if (hasHarakat && mode === "tracing") {
      const harakatGuideComplete = touchedHarakat.length === harakatDots.length && touchedHarakat.every(Boolean);
      harakatOk = harakatGuideComplete && Boolean(harakatStroke);
    }

    const letterGuideComplete = !hasHarakat || (touchedGuide.length === l.guideDots.length && touchedGuide.every(Boolean));
    const candidateStrokes = harakatStroke && (mode === "tracing" || strokesForEval.length > 1)
      ? strokesForEval.filter((s) => s !== harakatStroke)
      : strokesForEval;

    let mainStroke = candidateStrokes[0] || [];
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
      const matchesGuide = (stroke, guide) => {
        if (!stroke || stroke.length < 2) return false;
        const d = pathDeviation(stroke, guide);
        const shapeMatch = d.avg <= AVG_DEVIATION_LIMIT && d.max <= MAX_DEVIATION_LIMIT;
        const nearMatch = mode !== "tracing" || strokeIsNearGuide(stroke, guide);
        const dirMatch = mode !== "tracing" || strokeDirectionOk(stroke, guide);
        return shapeMatch && nearMatch && dirMatch;
      };

      const bodyStroke = candidateStrokes.find((s) => matchesGuide(s, bodyGuide)) || null;
      const innerMatch = Boolean(bodyStroke) && candidateStrokes.some(
        (s) => s !== bodyStroke && matchesGuide(s, innerGuide)
      );

      shapeOk = Boolean(bodyStroke) && innerMatch;
      strayed = mode === "tracing"
        ? strokePoints.some((p) => minDistToSets(p, [bodyGuide, innerGuide, l.diacriticDots, harakatDots]) > STRAY_THRESHOLD)
        : false;
      correctDirection = Boolean(bodyStroke) && innerMatch;
    } else if (l.guideDots.length > 1) {
      if (mainStroke.length < 2) {
        shapeOk = false;
      } else {
        const primary = pathDeviation(mainStroke, l.guideDots);
        const primaryShapeOk = primary.avg <= AVG_DEVIATION_LIMIT && primary.max <= MAX_DEVIATION_LIMIT;
        const primaryStrayed = mode === "tracing"
          ? strokePoints.some((p) => minDistToSets(p, [l.guideDots, l.diacriticDots, harakatDots]) > STRAY_THRESHOLD)
          : false;
        const primaryDirection = mode === "tracing" ? isCorrectDirection(guideTouchOrder) : true;
        const primaryOk = primaryShapeOk && !primaryStrayed && primaryDirection;

        if (primaryOk || !l.altGuideDots) {
          shapeOk = primaryShapeOk;
          strayed = primaryStrayed;
          correctDirection = primaryDirection;
        } else {
          const alt = pathDeviation(mainStroke, l.altGuideDots);
          shapeOk = alt.avg <= AVG_DEVIATION_LIMIT && alt.max <= MAX_DEVIATION_LIMIT;
          strayed = mode === "tracing"
            ? strokePoints.some((p) => minDistToSets(p, [l.altGuideDots, l.diacriticDots, harakatDots]) > STRAY_THRESHOLD)
            : false;
          correctDirection = true;
        }
      }
    }

    const allDiacriticTouched = touchedDiacritic.length === l.diacriticDots.length && touchedDiacritic.every(Boolean);
    const correct =
      shapeOk &&
      allDiacriticTouched &&
      !strayed &&
      correctDirection &&
      !diacriticStrokeViolation &&
      (mode !== "tracing" || (letterGuideComplete && harakatOk));

    showSignal(correct);
  }

  function showSignal(correct) {
    locked = true;
    canvasWrap.classList.remove("correct", "wrong");
    canvasWrap.classList.add(correct ? "correct" : "wrong");

    if (correct) {
      playLetterAudio();
      continuousCorrect = Math.min(continuousCorrect + 1, STREAK_TARGET);
    } else {
      playFail();
    }

    const completedFinalTest = correct && mode === "blank";
    mode = continuousCorrect >= STREAK_TARGET ? "blank" : "tracing";
    updateStreakUI();

    setTimeout(() => {
      canvasWrap.classList.remove("correct", "wrong");
      locked = false;
      if (completedFinalTest) {
        loadLetter(currentIndex + 1, true);
        return;
      }
      resetAttempt();
      updateModeUI();
      redraw();
    }, 3000);
  }

  backBtn.addEventListener("click", () => {
    ensureAudioContext();
    loadLetter(currentIndex - 1, true);
  });
  nextBtn.addEventListener("click", () => {
    ensureAudioContext();
    loadLetter(currentIndex + 1, true);
  });
  clearBtn.addEventListener("click", () => {
    if (locked) return;
    ensureAudioContext();
    clearTimeout(evalTimer);
    resetAttempt();
    redraw();
  });
  checkBtn.addEventListener("click", () => {
    if (locked) return;
    ensureAudioContext();
    decodeLetterAudio(LETTERS[currentIndex]?.char);
    clearTimeout(evalTimer);
    evaluateAttempt();
  });

  function getRequestedLetterIndex() {
    const raw = new URLSearchParams(window.location.search).get("letter");
    const n = parseInt(raw, 10);
    return Number.isInteger(n) && n >= 0 && n < LETTERS.length ? n : 0;
  }

  loadLetter(getRequestedLetterIndex(), true);
}
