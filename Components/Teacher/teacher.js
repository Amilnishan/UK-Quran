import { ref, get, update, query, orderByKey, startAt, endAt } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "../../JavaScript/firebase-config.js";
import { requireTeacher } from "../../JavaScript/core/auth.js";
import { initSideMenu } from "../../JavaScript/core/ui-shell.js";
import { MAX_QURAN_PAGES, clampInt, escapeHtml, getLocalDateStr, showToast } from "../../JavaScript/core/utils.js";
import { buildNumberSelectOptions, createTeacherModals } from "./teacher-modals.js";

const BACKFILL_LOOKBACK_DAYS = 14;

let currentTeacherUid = null;
let students = [];
let searchTerm = '';
const todayStr = getLocalDateStr();

// DOM Refs
const studentListContainer = document.getElementById('student-list');
const studentSearchInput = document.getElementById('student-search');
const totalStudentsEl = document.getElementById('total-students');
const presentStudentsEl = document.getElementById('present-students');
const currentDateEl = document.getElementById('current-date');

const btnMarkAll = document.getElementById('btn-mark-all');
const btnSaveReport = document.getElementById('btn-save-report');
const btnSaveLabel = document.getElementById('btn-save-label');
const btnViewReports = document.getElementById('btn-view-reports');

if (currentDateEl) {
    currentDateEl.innerText = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

initSideMenu({ role: 'teacher', activeKey: 'btn-menu-home' });

const modals = createTeacherModals({
    getTeacherUid: () => currentTeacherUid,
    getStudents: () => students,
    setStudents: (next) => { students = next; },
    onStudentsChanged: renderStudents,
    getTodayStr: () => todayStr
});

const userIconSVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="white"/></svg>`;
const trashIconSVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg>`;

requireTeacher((user) => {
    currentTeacherUid = user.uid;
    showLoadingIndicators();
    loadDataFromDB();
});

function showLoadingIndicators() {
    if (totalStudentsEl) totalStudentsEl.innerHTML = '<span class="loader-inline1"></span>';
    if (presentStudentsEl) presentStudentsEl.innerHTML = '<span class="loader-inline1"></span>';
    if (studentListContainer) {
        studentListContainer.innerHTML = '<div class="loader-block"><div class="loader-inline1"></div><div>Loading students...</div></div>';
    }
}

function updateSummaryCounts() {
    if (totalStudentsEl) totalStudentsEl.innerText = String(students.length);
    if (presentStudentsEl) presentStudentsEl.innerText = String(students.filter((s) => s.isPresent).length);
}

function loadDataFromDB() {
    if (!currentTeacherUid) return;

    const studentsRef = ref(database, `teachers/${currentTeacherUid}/students`);
    const todayLogRef = ref(database, `teachers/${currentTeacherUid}/logs/${todayStr}`);

    Promise.all([get(studentsRef), get(todayLogRef)])
        .then(([snapshot, logSnap]) => {
            let loadedStudents = [];
            const rawStudents = {};

            if (snapshot.exists()) {
                snapshot.forEach((child) => {
                    const val = child.val() || {};
                    rawStudents[child.key] = val;
                    loadedStudents.push({
                        id: child.key,
                        name: val.name || 'Student',
                        pin: val.pin || '0000',
                        isPresent: false,
                        newPages: 0,
                        rev: 0,
                        remarks: '',
                        revHeardBy: '',
                        expanded: false,
                        dirty: {}
                    });
                });
            }

            if (logSnap.exists()) {
                const logData = logSnap.val();
                loadedStudents = loadedStudents.map((st) => {
                    const todaysLog = logData[st.id] || {};
                    return {
                        ...st,
                        isPresent: todaysLog.isPresent === true,
                        newPages: Number(todaysLog.newPages) || 0,
                        rev: Number(todaysLog.rev) || 0,
                        remarks: String(todaysLog.remarks || ''),
                        revHeardBy: String(todaysLog.revHeardBy || '')
                    };
                });
            }

            students = loadedStudents;
            renderStudents();
            autoBackfillMissedDays(rawStudents).catch((err) => console.warn('Backfill skipped:', err));
        })
        .catch((err) => {
            console.error(err);
            showToast('Error loading student data', 'error');
            updateSummaryCounts();
        });
}

/**
 * Backfills missing logs over the past 14 days using a single range query,
 * cached per teacher + local day so repeated reloads don't re-query history.
 */
async function autoBackfillMissedDays(rawStudents) {
    const studentIds = Object.keys(rawStudents);
    if (!currentTeacherUid || studentIds.length === 0) return;

    const cacheKey = `ukquran_backfill_${currentTeacherUid}`;
    if (localStorage.getItem(cacheKey) === todayStr) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - BACKFILL_LOOKBACK_DAYS);

    const startDayStr = getLocalDateStr(startDate);
    const endDayStr = getLocalDateStr(yesterday);

    const rangeSnap = await get(query(
        ref(database, `teachers/${currentTeacherUid}/logs`),
        orderByKey(),
        startAt(startDayStr),
        endAt(endDayStr)
    ));

    const existingLogs = rangeSnap.exists() ? rangeSnap.val() : {};
    const updates = {};

    for (let i = 1; i <= BACKFILL_LOOKBACK_DAYS; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = getLocalDateStr(d);
        const dayLog = existingLogs[dayStr] || {};

        studentIds.forEach((studentId) => {
            if (!dayLog[studentId]) {
                updates[`teachers/${currentTeacherUid}/logs/${dayStr}/${studentId}`] = {
                    name: rawStudents[studentId].name || 'Student',
                    isPresent: false,
                    newPages: 0,
                    rev: 0,
                    remarks: ''
                };
            }
        });
    }

    if (Object.keys(updates).length > 0) {
        await update(ref(database), updates);
    }
    localStorage.setItem(cacheKey, todayStr);
}

function getFilteredStudents() {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return students;
    return students.filter((s) => s.name.toLowerCase().includes(term));
}

function renderStudents() {
    if (!studentListContainer) return;
    const fragment = document.createDocumentFragment();
    const visibleStudents = getFilteredStudents();

    if (!visibleStudents.length) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        const p = document.createElement('p');
        p.textContent = searchTerm.trim()
            ? `No student found matching “${searchTerm.trim()}”.`
            : 'No students added yet.';
        emptyState.appendChild(p);
        studentListContainer.innerHTML = '';
        studentListContainer.appendChild(emptyState);
        updateSummaryCounts();
        return;
    }

    visibleStudents.forEach((student) => {
        const safeId = escapeHtml(student.id);
        const safeName = escapeHtml(student.name);
        const safePin = escapeHtml(student.pin);

        const card = document.createElement('div');
        card.className = `student-card ${student.isPresent ? '' : 'absent'}${student.expanded ? ' expanded' : ''}`;
        card.dataset.studentId = student.id;

        card.innerHTML = `
            <div class="sc-top" data-action="toggle-card" data-student-id="${safeId}">
                <div class="sc-info">
                    <div class="av">${userIconSVG}</div>
                    <div>
                        <h4>${safeName}</h4>
                        <p class="student-meta">ID: ${safeId}</p>
                        <p class="student-meta">PIN: ${safePin}</p>
                    </div>
                </div>
                <div class="sc-actions">
                    <div class="toggle-p-a">
                        <button type="button" class="${student.isPresent ? 'active-p' : ''}" data-action="present" data-student-id="${safeId}">P</button>
                        <button type="button" class="${!student.isPresent ? 'active-a' : ''}" data-action="absent" data-student-id="${safeId}">A</button>
                    </div>
                    <button type="button" class="icon-btn-delete" data-action="delete" data-student-id="${safeId}" title="Remove student">
                        ${trashIconSVG}
                    </button>
                </div>
            </div>
            <div class="sc-bottom">
                <div class="progress-row">
                    <div class="progress-item">
                        <span>New Pages</span>
                        <select class="page-select" data-action="new-pages" data-student-id="${safeId}">
                            ${buildNumberSelectOptions(student.newPages || 0)}
                        </select>
                    </div>
                    <div class="progress-item">
                        <span>Revision Pages</span>
                        <select class="page-select" data-action="rev-pages" data-student-id="${safeId}">
                            ${buildNumberSelectOptions(student.rev || 0)}
                        </select>
                    </div>
                </div>
                <div>
                    <label for="heard-by-${safeId}">Revision heard by</label>
                    <input type="text" id="heard-by-${safeId}" class="remark-input" value="${escapeHtml(student.revHeardBy || '')}" data-action="heardby" data-student-id="${safeId}" placeholder="Enter name">
                </div>
                <div>
                    <label for="remark-${safeId}">Remarks</label>
                    <input type="text" id="remark-${safeId}" class="remark-input" placeholder="Remarks..." value="${escapeHtml(student.remarks || '')}" data-action="remark" data-student-id="${safeId}">
                </div>
                <button type="button" class="btn-outline btn-monthly-progress full-width" data-action="monthly-progress" data-student-id="${safeId}">View Monthly Progress</button>
                <button type="button" class="btn-monthly-progress btn-game-result full-width" data-action="game-result" data-student-id="${safeId}">Game Result</button>
            </div>
        `;
        fragment.appendChild(card);
    });

    studentListContainer.innerHTML = '';
    studentListContainer.appendChild(fragment);
    updateSummaryCounts();
}

function updateCardAttendanceDOM(card, isPresent) {
    if (!card) return;
    card.classList.toggle('absent', !isPresent);
    card.querySelector('[data-action="present"]')?.classList.toggle('active-p', isPresent);
    card.querySelector('[data-action="absent"]')?.classList.toggle('active-a', !isPresent);
}

studentSearchInput?.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderStudents();
});

studentListContainer?.addEventListener('click', (e) => {
    const actionTarget = e.target.closest('[data-action]');
    if (!actionTarget) return;

    const action = actionTarget.dataset.action;
    const studentId = actionTarget.dataset.studentId;
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    const card = actionTarget.closest('.student-card');

    if (action === 'present') {
        student.isPresent = true;
        student.dirty.isPresent = true;
        updateCardAttendanceDOM(card, true);
        updateSummaryCounts();
    } else if (action === 'absent') {
        student.isPresent = false;
        student.dirty.isPresent = true;
        updateCardAttendanceDOM(card, false);
        updateSummaryCounts();
    } else if (action === 'toggle-card') {
        if (e.target.closest('.sc-actions')) return;
        student.expanded = !student.expanded;
        card?.classList.toggle('expanded', student.expanded);
    } else if (action === 'delete') {
        modals.openDeleteModal(studentId);
    } else if (action === 'monthly-progress') {
        modals.openStudentProgressModal(studentId);
    } else if (action === 'game-result') {
        modals.openGameResultModal(studentId);
    }
});

studentListContainer?.addEventListener('change', (e) => {
    const newSelect = e.target.closest('[data-action="new-pages"]');
    if (newSelect) {
        const student = students.find((s) => s.id === newSelect.dataset.studentId);
        if (student) {
            student.newPages = clampInt(newSelect.value, 0, MAX_QURAN_PAGES);
            student.dirty.newPages = true;
        }
        return;
    }

    const revSelect = e.target.closest('[data-action="rev-pages"]');
    if (revSelect) {
        const student = students.find((s) => s.id === revSelect.dataset.studentId);
        if (student) {
            student.rev = clampInt(revSelect.value, 0, MAX_QURAN_PAGES);
            student.dirty.rev = true;
        }
    }
});

studentListContainer?.addEventListener('input', (e) => {
    const heardInput = e.target.closest('[data-action="heardby"]');
    if (heardInput) {
        const student = students.find((s) => s.id === heardInput.dataset.studentId);
        if (student) {
            student.revHeardBy = heardInput.value;
            student.dirty.revHeardBy = true;
        }
        return;
    }

    const remarkInput = e.target.closest('[data-action="remark"]');
    if (remarkInput) {
        const student = students.find((s) => s.id === remarkInput.dataset.studentId);
        if (student) {
            student.remarks = remarkInput.value;
            student.dirty.remarks = true;
        }
    }
});

btnMarkAll?.addEventListener('click', () => {
    students.forEach((s) => {
        s.isPresent = true;
        s.dirty.isPresent = true;
    });
    studentListContainer?.querySelectorAll('.student-card').forEach((card) => {
        updateCardAttendanceDOM(card, true);
    });
    updateSummaryCounts();
});

btnViewReports?.addEventListener('click', () => {
    btnViewReports.disabled = true;
    btnViewReports.innerHTML = '<span class="loader-inline1" aria-hidden="true"></span>';
    window.location.href = '../Report/reports.html';
});

/**
 * Concurrency-safe Daily Save:
 * Reads current day's snapshot first so any student progress submitted after the
 * teacher opened the dashboard is preserved unless the teacher explicitly edited that field.
 */
btnSaveReport?.addEventListener('click', async () => {
    if (!currentTeacherUid) return;
    btnSaveReport.disabled = true;
    if (btnSaveLabel) btnSaveLabel.innerText = 'Saving to Database...';

    try {
        const logRef = ref(database, `teachers/${currentTeacherUid}/logs/${todayStr}`);
        const latestSnap = await get(logRef);
        const latestDayData = latestSnap.exists() ? latestSnap.val() : {};

        const mergedPayload = {};
        students.forEach((s) => {
            const remote = latestDayData[s.id] || {};
            mergedPayload[s.id] = {
                name: s.name,
                isPresent: s.dirty.isPresent ? s.isPresent : (remote.isPresent ?? s.isPresent),
                newPages: s.dirty.newPages ? (s.newPages || 0) : (remote.newPages ?? s.newPages ?? 0),
                rev: s.dirty.rev ? (s.rev || 0) : (remote.rev ?? s.rev ?? 0),
                revHeardBy: s.dirty.revHeardBy ? (s.revHeardBy || '') : (remote.revHeardBy ?? s.revHeardBy ?? ''),
                remarks: s.dirty.remarks ? (s.remarks || '') : (remote.remarks ?? s.remarks ?? '')
            };
        });

        await update(logRef, mergedPayload);

        // Sync local state with merged payload & clear dirty flags
        students.forEach((s) => {
            const saved = mergedPayload[s.id];
            if (saved) {
                s.isPresent = saved.isPresent === true;
                s.newPages = Number(saved.newPages) || 0;
                s.rev = Number(saved.rev) || 0;
                s.revHeardBy = saved.revHeardBy || '';
                s.remarks = saved.remarks || '';
            }
            s.dirty = {};
        });
        renderStudents();

        showToast('Daily report saved successfully!', 'success');
        if (btnSaveLabel) btnSaveLabel.innerText = '✅ Saved Successfully!';
        setTimeout(() => {
            if (btnSaveLabel) btnSaveLabel.innerText = 'Save Daily Report';
        }, 2000);
    } catch (err) {
        console.error(err);
        showToast('Could not save report.', 'error');
        if (btnSaveLabel) btnSaveLabel.innerText = 'Save Daily Report';
    } finally {
        btnSaveReport.disabled = false;
    }
});
