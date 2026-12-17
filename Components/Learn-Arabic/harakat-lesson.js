/**
 * Shared lesson list controller for Fat-hah, Kes-rah, Damm-ah, and Su-koon pages.
 */

export const ARABIC_LETTERS_28 = [
    ['أ', 'Alif'], ['ب', 'Ba'], ['ت', 'Ta'], ['ث', 'Tha'],
    ['ج', 'Jeem'], ['ح', 'Haa'], ['خ', 'Khaa'], ['د', 'Dal'],
    ['ذ', 'Thal'], ['ر', 'Ra'], ['ز', 'Zay'], ['س', 'Seen'],
    ['ش', 'Sheen'], ['ص', 'Saad'], ['ض', 'Dad'], ['ط', 'Taa'],
    ['ظ', 'Dhaa'], ['ع', 'Ain'], ['غ', 'Ghain'], ['ف', 'Fa'],
    ['ق', 'Qaf'], ['ك', 'Kaf'], ['ل', 'Lam'], ['م', 'Meem'],
    ['ن', 'Nun'], ['هـ', 'Ha'], ['و', 'Waw'], ['ي', 'Ya']
];

const HARAKAT_CONFIG = {
    fathah: { mark: '\u064e', tracingPage: 'tracingFat-hah.html' },
    kesrah: { mark: '\u0650', tracingPage: 'tracingKes-rah.html' },
    dammah: { mark: '\u064f', tracingPage: 'tracingDammah.html' },
    sukoon: { mark: '\u0652', tracingPage: 'tracing-sukoon.html' }
};

const mode = document.body.dataset.harakat || 'fathah';
const config = HARAKAT_CONFIG[mode] || HARAKAT_CONFIG.fathah;

document.getElementById('btn-back')?.addEventListener('click', () => {
    window.location.href = 'level2.html';
});

const letterList = document.getElementById('letter-list');
if (letterList) {
    const fragment = document.createDocumentFragment();
    ARABIC_LETTERS_28.forEach(([char, name], index) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'la-letter-row';
        row.innerHTML = `
            <span class="la-letter-glyph" lang="ar" dir="rtl">${char}${config.mark}</span>
            <span class="la-letter-info">
                <h2>${name}</h2>
                <p>Learn to recognize and write</p>
            </span>
            <svg class="la-letter-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
        `;
        row.addEventListener('click', () => {
            window.location.href = `${config.tracingPage}?letter=${index}`;
        });
        fragment.appendChild(row);
    });
    letterList.appendChild(fragment);
}
