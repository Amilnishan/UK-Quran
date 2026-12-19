import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SideMenu } from '../components/SideMenu';
import { useToast } from '../contexts/ToastContext';
import { getLocalDateStr } from '../lib/utils';

const BASE_W = 1491;
const BASE_H = 1055;
const RENDER_SCALE = 2;
const BG_SRC = '/certificate-bg.png';
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F]/;

const LAYOUT = {
  name: {
    centerX: 745,
    baselineY: 668,
    maxWidth: 860,
    maxFontSize: 66,
    minFontSize: 26,
    color: '#0E2A5A',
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
} as const;

function isArabicText(str: string): boolean {
  return ARABIC_RE.test(str);
}

function formatDate(isoDateStr: string): string {
  const [y, m, d] = isoDateStr.split('-');
  return `${d}/${m}/${y}`;
}

function sanitizeFilename(name: string): string {
  return name.trim().replace(/\s+/g, '-').replace(/[^\w\-\u0600-\u06FF]/g, '') || 'student';
}

function waitForFonts(): Promise<void> {
  if (!document.fonts) return Promise.resolve();
  const specs = [
    '600 66px "Cinzel"',
    '600 40px "Noto Naskh Arabic"',
    '600 27px "Poppins"',
    '500 22px "Poppins"'
  ];
  return Promise.all(specs.map((f) => document.fonts.load(f)))
    .then(() => document.fonts.ready)
    .then(() => undefined);
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontFamily: string,
  weight: string,
  maxWidth: number,
  maxSize: number,
  minSize: number
): number {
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

function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  baselineY: number,
  opts: {
    fontFamily: string;
    weight?: string;
    maxWidth: number;
    maxFontSize?: number;
    minFontSize?: number;
    color: string;
    fixedSize?: number;
  }
): void {
  const size =
    opts.fixedSize ??
    fitFontSize(
      ctx,
      text,
      opts.fontFamily,
      opts.weight ?? '',
      opts.maxWidth,
      opts.maxFontSize ?? 40,
      opts.minFontSize ?? 12
    );
  ctx.font = `${opts.weight ? `${opts.weight} ` : ''}${size}px "${opts.fontFamily}"`;
  ctx.fillStyle = opts.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, cx, baselineY);
}

async function exportCanvasBlob(
  canvas: HTMLCanvasElement,
  targetBytes = 0.9 * 1024 * 1024,
  minQuality = 0.55,
  maxQuality = 0.92,
  maxRounds = 8
): Promise<Blob> {
  const toBlob = (quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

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

export function CertificateGeneratorPage() {
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [juzName, setJuzName] = useState('');
  const [certDate, setCertDate] = useState(() => getLocalDateStr());

  const [errName, setErrName] = useState('');
  const [errJuz, setErrJuz] = useState('');
  const [errDate, setErrDate] = useState('');

  const [generating, setGenerating] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [generatedName, setGeneratedName] = useState('');

  const loadBackground = (): Promise<HTMLImageElement> => {
    if (bgImageRef.current) return Promise.resolve(bgImageRef.current);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        bgImageRef.current = img;
        resolve(img);
      };
      img.onerror = () => reject(new Error('Could not load certificate artwork.'));
      img.src = BG_SRC;
    });
  };

  useEffect(() => {
    loadBackground().catch((err) => console.warn(err));
  }, []);

  const handleGenerate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrName('');
    setErrJuz('');
    setErrDate('');

    const trimmedName = studentName.trim();
    const trimmedJuz = juzName.trim();
    let valid = true;

    if (!trimmedName) {
      setErrName("Please enter the student's name.");
      valid = false;
    }
    if (!trimmedJuz) {
      setErrJuz('Please enter the Juz name.');
      valid = false;
    }
    if (!certDate) {
      setErrDate('Please select a date.');
      valid = false;
    }

    if (!valid) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    setGenerating(true);
    try {
      await waitForFonts();
      const bgImg = await loadBackground();

      canvas.width = BASE_W * RENDER_SCALE;
      canvas.height = BASE_H * RENDER_SCALE;
      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
      ctx.clearRect(0, 0, BASE_W, BASE_H);
      ctx.drawImage(bgImg, 0, 0, BASE_W, BASE_H);

      const nameIsArabic = isArabicText(trimmedName);
      drawCenteredText(ctx, trimmedName, LAYOUT.name.centerX, LAYOUT.name.baselineY, {
        fontFamily: nameIsArabic ? LAYOUT.name.fontArabic : LAYOUT.name.fontEnglish,
        weight: nameIsArabic ? '600' : '500',
        maxWidth: LAYOUT.name.maxWidth,
        maxFontSize: LAYOUT.name.maxFontSize,
        minFontSize: LAYOUT.name.minFontSize,
        color: LAYOUT.name.color
      });

      const juzIsArabic = isArabicText(trimmedJuz);
      drawCenteredText(ctx, trimmedJuz, LAYOUT.juz.centerX, LAYOUT.juz.baselineY, {
        fontFamily: juzIsArabic ? LAYOUT.juz.fontArabic : LAYOUT.juz.fontEnglish,
        weight: LAYOUT.juz.weight,
        maxWidth: LAYOUT.juz.maxWidth,
        maxFontSize: LAYOUT.juz.maxFontSize,
        minFontSize: LAYOUT.juz.minFontSize,
        color: LAYOUT.juz.color
      });

      drawCenteredText(ctx, formatDate(certDate), LAYOUT.date.centerX, LAYOUT.date.baselineY, {
        fontFamily: LAYOUT.date.font,
        weight: LAYOUT.date.weight,
        maxWidth: LAYOUT.date.maxWidth,
        fixedSize: LAYOUT.date.fontSize,
        color: LAYOUT.date.color
      });

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      setGeneratedName(trimmedName);
      setHasGenerated(true);
      showToast('Certificate Generated.');
    } catch (err) {
      console.error(err);
      showToast('Could not generate certificate.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleReset = () => {
    setStudentName('');
    setJuzName('');
    setCertDate(getLocalDateStr());
    setErrName('');
    setErrJuz('');
    setErrDate('');
    setHasGenerated(false);
    setGeneratedName('');
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasGenerated) return;

    const filename = `certificate-${sanitizeFilename(generatedName)}.jpg`;
    try {
      const blob = await exportCanvasBlob(canvas, 0.9 * 1024 * 1024);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('downloading....');
      window.setTimeout(() => URL.revokeObjectURL(url), 15000);
    } catch (err) {
      console.error(err);
      showToast('Could not download certificate. Please try again.', 'error');
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#f5f3ee] pb-12">
      <header className="relative bg-gradient-to-br from-[#0E2A5A] via-[#173d7a] to-[#0E2A5A] px-6 py-8 text-center text-white shadow-lg">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="absolute right-6 top-6 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-white/18 text-[22px] text-white transition-colors hover:bg-white/28"
        >
          ☰
        </button>

        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center">
          <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
            <path
              d="M24 2 L28 20 L46 24 L28 28 L24 46 L20 28 L2 24 L20 20 Z"
              fill="#f3d98b"
            />
          </svg>
        </div>
        <p className="m-0 text-xs uppercase tracking-[0.22em] text-[#f3d98b]">
          UK &middot; Qur&apos;an Learning
        </p>
        <h1 className="m-0 mt-1 text-2xl font-semibold sm:text-3xl" style={{ fontFamily: 'Cinzel, serif' }}>
          Certificate Generator
        </h1>
      </header>

      <main className="mx-auto mt-6 grid w-full max-w-[1200px] grid-cols-1 gap-6 px-4 lg:grid-cols-[380px_1fr]">
        {/* Form Panel */}
        <section className="rounded-2xl border border-[#e6dec8] bg-white p-6 shadow-sm">
          <h2 className="m-0 mb-5 text-lg font-bold text-[#0E2A5A]">Certificate Details</h2>

          <form onSubmit={(e) => void handleGenerate(e)} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="studentName" className="text-xs font-semibold text-slate-700">
                Student Name
              </label>
              <input
                id="studentName"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. MUHAMMED / محمد"
                autoComplete="off"
                className={`rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                  errName
                    ? 'border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-[#c9a227] focus:ring-[#c9a227]/20'
                }`}
              />
              {errName && <span className="text-xs text-red-600">{errName}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="juzName" className="text-xs font-semibold text-slate-700">
                Juz Completed
              </label>
              <input
                id="juzName"
                type="text"
                value={juzName}
                onChange={(e) => setJuzName(e.target.value)}
                placeholder="e.g. THABARK / تبارك"
                autoComplete="off"
                className={`rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                  errJuz
                    ? 'border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-[#c9a227] focus:ring-[#c9a227]/20'
                }`}
              />
              {errJuz && <span className="text-xs text-red-600">{errJuz}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="certDate" className="text-xs font-semibold text-slate-700">
                Date
              </label>
              <input
                id="certDate"
                type="date"
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className={`rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                  errDate
                    ? 'border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-[#c9a227] focus:ring-[#c9a227]/20'
                }`}
              />
              {errDate && <span className="text-xs text-red-600">{errDate}</span>}
            </div>

            <div className="mt-2 flex gap-2.5">
              <button
                type="submit"
                disabled={generating}
                className="flex-1 cursor-pointer rounded-xl border-0 bg-gradient-to-br from-[#d4af37] to-[#b8912f] px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-65"
              >
                {generating ? 'Generating…' : 'Generate Certificate'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </form>
        </section>

        {/* Preview Panel */}
        <section className="rounded-2xl border border-[#e6dec8] bg-white p-6 shadow-sm">
          <h2 className="m-0 mb-5 text-lg font-bold text-[#0E2A5A]">Preview</h2>

          <div className="relative flex aspect-[1491/1055] w-full items-center justify-center overflow-hidden rounded-xl border border-[#e6dec8] bg-[#faf8f3]">
            <canvas
              ref={canvasRef}
              className={`h-full w-full object-contain ${hasGenerated ? 'block' : 'hidden'}`}
            />
            {!hasGenerated && (
              <div className="flex flex-col items-center gap-3 p-6 text-center text-slate-500">
                <svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">
                  <rect
                    x="6"
                    y="6"
                    width="52"
                    height="52"
                    rx="4"
                    fill="none"
                    stroke="#c9a227"
                    strokeWidth="2"
                    opacity="0.6"
                  />
                  <path
                    d="M6 44 L22 28 L32 38 L44 24 L58 40"
                    fill="none"
                    stroke="#c9a227"
                    strokeWidth="2"
                    opacity="0.6"
                  />
                  <circle cx="20" cy="18" r="4" fill="#c9a227" opacity="0.6" />
                </svg>
                <p className="m-0 text-sm">Your certificate preview will appear here</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={!hasGenerated}
              onClick={() => void handleDownload()}
              className="w-full cursor-pointer rounded-xl border-0 bg-[#0E2A5A] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#163a7a] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            >
              Download Certificate
            </button>
          </div>
        </section>
      </main>

      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        role="teacher"
        activeKey="cert-generator"
        title="Menu"
      />
    </div>
  );
}
