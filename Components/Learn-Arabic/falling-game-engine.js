import { saveGameResult } from "./game-firebase.js";

const PALETTE = [
  "--palette-1", "--palette-2", "--palette-3", "--palette-4", "--palette-5",
  "--palette-6", "--palette-7", "--palette-8", "--palette-9", "--palette-10"
];

const STATE = {
  START: "start",
  SHUFFLE: "shuffle",
  FALLING: "falling",
  FEEDBACK: "feedback",
  GAMEOVER: "gameover"
};

/**
 * Shared falling-tile game engine for Level 1 (letters) and Level 2 (words).
 */
export function initFallingGame({
  levelKey,
  rounds,
  displayProp = "ch",
  speakTimes = 1,
  computeColumns = () => 7
}) {
  const ROUND_CONFIG = rounds;
  const ROUND_SIZES = ROUND_CONFIG.map((r) => r.tiles.length);
  const POINTS_PER_TILE = 10;
  const FALL_SPEED_PX_PER_SEC = 42;
  const MAX_LIVES = 5;
  const MAX_SCORE = ROUND_CONFIG.reduce((total, round) => total + round.targets.length, 0) * POINTS_PER_TILE;

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const board = document.getElementById("board");
  const startScreen = document.getElementById("start-screen");
  const playWrap = document.getElementById("play-wrap");
  const playBtn = document.getElementById("play-btn");
  const hud = document.getElementById("hud");
  const livesEl = document.getElementById("lives");
  const scoreVal = document.getElementById("score-val");
  const promptWrap = document.getElementById("prompt-wrap");
  const speakerBtn = document.getElementById("speaker-btn");
  const promptLabel = document.getElementById("prompt-label");
  const feedback = document.getElementById("feedback");
  const gameoverScreen = document.getElementById("gameover-screen");
  const gameoverTitle = document.getElementById("gameover-title");
  const finalScoreVal = document.getElementById("final-score-val");
  const maxScoreVal = document.getElementById("max-score-val");
  const finalGrade = document.getElementById("final-grade");
  const resultSaveStatus = document.getElementById("result-save-status");
  const replayBtn = document.getElementById("replay-btn");
  const backToLearnBtn = document.getElementById("back-to-learn-btn");

  const startWordGrid = document.getElementById("start-word-grid");
  if (startWordGrid) {
    const seen = Object.create(null);
    let count = 0;
    ROUND_CONFIG.forEach((round) => {
      round.tiles.forEach((word) => {
        if (count < 18 && !seen[word.name]) {
          seen[word.name] = true;
          count += 1;
          const wordTile = document.createElement("span");
          wordTile.textContent = word.name.replace(/\s+/g, "");
          startWordGrid.appendChild(wordTile);
        }
      });
    });
  }

  let currentRoundIndex = 0;
  let activeRoundLetters = [];
  let audioCtx = null;
  const audioBufferCache = Object.create(null);
  const audioDecodeInflight = Object.create(null);
  let state = STATE.START;
  let lives = MAX_LIVES;
  let score = 0;
  let target = null;
  let targetQueue = [];
  let tiles = [];
  let lastTs = 0;
  let boardW = 0;
  let boardH = 0;

  function ensureAudio() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {}
    } else if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function decodeAudioUrl(url) {
    if (!url) return Promise.resolve(null);
    if (audioBufferCache[url]) return Promise.resolve(audioBufferCache[url]);
    if (audioDecodeInflight[url]) return audioDecodeInflight[url];

    ensureAudio();
    if (!audioCtx || typeof audioCtx.decodeAudioData !== "function") return Promise.resolve(null);

    audioDecodeInflight[url] = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => audioCtx.decodeAudioData(buf))
      .then((decoded) => {
        audioBufferCache[url] = decoded;
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        delete audioDecodeInflight[url];
      });

    return audioDecodeInflight[url];
  }

  function tone(freq, start, dur, type = "sine", gain = 0.18) {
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
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playSuccess() {
    tone(587, 0, 0.14, "sine", 0.2);
    tone(880, 0.11, 0.22, "sine", 0.2);
  }

  function playFail() {
    tone(320, 0, 0.16, "sawtooth", 0.12);
    tone(190, 0.1, 0.24, "sawtooth", 0.12);
  }

  async function speak(item, onComplete) {
    if (!item || !item[displayProp] || !item.audio) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    let completed = false;
    function finishAudio() {
      if (completed) return;
      completed = true;
      speakerBtn.classList.remove("speaking");
      if (typeof onComplete === "function") onComplete();
    }

    ensureAudio();
    const buffer = audioBufferCache[item.audio] || (audioCtx ? await decodeAudioUrl(item.audio) : null);
    if (audioCtx && buffer) {
      try {
        if (audioCtx.state === "suspended") await audioCtx.resume();
        const src = audioCtx.createBufferSource();
        src.buffer = buffer;
        src.connect(audioCtx.destination);
        speakerBtn.classList.add("speaking");
        src.onended = finishAudio;
        src.start(0);
        return;
      } catch {
        speakerBtn.classList.remove("speaking");
      }
    }

    const audio = new Audio(item.audio);
    audio.preload = "auto";
    audio.onplay = () => speakerBtn.classList.add("speaking");
    audio.onended = finishAudio;
    audio.onerror = () => {
      console.error("Unable to play audio:", audio.src);
      finishAudio();
    };
    audio.play().catch((err) => {
      console.error("Audio playback failed:", err, audio.src);
      finishAudio();
    });
  }

  function speakPrompt(item, times, onComplete) {
    if (times <= 1) {
      speak(item, onComplete);
      return;
    }
    speak(item, () => {
      setTimeout(() => speakPrompt(item, times - 1, onComplete), 1000);
    });
  }

  function loadRound(roundIndex) {
    const round = ROUND_CONFIG[roundIndex];
    activeRoundLetters = round.tiles.slice();
    targetQueue = round.targets.slice();
  }

  function buildTiles(letterSet) {
    const set = letterSet || ROUND_CONFIG[0].tiles;
    const motionScale = set.length >= 28 ? 0.72 : set.length >= 21 ? 0.8 : set.length >= 14 ? 0.9 : 1;

    board.innerHTML = "";
    tiles = set.map((item, i) => {
      const el = document.createElement("div");
      el.className = "letter-tile";
      const labelText = item[displayProp];
      el.textContent = labelText;
      el.setAttribute("data-ch", labelText);
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", item.name);
      el.style.setProperty("--tile-color", `var(${PALETTE[i % PALETTE.length]})`);
      board.appendChild(el);

      const t = {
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

      el.addEventListener("click", () => onTileTap(t));
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onTileTap(t);
        }
      });
      return t;
    });
  }

  function measureBoard() {
    const r = board.getBoundingClientRect();
    boardW = r.width;
    boardH = r.height;
  }

  function shuffleTiles() {
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
  }

  function layoutTiles(withTransition) {
    measureBoard();
    shuffleTiles();

    const cols = computeColumns(tiles.length);
    const rows = Math.ceil(tiles.length / cols);
    const cellW = boardW / cols;
    const gap = 12;
    const tileH = tiles.reduce((maxHeight, t) => Math.max(maxHeight, t.el.offsetHeight || 80), 0);
    const cellH = tileH + gap;
    const topPad = Math.max(4, (boardH - cellH * rows) / 2);

    tiles.forEach((t, i) => {
      if (withTransition) t.el.classList.add("repositioning");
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
      t.el.style.visibility = "visible";
      t.el.style.opacity = "1";
      t.el.style.transform = "translate(0,0) rotate(0deg)";
      t.el.classList.remove("dim", "correct-pop", "wrong-shake");
    });

    if (withTransition) {
      setTimeout(() => {
        tiles.forEach((t) => t.el.classList.remove("repositioning"));
      }, 900);
    }
  }

  function loop(ts) {
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0;
    lastTs = ts;

    tiles.forEach((t) => {
      t.timeAcc += dt;
      const swayX = Math.sin(t.timeAcc * t.speedX + t.phaseX) * t.ampX;
      const swayY = Math.cos(t.timeAcc * t.speedY + t.phaseY) * t.ampY * 0.5;
      const rot = Math.sin(t.timeAcc * t.rotSpeed + t.phaseR) * t.rotAmp;

      if (state === STATE.FALLING && !t.grounded) {
        t.fallOffset += t.vy * dt;
        const newTop = t.baseTop + t.fallOffset;
        if (newTop >= boardH) {
          t.grounded = true;
          t.el.style.visibility = "hidden";
          if (target && t.ch === target.ch) handleMissed();
        }
      }

      t.el.style.transform = `translate3d(${swayX.toFixed(1)}px,${(swayY + t.fallOffset).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
    });

    requestAnimationFrame(loop);
  }

  function renderLives() {
    livesEl.innerHTML = "";
    for (let i = 0; i < MAX_LIVES; i++) {
      const filled = i < lives;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", "heart");
      svg.innerHTML = `<path d="M12 21s-7.2-4.6-9.7-9C.5 8.6 2 5 5.4 5c2 0 3.4 1.2 4.6 2.7C11.2 6.2 12.6 5 14.6 5 18 5 19.5 8.6 21.7 12c-2.5 4.4-9.7 9-9.7 9z" fill="${filled ? "url(#g)" : "none"}" stroke="${filled ? "none" : "#D8D3C8"}" stroke-width="1.6"/><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7A93"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs>`;
      livesEl.appendChild(svg);
    }
  }

  function updateScore() { scoreVal.textContent = String(score); }

  function getGrade(scoreValue) {
    const pct = scoreValue / MAX_SCORE;
    if (pct >= 0.8) return "Excellent";
    if (pct >= 0.5) return "Good";
    return "Try Again";
  }

  function updateFinalResult() {
    finalScoreVal.textContent = String(score);
    maxScoreVal.textContent = String(MAX_SCORE);
    finalGrade.textContent = getGrade(score);
  }

  function showFeedback(text, good) {
    feedback.textContent = text;
    feedback.className = `show ${good ? "good" : "bad"}`;
    clearTimeout(showFeedback._t);
    showFeedback._t = setTimeout(() => { feedback.className = ""; }, 850);
  }

  function startGame() {
    ensureAudio();
    lives = MAX_LIVES;
    score = 0;
    currentRoundIndex = 0;
    loadRound(currentRoundIndex);
    renderLives();
    updateScore();

    startScreen.style.display = "none";
    board.style.display = "block";
    playWrap.style.display = "none";
    hud.classList.add("visible");
    gameoverTitle.textContent = "انتهت اللعبة";
    gameoverScreen.classList.remove("visible");

    buildTiles(activeRoundLetters);
    state = STATE.SHUFFLE;
    layoutTiles(true);
    setTimeout(startRound, 2000);
  }

  function advanceRound() {
    if (currentRoundIndex >= ROUND_SIZES.length - 1) {
      winGame();
      return;
    }
    currentRoundIndex += 1;
    loadRound(currentRoundIndex);
    state = STATE.SHUFFLE;
    promptWrap.classList.remove("visible");
    buildTiles(activeRoundLetters);
    layoutTiles(true);
    setTimeout(startRound, 2000);
  }

  function nextRound() {
    state = STATE.SHUFFLE;
    promptWrap.classList.remove("visible");
    activeRoundLetters = ROUND_CONFIG[currentRoundIndex].tiles.slice();
    buildTiles(activeRoundLetters);
    layoutTiles(true);
    setTimeout(startRound, 900);
  }

  function completeRound() {
    state = STATE.FEEDBACK;
    promptWrap.classList.remove("visible");
    const n = currentRoundIndex + 1;
    const msg = n === 1 ? "1st round completed" : n === 2 ? "2nd round completed" : n === 3 ? "3rd round completed" : "4th round completed";
    showFeedback(msg, true);

    setTimeout(() => {
      if (currentRoundIndex >= ROUND_SIZES.length - 1) winGame();
      else advanceRound();
    }, 1800);
  }

  function hasVisibleTargetOnBoard() {
    if (!target) return false;
    return tiles.some((t) => t.ch === target.ch && t.el && t.el.style.visibility !== "hidden");
  }

  function startRound() {
    if (state === STATE.GAMEOVER) return;
    if (!targetQueue.length) {
      completeRound();
      return;
    }

    target = targetQueue.shift();
    promptLabel.textContent = target[displayProp];
    decodeAudioUrl(target.audio);
    if (targetQueue[0]) decodeAudioUrl(targetQueue[0].audio);
    tiles.forEach((t) => {
      t.vy = FALL_SPEED_PX_PER_SEC;
      t.fallOffset = 0;
      t.grounded = false;
    });

    state = STATE.SHUFFLE;
    promptWrap.classList.add("visible");

    if (hasVisibleTargetOnBoard()) {
      speakPrompt(target, speakTimes, () => {
        if (state !== STATE.GAMEOVER) state = STATE.FALLING;
      });
    } else {
      state = STATE.FALLING;
    }
  }

  function onTileTap(t) {
    if (state !== STATE.FALLING) return;
    ensureAudio();

    if (t.ch === target.ch) {
      state = STATE.FEEDBACK;
      score += POINTS_PER_TILE;
      updateScore();
      playSuccess();

      t.el.classList.add("correct-pop");
      tiles.forEach((o) => { if (o !== t) o.el.classList.add("dim"); });
      t.el.style.visibility = "visible";
      t.el.style.opacity = "1";
      showFeedback("أحسنت! ✨", true);

      setTimeout(() => {
        tiles.forEach((o) => { if (o !== t) o.el.classList.remove("dim"); });
        t.el.classList.remove("correct-pop");
        nextRound();
      }, 2000);
    } else {
      loseLife(t);
    }
  }

  function handleMissed() {
    if (state !== STATE.FALLING) return;
    state = STATE.FEEDBACK;
    loseLifeCore();
    playFail();
    if (hasVisibleTargetOnBoard()) speak(target);
    showFeedback("لقد فاتك الحرف!", false);
    setTimeout(afterLifeLoss, 2000);
  }

  function loseLife(tappedTile) {
    state = STATE.FEEDBACK;
    loseLifeCore();
    playFail();
    tappedTile.el.classList.add("wrong-shake");
    showFeedback("حاول مرة أخرى", false);
    setTimeout(afterLifeLoss, 2000);
  }

  function loseLifeCore() {
    lives = Math.max(0, lives - 1);
    const hearts = livesEl.querySelectorAll(".heart");
    if (hearts[lives]) hearts[lives].classList.add("lost");
    setTimeout(renderLives, 480);
  }

  function afterLifeLoss() {
    if (lives <= 0) gameOver();
    else nextRound();
  }

  async function gameOver() {
    state = STATE.GAMEOVER;
    promptWrap.classList.remove("visible");
    gameoverTitle.textContent = "انتهت اللعبة";
    updateFinalResult();
    await saveGameResult({ levelKey, score, statusEl: resultSaveStatus });
    setTimeout(() => gameoverScreen.classList.add("visible"), 2000);
  }

  async function winGame() {
    state = STATE.GAMEOVER;
    promptWrap.classList.remove("visible");
    gameoverTitle.textContent = "أحسنت! فزت";
    updateFinalResult();
    await saveGameResult({ levelKey, score, statusEl: resultSaveStatus });
    setTimeout(() => gameoverScreen.classList.add("visible"), 700);
  }

  function resetToStart() {
    state = STATE.START;
    gameoverScreen.classList.remove("visible");
    hud.classList.remove("visible");
    startScreen.style.display = "flex";
    board.style.display = "none";
    playWrap.style.display = "flex";
    targetQueue = [];
    activeRoundLetters = [];
    target = null;
    layoutTiles(false);
  }

  playBtn?.addEventListener("click", startGame);
  replayBtn?.addEventListener("click", resetToStart);
  backToLearnBtn?.addEventListener("click", () => {
    window.location.href = "learn-arabic-without-harakat.html";
  });
  speakerBtn?.addEventListener("click", () => {
    if (target && hasVisibleTargetOnBoard() && (state === STATE.FALLING || state === STATE.FEEDBACK)) {
      ensureAudio();
      speak(target);
    }
  });
  window.addEventListener("resize", () => {
    if (state === STATE.START || state === STATE.GAMEOVER) layoutTiles(false);
  });

  buildTiles();
  requestAnimationFrame((ts) => {
    layoutTiles(false);
    lastTs = ts;
    requestAnimationFrame(loop);
  });
}
