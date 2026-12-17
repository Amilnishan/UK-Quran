/* ==================================================================
   USWAT AL KALAM — Certificate Generator
   Pure vanilla JS. Draws the student's details onto the certificate
   background using an HTML5 canvas, then exports high-resolution JPEG.
   ================================================================== */

import { requireTeacher } from "../../JavaScript/core/auth.js";
import { initSideMenu } from "../../JavaScript/core/ui-shell.js";
import { getLocalDateStr } from "../../JavaScript/core/utils.js";

const BASE_W = 1491;
const BASE_H = 1055;
const RENDER_SCALE = 2;

const LAYOUT = {
    name: {
        centerX: 745,
        baselineY: 668,
        maxWidth: 860,
        maxFontSize: 66,
        minFontSize: 26,
        colorEnglish: '#0E2A5A',
        fontEnglish: 'Cinzel',
        fontArabic: 'Noto Naskh Arabic'
    },
    juz: {
        centerX: 937,
        baselineY: 780,
        maxWidth: 268,
        maxFontSize: 27,
        minFontSize: 15,
        color: '#0E2A5A',
        fontEnglish: 'Poppins',
        fontArabic: 'Noto Naskh Arabic',
        weight: '600'
    },
    date: {
        centerX: 1170,
        baselineY: 965,
        maxWidth: 230,
        fontSize: 22,
        color: '#0E2A5A',
        font: 'Poppins',
        weight: '500'
    }
};

const BG_SRC = 'certificate-bg.png';
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F]/;

const form = document.getElementById('certForm');
const nameInput = document.getElementById('studentName');
const juzInput = document.getElementById('juzName');
const dateInput = document.getElementById('certDate');
const errName = document.getElementById('err-studentName');
const errJuz = document.getElementById('err-juzName');
const errDate = document.getElementById('err-certDate');
const canvas = document.getElementById('certCanvas');
const ctx = canvas.getContext('2d');
const placeholder = document.getElementById('canvasPlaceholder');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');

let bgImage = null;
let bgLoadPromise = null;
let hasGenerated = false;
let currentStudentName = '';
let toastTimer = null;

initSideMenu({ role: 'teacher', activeKey: 'btn-menu-cert-generator', title: 'Menu' });
requireTeacher(() => {
    loadBackground().catch((err) => console.warn(err.message));
});

function showToast(message) {
    if (!message) return;
    let toastEl = document.querySelector('.toast');
    if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'toast';
        document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

function loadBackground() {
    if (bgLoadPromise) return bgLoadPromise;
    bgLoadPromise = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => { bgImage = img; resolve(img); };
        img.onerror = () => reject(new Error('Could not load certificate artwork.'));
        img.src = BG_SRC;
    });
    return bgLoadPromise;
}

function isArabicText(str) {
    return ARABIC_RE.test(str);
}

function fitFontSize(text, fontFamily, weight, maxWidth, maxSize, minSize) {
    let lo = minSize;
    let hi = maxSize;
    let best = minSize;
    while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        ctx.font = `${weight ? `${weight} ` : ''}${mid}px "${fontFamily}"`;
        if (ctx.measureText(text).width <= maxWidth) {
            best = mid;
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    return best;
}

function drawCenteredText(text, cx, baselineY, opts) {
    const { fontFamily, weight = '', maxWidth, maxFontSize, minFontSize, color, fixedSize } = opts;
    const size = fixedSize || fitFontSize(text, fontFamily, weight, maxWidth, maxFontSize, minFontSize);
    ctx.font = `${weight ? `${weight} ` : ''}${size}px "${fontFamily}"`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, cx, baselineY);
    return size;
}

function formatDate(isoDateStr) {
    const [y, m, d] = isoDateStr.split('-');
    return `${d}/${m}/${y}`;
}

async function renderCertificate({ studentName, juzName, dateStr }) {
    await loadBackground();

    canvas.width = BASE_W * RENDER_SCALE;
    canvas.height = BASE_H * RENDER_SCALE;

    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    ctx.clearRect(0, 0, BASE_W, BASE_H);
    ctx.drawImage(bgImage, 0, 0, BASE_W, BASE_H);

    const nameIsArabic = isArabicText(studentName);
    drawCenteredText(studentName, LAYOUT.name.centerX, LAYOUT.name.baselineY, {
        fontFamily: nameIsArabic ? LAYOUT.name.fontArabic : LAYOUT.name.fontEnglish,
        weight: nameIsArabic ? '600' : '500',
        maxWidth: LAYOUT.name.maxWidth,
        maxFontSize: LAYOUT.name.maxFontSize,
        minFontSize: LAYOUT.name.minFontSize,
        color: LAYOUT.name.colorEnglish
    });

    const juzIsArabic = isArabicText(juzName);
    drawCenteredText(juzName, LAYOUT.juz.centerX, LAYOUT.juz.baselineY, {
        fontFamily: juzIsArabic ? LAYOUT.juz.fontArabic : LAYOUT.juz.fontEnglish,
        weight: LAYOUT.juz.weight,
        maxWidth: LAYOUT.juz.maxWidth,
        maxFontSize: LAYOUT.juz.maxFontSize,
        minFontSize: LAYOUT.juz.minFontSize,
        color: LAYOUT.juz.color
    });

    drawCenteredText(formatDate(dateStr), LAYOUT.date.centerX, LAYOUT.date.baselineY, {
        fontFamily: LAYOUT.date.font,
        weight: LAYOUT.date.weight,
        maxWidth: LAYOUT.date.maxWidth,
        fixedSize: LAYOUT.date.fontSize,
        color: LAYOUT.date.color
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function clearErrors() {
    [nameInput, juzInput, dateInput].forEach((el) => el.classList.remove('invalid'));
    errName.textContent = '';
    errJuz.textContent = '';
    errDate.textContent = '';
}

function validate() {
    clearErrors();
    let valid = true;
    if (!nameInput.value.trim()) {
        errName.textContent = "Please enter the student's name.";
        nameInput.classList.add('invalid');
        valid = false;
    }
    if (!juzInput.value.trim()) {
        errJuz.textContent = 'Please enter the Juz name.';
        juzInput.classList.add('invalid');
        valid = false;
    }
    if (!dateInput.value) {
        errDate.textContent = 'Please select a date.';
        dateInput.classList.add('invalid');
        valid = false;
    }
    return valid;
}

function waitForFonts() {
    const specs = [
        '600 66px "Cinzel"',
        '600 40px "Noto Naskh Arabic"',
        '600 27px "Poppins"',
        '500 22px "Poppins"'
    ];
    if (!document.fonts) return Promise.resolve();
    return Promise.all(specs.map((f) => document.fonts.load(f))).then(() => document.fonts.ready);
}

function generateBtnSetLoading(isLoading) {
    const btn = document.getElementById('generateBtn');
    btn.disabled = isLoading;
    btn.querySelector('span').textContent = isLoading ? 'Generating…' : 'Generate Certificate';
}

form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) {
        showToast('Please fill in all required fields.');
        return;
    }

    const studentName = nameInput.value.trim();
    const juzName = juzInput.value.trim();
    const dateStr = dateInput.value;

    generateBtnSetLoading(true);
    try {
        await waitForFonts();
        await renderCertificate({ studentName, juzName, dateStr });
        currentStudentName = studentName;
        hasGenerated = true;
        placeholder.classList.add('hidden');
        canvas.classList.remove('hidden');
        downloadBtn.disabled = false;
        showToast('Certificate Generated.');
    } catch (err) {
        console.error(err);
        showToast('Could not generate certificate.');
    } finally {
        generateBtnSetLoading(false);
    }
});

resetBtn?.addEventListener('click', () => {
    form.reset();
    clearErrors();
    hasGenerated = false;
    currentStudentName = '';
    canvas.classList.add('hidden');
    placeholder.classList.remove('hidden');
    downloadBtn.disabled = true;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

function sanitizeFilename(name) {
    return name.trim().replace(/\s+/g, '-').replace(/[^\w\-\u0600-\u06FF]/g, '') || 'student';
}

async function exportCanvasBlob({ type = 'image/jpeg', targetBytes = 0.9 * 1024 * 1024, minQuality = 0.55, maxQuality = 0.92, maxRounds = 8 } = {}) {
    const toBlob = (quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    let low = minQuality;
    let high = maxQuality;
    let bestBlob = await toBlob(high);
    if (!bestBlob) throw new Error('Failed to export certificate image.');
    if (bestBlob.size <= targetBytes) return bestBlob;

    for (let i = 0; i < maxRounds; i += 1) {
        const quality = (low + high) / 2;
        const blob = await toBlob(quality);
        if (!blob) break;
        if (blob.size <= targetBytes) {
            bestBlob = blob;
            low = quality;
        } else {
            high = quality;
        }
        if (high - low < 0.005) break;
    }
    return bestBlob;
}

function triggerDownload(href, filename) {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = href;
    a.download = filename;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

downloadBtn?.addEventListener('click', async () => {
    if (!hasGenerated) return;
    const filename = `certificate-${sanitizeFilename(currentStudentName)}.jpg`;
    try {
        const blob = await exportCanvasBlob({ type: 'image/jpeg', targetBytes: 0.9 * 1024 * 1024 });
        const url = URL.createObjectURL(blob);
        triggerDownload(url, filename);
        showToast('downloading....');
        setTimeout(() => URL.revokeObjectURL(url), 15000);
    } catch (err) {
        console.error(err);
        showToast('Could not download certificate. Please try again.');
    }
});

if (dateInput) dateInput.value = getLocalDateStr();
