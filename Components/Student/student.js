import { ref, get, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "../../JavaScript/firebase-config.js";
import { requireStudent } from "../../JavaScript/core/auth.js";
import { initDonateModal, initSideMenu } from "../../JavaScript/core/ui-shell.js";
import {
    MAX_QURAN_PAGES,
    clampInt,
    escapeHtml,
    formatDateKey,
    getLocalDateStr,
    getLocalMonthPrefix,
    lockBodyScroll,
    populateNumberSelect,
    showToast,
    unlockBodyScroll
} from "../../JavaScript/core/utils.js";

let myStudentId = null;
let myTeacherUid = null;
let myName = 'Student';
let isPresent = false;

const todayStr = getLocalDateStr();
const currentMonthPrefix = getLocalMonthPrefix();

// UI Elements
const headerName = document.getElementById('student-header-name');
const headerId = document.getElementById('student-header-id');
const greetingText = document.getElementById('greeting-text');
const monthText = document.getElementById('current-month-text');
const historyTable = document.getElementById('modal-history-table-body');
const monthlyModal = document.getElementById('modal-monthly-progress');
const btnViewMonthly = document.getElementById('btn-view-monthly-progress');
const btnCloseMonthly = document.getElementById('btn-close-monthly-progress');
const btnMarkPresent = document.getElementById('btn-mark-present');
const btnMarkAbsent = document.getElementById('btn-mark-absent');
const inpNew = document.getElementById('inp-new');
const inpRev = document.getElementById('inp-rev');
const inpRevHeardBy = document.getElementById('inp-rev-heard-by');
const btnSubmit = document.getElementById('btn-submit-progress');

populateNumberSelect(inpNew, 0, MAX_QURAN_PAGES);
populateNumberSelect(inpRev, 0, MAX_QURAN_PAGES);

const sideMenu = initSideMenu({ role: 'student', activeKey: 'btn-menu-home' });
initDonateModal({ onOpen: () => sideMenu?.closeMenu() });

requireStudent(({ studentId, teacherUid, studentData }) => {
    myStudentId = studentId;
    myTeacherUid = teacherUid;
    myName = studentData.name || 'Student';

    if (headerId) headerId.innerText = `ID: ${myStudentId}`;
    if (headerName) headerName.innerText = myName;
    if (greetingText) greetingText.innerText = `Assalamu Alaikum, ${myName.split(' ')[0]}!`;
    if (monthText) {
        monthText.innerText = `Submit your progress for ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}.`;
    }

    loadTodayData();
    loadMonthlyHistory();
});

function updatePresentUI() {
    btnMarkPresent?.classList.toggle('active-p', isPresent);
    btnMarkAbsent?.classList.toggle('active-a', !isPresent);
}

function loadTodayData() {
    const todayRef = ref(database, `teachers/${myTeacherUid}/logs/${todayStr}/${myStudentId}`);
    get(todayRef).then((snap) => {
        if (!snap.exists()) return;
        const data = snap.val();
        isPresent = data.isPresent === true;
        updatePresentUI();
        populateNumberSelect(inpNew, data.newPages || 0, MAX_QURAN_PAGES);
        populateNumberSelect(inpRev, data.rev || 0, MAX_QURAN_PAGES);
        if (inpRevHeardBy) inpRevHeardBy.value = data.revHeardBy || '';
        if (btnSubmit) btnSubmit.innerText = 'Update Progress';
    }).catch((err) => console.error('Failed to load today data:', err));
}

function getCurrentMonthDateKeys() {
    const [yearStr, monthStr] = currentMonthPrefix.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const daysInMonth = new Date(year, month, 0).getDate();
    const dates = [];
    for (let day = daysInMonth; day >= 1; day--) {
        dates.push(`${currentMonthPrefix}-${String(day).padStart(2, '0')}`);
    }
    return dates;
}

function loadMonthlyHistory() {
    if (!myTeacherUid || !myStudentId || !historyTable) return;

    const sortedDates = getCurrentMonthDateKeys();
    Promise.all(
        sortedDates.map((dateKey) =>
            get(ref(database, `teachers/${myTeacherUid}/logs/${dateKey}/${myStudentId}`))
                .then((snap) => ({ dateKey, entry: snap.exists() ? snap.val() : null }))
        )
    ).then((results) => {
        historyTable.innerHTML = '';
        let hasData = false;
        const fragment = document.createDocumentFragment();

        results.forEach(({ dateKey, entry }) => {
            if (!entry) return;
            hasData = true;

            const p = entry.isPresent ? '1' : '0';
            const a = !entry.isPresent ? '1' : '0';
            const pStyle = entry.isPresent ? 'color: #137333; font-weight:bold;' : '';
            const aStyle = !entry.isPresent ? 'color: #b71c1c; font-weight:bold; background:#ffebee;' : '';
            const rmk = entry.remarks ? entry.remarks.trim() : '';
            const formattedDate = formatDateKey(dateKey, 'en-GB', { day: '2-digit', month: 'short' });

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="sticky-col" style="font-size:11px;">${escapeHtml(formattedDate)}</td>
                <td>${entry.newPages > 0 ? entry.newPages : ''}</td>
                <td>${entry.rev > 0 ? entry.rev : ''}</td>
                <td style="${pStyle}">${p}</td>
                <td style="${aStyle}">${a}</td>
                <td style="font-size:11px; ${rmk ? 'color:#1b5e20;' : ''}">${escapeHtml(rmk)}</td>
            `;
            fragment.appendChild(tr);
        });

        historyTable.appendChild(fragment);

        if (!hasData) {
            historyTable.innerHTML = '<tr><td colspan="6" style="padding:20px; color:#888;">No history yet for this month.</td></tr>';
        }
    }).catch((err) => console.error('Failed to load monthly history:', err));
}

// Monthly Modal History State
function pushModalState() {
    if (!history.state || !history.state.modalOpen) {
        history.pushState({ modalOpen: true }, '');
    }
}

function closeMonthlyModal() {
    if (!monthlyModal || monthlyModal.classList.contains('hidden')) return;
    monthlyModal.classList.add('hidden');
    unlockBodyScroll();
}

function closeMonthlyModalWithHistory() {
    if (history.state && history.state.modalOpen) {
        history.back();
    } else {
        closeMonthlyModal();
    }
}

btnMarkPresent?.addEventListener('click', () => { isPresent = true; updatePresentUI(); });
btnMarkAbsent?.addEventListener('click', () => { isPresent = false; updatePresentUI(); });

btnViewMonthly?.addEventListener('click', () => {
    if (!myTeacherUid) return;
    monthlyModal?.classList.remove('hidden');
    lockBodyScroll();
    pushModalState();
    loadMonthlyHistory();
});

btnCloseMonthly?.addEventListener('click', closeMonthlyModalWithHistory);
monthlyModal?.addEventListener('click', (e) => {
    if (e.target === monthlyModal) closeMonthlyModalWithHistory();
});
window.addEventListener('popstate', () => {
    if (monthlyModal && !monthlyModal.classList.contains('hidden')) {
        closeMonthlyModal();
    }
});

// Dashboard Shortcuts
document.getElementById('btn-open-thajweed')?.addEventListener('click', () => {
    window.location.href = '../Thajweed/thajweed.html';
});
document.getElementById('btn-open-qiraat')?.addEventListener('click', () => {
    window.location.href = '../Qira\'at/qiraat.html';
});
document.getElementById('btn-open-learn-arabic')?.addEventListener('click', () => {
    window.location.href = '../Learn-Arabic/learn-arabic-without-harakat.html';
});

// Submit Progress (field-level update on student's own entry so teacher remarks are preserved)
btnSubmit?.addEventListener('click', async () => {
    if (!myTeacherUid || !myStudentId) return;

    btnSubmit.disabled = true;
    btnSubmit.innerText = 'Saving...';

    const payload = {
        name: myName,
        isPresent,
        newPages: clampInt(inpNew.value, 0, MAX_QURAN_PAGES),
        rev: clampInt(inpRev.value, 0, MAX_QURAN_PAGES),
        revHeardBy: inpRevHeardBy ? inpRevHeardBy.value.trim() : ''
    };

    const studentLogRef = ref(database, `teachers/${myTeacherUid}/logs/${todayStr}/${myStudentId}`);
    try {
        await update(studentLogRef, payload);
        showToast('Progress Saved! Alhamdulillah.');
        btnSubmit.innerText = 'Update Progress';
        loadMonthlyHistory();
    } catch (error) {
        console.error(error);
        showToast('Error saving data.', 'error');
        btnSubmit.innerText = 'Submit Progress';
    } finally {
        btnSubmit.disabled = false;
    }
});
