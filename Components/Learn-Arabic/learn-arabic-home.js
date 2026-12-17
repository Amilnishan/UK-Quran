import { initSideMenu } from "../../JavaScript/core/ui-shell.js";

const isGuest = sessionStorage.getItem('isGuest') === 'true';

initSideMenu({
    role: isGuest ? 'guest' : 'student',
    activeKey: 'btn-menu-learn-arabic'
});

const LETTERS = [
    { char: 'أ', enName: 'Alif', arName: 'ألف' },
    { char: 'ب', enName: 'Ba', arName: 'باء' },
    { char: 'ت', enName: 'Ta', arName: 'تاء' },
    { char: 'ث', enName: 'Tha', arName: 'ثاء' },
    { char: 'ج', enName: 'Jeem', arName: 'جيم' },
    { char: 'ح', enName: 'Haa', arName: 'حاء' },
    { char: 'خ', enName: 'Khaa', arName: 'خاء' },
    { char: 'د', enName: 'Dal', arName: 'دال' },
    { char: 'ذ', enName: 'Thal', arName: 'ذال' },
    { char: 'ر', enName: 'Ra', arName: 'راء' },
    { char: 'ز', enName: 'Zay', arName: 'زاي' },
    { char: 'س', enName: 'Seen', arName: 'سين' },
    { char: 'ش', enName: 'Sheen', arName: 'شين' },
    { char: 'ص', enName: 'Saad', arName: 'صاد' },
    { char: 'ض', enName: 'Dad', arName: 'ضاد' },
    { char: 'ط', enName: 'Taa', arName: 'طاء' },
    { char: 'ظ', enName: 'Dhaa', arName: 'ظاء' },
    { char: 'ع', enName: 'Ain', arName: 'عين' },
    { char: 'غ', enName: 'Ghain', arName: 'غين' },
    { char: 'ف', enName: 'Fa', arName: 'فاء' },
    { char: 'ق', enName: 'Qaf', arName: 'قاف' },
    { char: 'ك', enName: 'Kaf', arName: 'كاف' },
    { char: 'ل', enName: 'Lam', arName: 'لام' },
    { char: 'م', enName: 'Meem', arName: 'ميم' },
    { char: 'ن', enName: 'Nun', arName: 'نون' },
    { char: 'هـ', enName: 'Ha', arName: 'هاء' },
    { char: 'و', enName: 'Waw', arName: 'واو' },
    { char: 'ي', enName: 'Ya', arName: 'ياء' }
];

const letterList = document.getElementById('letter-list');
const levelActions = document.getElementById('level-actions');
const learnBtn = document.getElementById('learn-arabic-letters-btn');
const level1ExamBtn = document.getElementById('level1-exam-btn');
const laHero = document.getElementById('la-hero');
const level2Hero = document.getElementById('level2-hero');
const level2Actions = document.getElementById('level2-actions');
const learnHarakatBtn = document.getElementById('learn-arabic-harakat-btn');
const level2ExamBtn = document.getElementById('level2-exam-btn');

const level3Hero = document.getElementById('level3-hero');
const level3Actions = document.getElementById('level3-actions');
const level3LetterList = document.getElementById('level3-letter-list');
const learnConnectedArabicLettersBtn = document.getElementById('learn-connected-arabic-letters-btn');
const level3ExamBtn = document.getElementById('level3-exam-btn');

let viewState = 'closed';
let level2Open = false;
let level3ViewState = 'closed';

function setView(state) {
    viewState = state;
    laHero.classList.toggle('open', state !== 'closed');
    levelActions.style.display = state === 'menu' ? 'flex' : 'none';
    levelActions.style.paddingTop = state === 'menu' ? '16px' : '0';
    levelActions.style.marginTop = state === 'menu' ? '4px' : '0';
    letterList.style.display = state === 'letters' ? 'flex' : 'none';
    learnBtn.style.textAlign = 'left';
    learnBtn.style.justifyContent = 'flex-start';
    learnBtn.style.alignItems = 'center';
    learnBtn.style.display = 'flex';
}

const l1Fragment = document.createDocumentFragment();
LETTERS.forEach((letter, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'letter-row';
    row.innerHTML = `
        <div class="letter-glyph">${letter.char}</div>
        <div class="letter-info">
            <h4>${letter.enName}</h4>
            <p>Learn to recognize and write</p>
        </div>
        <svg class="letter-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    `;
    row.addEventListener('click', () => { window.location.href = `tracing.html?letter=${index}`; });
    l1Fragment.appendChild(row);
});
letterList?.appendChild(l1Fragment);

laHero?.addEventListener('click', () => {
    setView(viewState === 'closed' || viewState === 'letters' ? 'menu' : 'closed');
});
learnBtn?.addEventListener('click', (e) => { e.stopPropagation(); setView('letters'); });
level1ExamBtn?.addEventListener('click', (e) => { e.stopPropagation(); window.location.href = 'game-level-1.html'; });

level2Hero?.addEventListener('click', () => {
    level2Open = !level2Open;
    level2Hero.classList.toggle('open', level2Open);
    level2Actions.style.display = level2Open ? 'flex' : 'none';
    level2Actions.style.paddingTop = level2Open ? '16px' : '0';
    level2Actions.style.marginTop = level2Open ? '4px' : '0';
});
learnHarakatBtn?.addEventListener('click', (e) => { e.stopPropagation(); window.location.href = 'level2.html'; });
level2ExamBtn?.addEventListener('click', (e) => { e.stopPropagation(); window.location.href = 'game-level-2.html'; });

function setLevel3View(state) {
    level3ViewState = state;
    level3Hero.classList.toggle('open', state !== 'closed');
    level3Actions.style.display = state === 'menu' ? 'flex' : 'none';
    level3Actions.style.paddingTop = state === 'menu' ? '16px' : '0';
    level3Actions.style.marginTop = state === 'menu' ? '4px' : '0';
    level3LetterList.style.display = state === 'letters' ? 'flex' : 'none';
}

level3Hero?.addEventListener('click', () => {
    setLevel3View(level3ViewState === 'closed' || level3ViewState === 'letters' ? 'menu' : 'closed');
});
learnConnectedArabicLettersBtn?.addEventListener('click', (e) => { e.stopPropagation(); setLevel3View('letters'); });

const l3Letters = window.Level3Letters || [];
const l3Fragment = document.createDocumentFragment();
l3Letters.forEach((letter, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'letter-row';
    row.innerHTML = `
        <div class="letter-glyph">${letter.display}</div>
        <div class="letter-info">
            <h4>${letter.name}</h4>
            <p>Learn connected forms</p>
        </div>
        <svg class="letter-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    `;
    row.addEventListener('click', () => { window.location.href = `level3.html?letter=${index}`; });
    l3Fragment.appendChild(row);
});
level3LetterList?.appendChild(l3Fragment);

level3ExamBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    window.location.href = 'game-level-3.html';
});

document.getElementById('btn-back')?.addEventListener('click', () => {
    window.location.href = isGuest ? '../Guest/guest.html' : '../Student/student.html';
});
