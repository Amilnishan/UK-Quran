import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  clampInt,
  escapeHtml,
  formatDateKey,
  getLocalDateStr,
  getLocalMonthPrefix,
  toAuthPassword
} from '../JavaScript/core/utils.js';
import {
  aggregateMonthlyLogs,
  calculateAvgGrade,
  getMostFrequent
} from '../Components/Report/report-helpers.js';
import { LEVEL1_ROUNDS, LEVEL2_ROUNDS } from '../Components/Learn-Arabic/game-content.js';
import { getTracingLetters } from '../Components/Learn-Arabic/tracing-strokes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, exts) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', '.venv', 'node_modules', 'audios', 'videos', 'images'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full, exts));
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results;
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

// 1. JS Syntax Check (node --check)
test('All JS files pass node --check syntax validation', () => {
  const jsFiles = walk(ROOT, ['.js', '.mjs']).filter((f) => !f.endsWith('NotoNaskhArabic-Regular-normal.js'));
  assert.ok(jsFiles.length >= 20, `Expected >=20 JS files, found ${jsFiles.length}`);
  for (const file of jsFiles) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  }
});

// 2. Relative Path & Link Integrity
test('All local href/src/import paths in HTML and JS resolve on disk', () => {
  const htmlFiles = walk(ROOT, ['.html']);
  const jsFiles = walk(ROOT, ['.js']).filter((f) => !f.endsWith('NotoNaskhArabic-Regular-normal.js'));
  const broken = [];

  const checkTarget = (fromFile, rawTarget) => {
    if (!rawTarget || rawTarget.includes('${')) return;
    if (/^(https?:|mailto:|upi:|data:|blob:|#|javascript:)/i.test(rawTarget)) return;
    const clean = rawTarget.split('?')[0].split('#')[0];
    if (!clean) return;
    const resolved = clean.startsWith('/')
      ? path.join(ROOT, clean.slice(1))
      : path.resolve(path.dirname(fromFile), clean);
    if (!fs.existsSync(resolved)) {
      broken.push(`${path.relative(ROOT, fromFile)} -> ${rawTarget}`);
    }
  };

  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const m of content.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
      checkTarget(file, m[1]);
    }
    for (const m of content.matchAll(/import\s+[^'"]*['"](\.[^'"]+)['"]/g)) {
      checkTarget(file, m[1]);
    }
  }

  for (const file of jsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const m of content.matchAll(/import\s+[^'"]*['"](\.[^'"]+)['"]/g)) {
      checkTarget(file, m[1]);
    }
  }

  for (const file of walk(ROOT, ['.css'])) {
    const content = fs.readFileSync(file, 'utf8');
    for (const m of content.matchAll(/url\(([^)]+)\)/gi)) {
      const raw = m[1].replace(/^['"]|['"]$/g, '').trim();
      if (raw && !raw.startsWith('data:') && !raw.startsWith('http')) {
        // style.css lives at root and includes both root-relative and ../../ fallback rules for subpages
        if (path.basename(file) === 'style.css' && raw.startsWith('../../')) continue;
        checkTarget(file, raw);
      }
    }
  }

  assert.deepEqual(broken, [], `Broken local references:\n${broken.join('\n')}`);
});

// 3. HTML Sanity Checks
test('HTML files contain no <label1> or unbalanced </header> tags', () => {
  const htmlFiles = walk(ROOT, ['.html']);
  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/<label1\b/i.test(content), false, `Found <label1> in ${path.relative(ROOT, file)}`);
    const opens = (content.match(/<header\b/gi) || []).length;
    const closes = (content.match(/<\/header>/gi) || []).length;
    assert.equal(opens, closes, `Mismatched <header> (${opens}) / </header> (${closes}) in ${path.relative(ROOT, file)}`);
  }
});

// 4. Test Firebase Isolation
test('firebase-config.js routes localhost/127.0.0.1 to uk-quran-lms-test', () => {
  const cfgText = fs.readFileSync(path.join(ROOT, 'JavaScript', 'firebase-config.js'), 'utf8');
  assert.ok(cfgText.includes('uk-quran-lms-test'), 'Missing test Firebase config');
  assert.ok(cfgText.includes('hostname === "localhost"') && cfgText.includes('hostname === "127.0.0.1"'), 'Missing localhost check');
  assert.ok(cfgText.includes('isTestEnvironment ? testFirebaseConfig : prodFirebaseConfig'), 'Missing test/prod switch');
});

// 5. Core Utils Unit Tests
test('Local date helpers avoid UTC midnight shift', () => {
  const d = new Date(2026, 11, 13, 0, 15, 0); // Dec 13, 2026 00:15 local
  assert.equal(getLocalDateStr(d), '2026-12-13');
  assert.equal(getLocalMonthPrefix(d), '2026-12');
  assert.equal(formatDateKey('2026-12-05', 'en-GB', { day: '2-digit', month: 'short' }), '05 Dec');
});

test('escapeHtml neutralizes XSS and apostrophes', () => {
  assert.equal(escapeHtml(`Sa'd <script>"alert"</script>`), 'Sa&#39;d &lt;script&gt;&quot;alert&quot;&lt;/script&gt;');
});

test('toAuthPassword and clampInt behave as expected', () => {
  assert.equal(toAuthPassword('1234'), '123400');
  assert.equal(toAuthPassword('123456'), '123456');
  assert.equal(clampInt('999', 0, 604), 604);
  assert.equal(clampInt('-5', 0, 604), 0);
  assert.equal(clampInt('abc', 0, 604), 0);
});

// 6. Report Helpers Unit Tests
test('Report aggregation & grading helpers work accurately', () => {
  assert.equal(calculateAvgGrade([]), '-');
  assert.equal(calculateAvgGrade(['Excellent work', 'Masha Allah']), 'Excellent');
  assert.equal(calculateAvgGrade(['Good', 'Nice']), 'Good');
  assert.equal(getMostFrequent(['Good', 'Excellent', 'Good']), 'Good');

  const students = { s1: { name: 'Ali' }, s2: { name: 'Zaid' } };
  const logs = {
    '2026-12-01': {
      s1: { isPresent: true, newPages: 2, rev: 5, remarks: 'Good' },
      s2: { isPresent: false, newPages: 0, rev: 0, remarks: '' }
    },
    '2026-11-30': {
      s1: { isPresent: true, newPages: 10, rev: 10, remarks: 'Old month' }
    }
  };
  const { totals, allRemarksList } = aggregateMonthlyLogs(students, logs, '2026-12');
  assert.equal(totals.s1.present, 1);
  assert.equal(totals.s1.newPages, 2);
  assert.equal(totals.s1.rev, 5);
  assert.equal(totals.s2.absent, 1);
  assert.deepEqual(allRemarksList, ['Good']);
});

// 7. Learn-Arabic Datasets & Tracing Modes
test('Learn-Arabic rounds and all 5 tracing modes load completely', () => {
  assert.equal(LEVEL1_ROUNDS.length, 4);
  assert.equal(LEVEL2_ROUNDS.length, 4);
  for (const mode of ['plain', 'fathah', 'kesrah', 'dammah', 'sukoon']) {
    const letters = getTracingLetters(mode);
    assert.equal(letters.length, 28, `Mode ${mode} should have 28 letters`);
    assert.ok(letters[0].guideDots.length > 0, `Mode ${mode} missing guideDots`);
  }
});

// 8. Audio File Integrity Check (valid MP3 headers)
test('All Learn-Arabic .mp3 files are true MP3-encoded audio (no mislabeled OggS)', () => {
  const audioRoot = path.join(ROOT, 'audios');
  const mp3Files = [];
  const collectMp3 = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collectMp3(full);
      else if (entry.name.toLowerCase().endsWith('.mp3')) mp3Files.push(full);
    }
  };
  collectMp3(audioRoot);
  assert.ok(mp3Files.length >= 200, `Expected >=200 mp3 files, found ${mp3Files.length}`);

  const badFiles = [];
  for (const file of mp3Files) {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    const isId3 = bytesRead >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
    const isMpegFrame = bytesRead >= 2 && buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0;
    if (!isId3 && !isMpegFrame) {
      badFiles.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(badFiles, [], `Invalid/non-MP3 audio files:\n${badFiles.join('\n')}`);
});

console.log(`\nAll ${passed} verification suites passed.`);
