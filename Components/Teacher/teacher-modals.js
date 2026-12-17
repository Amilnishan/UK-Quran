import { createUserWithEmailAndPassword, signOut as secondarySignOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, get, set, remove, update, query, orderByKey, startAt, endAt } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database, secondaryAuth } from "../../JavaScript/firebase-config.js";
import { buildStudentAuthEmail } from "../../JavaScript/core/auth.js";
import {
    MAX_QURAN_PAGES,
    clampInt,
    escapeHtml,
    formatDateKey,
    lockBodyScroll,
    showToast,
    toAuthPassword,
    unlockBodyScroll
} from "../../JavaScript/core/utils.js";

const PRECACHED_OPTIONS_TEMPLATE = Array.from(
    { length: MAX_QURAN_PAGES + 1 },
    (_, i) => `<option value="${i}">${i}</option>`
).join('');

export function buildNumberSelectOptions(selectedValue = 0) {
    const val = String(clampInt(selectedValue, 0, MAX_QURAN_PAGES));
    return PRECACHED_OPTIONS_TEMPLATE.replace(`value="${val}"`, `value="${val}" selected`);
}

export function createTeacherModals({ getTeacherUid, getStudents, setStudents, onStudentsChanged, getTodayStr }) {
    // Monthly Progress Modal
    const studentProgressModal = document.getElementById('student-progress-modal');
    const progressModalTitle = document.getElementById('progress-modal-title');
    const progressModalTableBody = document.getElementById('progress-modal-table-body');
    const progressFilterMonth = document.getElementById('progress-filter-month');
    const progressFilterYear = document.getElementById('progress-filter-year');
    const btnCloseProgressModal = document.getElementById('btn-close-progress');
    const btnToggleProgressEdit = document.getElementById('btn-toggle-progress-edit');

    // Progress Date Edit Modal
    const progressDateEditModal = document.getElementById('progress-date-edit-modal');
    const progressEditModalTitle = document.getElementById('progress-edit-modal-title');
    const progressEditDateLabel = document.getElementById('progress-edit-date-label');
    const progressEditNew = document.getElementById('progress-edit-new');
    const progressEditRev = document.getElementById('progress-edit-rev');
    const progressEditPresentBtn = document.getElementById('progress-edit-present');
    const progressEditAbsentBtn = document.getElementById('progress-edit-absent');
    const progressEditRemarks = document.getElementById('progress-edit-remarks');
    const progressEditHeardBy = document.getElementById('progress-edit-heard-by');
    const btnSaveProgressEdit = document.getElementById('btn-save-progress-edit');
    const btnCloseProgressEditModal = document.getElementById('btn-close-progress-edit');

    // Game Result Modal
    const gameResultModal = document.getElementById('game-result-modal');
    const gameResultModalTitle = document.getElementById('game-result-modal-title');
    const gameResultTableBody = document.getElementById('game-result-table-body');
    const btnCloseGameResult = document.getElementById('btn-close-game-result');

    // Add Student Modal
    const btnAddStudent = document.getElementById('btn-add-student');
    const addStudentModal = document.getElementById('add-student-modal');
    const btnCancelAdd = document.getElementById('btn-cancel-add');
    const addStudentForm = document.getElementById('add-student-form');
    const newStudentNameInput = document.getElementById('new-student-name');
    const newStudentNameHint = document.getElementById('new-student-name-hint');
    const newStudentIdInput = document.getElementById('new-student-id');
    const newStudentPinInput = document.getElementById('new-student-pin');
    const newStudentPinHint = document.getElementById('new-student-pin-hint');

    // Delete Student Modal
    const deleteStudentModal = document.getElementById('delete-student-modal');
    const deleteStudentNameEl = document.getElementById('delete-student-name');
    const btnCancelDelete = document.getElementById('btn-cancel-delete');
    const btnConfirmDelete = document.getElementById('btn-confirm-delete');

    let currentProgressStudentId = null;
    let currentProgressLogSnapshot = {};
    let currentProgressEditDateKey = null;
    let isProgressEditMode = false;
    let isProgressEditPresent = false;
    let pendingDeleteId = null;

    // Populate dynamic year dropdown
    if (progressFilterYear) {
        const currentYear = new Date().getFullYear();
        const startYear = Math.min(2026, currentYear - 1);
        const endYear = Math.max(2030, currentYear + 2);
        progressFilterYear.innerHTML = '';
        for (let y = startYear; y <= endYear; y++) {
            const opt = document.createElement('option');
            opt.value = String(y);
            opt.textContent = String(y);
            if (y === currentYear) opt.selected = true;
            progressFilterYear.appendChild(opt);
        }
    }

    function openStudentProgressModal(studentId) {
        const student = getStudents().find((s) => s.id === studentId);
        if (!student || !studentProgressModal) return;

        currentProgressStudentId = studentId;
        progressModalTitle.innerText = `Monthly Progress - ${student.name}`;

        const today = new Date();
        if (progressFilterMonth) progressFilterMonth.value = String(today.getMonth() + 1).padStart(2, '0');
        if (progressFilterYear) progressFilterYear.value = String(today.getFullYear());

        isProgressEditMode = false;
        if (btnToggleProgressEdit) {
            btnToggleProgressEdit.innerText = 'Edit';
            btnToggleProgressEdit.classList.remove('active-p');
        }

        studentProgressModal.classList.remove('hidden');
        lockBodyScroll();
        loadStudentProgressReport(studentId);
    }

    function closeStudentProgressModal() {
        if (!studentProgressModal) return;
        studentProgressModal.classList.add('hidden');
        currentProgressStudentId = null;
        isProgressEditMode = false;
        if (btnToggleProgressEdit) {
            btnToggleProgressEdit.innerText = 'Edit';
            btnToggleProgressEdit.classList.remove('active-p');
        }
        closeProgressEditModal();
        unlockBodyScroll();
    }

    function loadStudentProgressReport(studentId) {
        const teacherUid = getTeacherUid();
        if (!teacherUid || !studentProgressModal || !progressModalTableBody || !progressFilterMonth || !progressFilterYear) return;

        const prefix = `${progressFilterYear.value}-${progressFilterMonth.value}`;
        progressModalTableBody.innerHTML = '<tr><td colspan="7" style="padding:16px; color:#888;">Loading monthly data...</td></tr>';

        const monthLogsQuery = query(
            ref(database, `teachers/${teacherUid}/logs`),
            orderByKey(),
            startAt(`${prefix}-01`),
            endAt(`${prefix}-31`)
        );

        get(monthLogsQuery).then((snap) => {
            progressModalTableBody.innerHTML = '';
            const rows = [];

            if (snap.exists()) {
                currentProgressLogSnapshot = snap.val();
                Object.keys(currentProgressLogSnapshot)
                    .sort((a, b) => b.localeCompare(a))
                    .forEach((dateKey) => {
                        const entry = currentProgressLogSnapshot[dateKey]?.[studentId];
                        if (entry) {
                            rows.push({
                                date: dateKey,
                                newPages: entry.newPages || 0,
                                rev: entry.rev || 0,
                                present: entry.isPresent ? 1 : 0,
                                absent: entry.isPresent ? 0 : 1,
                                remarks: entry.remarks || '',
                                heardBy: entry.revHeardBy || ''
                            });
                        }
                    });
            } else {
                currentProgressLogSnapshot = {};
            }

            if (rows.length === 0) {
                progressModalTableBody.innerHTML = '<tr><td colspan="7" style="padding:16px; color:#888;">No history found for this month.</td></tr>';
                return;
            }

            const fragment = document.createDocumentFragment();
            rows.forEach((row) => {
                const formattedDate = formatDateKey(row.date, 'en-GB', { day: '2-digit', month: 'short' });
                const editButtonMarkup = isProgressEditMode
                    ? `<button type="button" class="icon-btn" data-action="edit-progress-row" data-date="${escapeHtml(row.date)}" title="Edit ${escapeHtml(formattedDate)}" style="padding:3px 8px; font-size:11px; background:#e0f2fe; color:#0369a1; border-radius:6px; border:none; cursor:pointer;">✎</button>`
                    : '';

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="sticky-col" style="font-size:11px;">
                        <div style="display:flex; align-items:center; gap:6px;">
                            ${editButtonMarkup}
                            <span>${escapeHtml(formattedDate)}</span>
                        </div>
                    </td>
                    <td>${row.newPages > 0 ? row.newPages : ''}</td>
                    <td>${row.rev > 0 ? row.rev : ''}</td>
                    <td style="color:#137333; font-weight:bold;">${row.present}</td>
                    <td style="color:#b71c1c; font-weight:bold; background:#ffebee;">${row.absent}</td>
                    <td style="font-size:11px;">${escapeHtml(row.remarks)}</td>
                    <td style="font-size:11px;">${escapeHtml(row.heardBy)}</td>
                `;
                fragment.appendChild(tr);
            });
            progressModalTableBody.appendChild(fragment);
        }).catch((err) => {
            console.error(err);
            progressModalTableBody.innerHTML = '<tr><td colspan="7" style="padding:16px; color:#888;">Unable to load monthly data.</td></tr>';
        });
    }

    function updateProgressEditAttendanceUI() {
        progressEditPresentBtn?.classList.toggle('active-p', isProgressEditPresent);
        progressEditAbsentBtn?.classList.toggle('active-a', !isProgressEditPresent);
    }

    function openProgressEditModal(dateKey) {
        if (!currentProgressStudentId || !progressDateEditModal) return;

        const entry = currentProgressLogSnapshot[dateKey]?.[currentProgressStudentId] || {};
        currentProgressEditDateKey = dateKey;
        isProgressEditPresent = entry.isPresent === true;

        const student = getStudents().find((s) => s.id === currentProgressStudentId);
        const studentName = student ? student.name : 'Student';

        if (progressEditDateLabel) {
            progressEditDateLabel.innerText = formatDateKey(dateKey, 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        }
        if (progressEditModalTitle) progressEditModalTitle.innerText = `Edit Log - ${studentName}`;
        if (progressEditNew) progressEditNew.innerHTML = buildNumberSelectOptions(entry.newPages || 0);
        if (progressEditRev) progressEditRev.innerHTML = buildNumberSelectOptions(entry.rev || 0);
        if (progressEditRemarks) progressEditRemarks.value = entry.remarks || '';
        if (progressEditHeardBy) progressEditHeardBy.value = entry.revHeardBy || '';

        updateProgressEditAttendanceUI();
        progressDateEditModal.classList.remove('hidden');
    }

    function closeProgressEditModal() {
        progressDateEditModal?.classList.add('hidden');
        currentProgressEditDateKey = null;
    }

    // Game Results Modal
    function openGameResultModal(studentId) {
        const student = getStudents().find((s) => s.id === studentId);
        if (!student || !gameResultModal) return;

        if (gameResultModalTitle) gameResultModalTitle.innerText = student.name;
        gameResultModal.classList.remove('hidden');
        lockBodyScroll();
        loadGameResult(studentId);
    }

    function closeGameResultModal() {
        gameResultModal?.classList.add('hidden');
        unlockBodyScroll();
    }

    function loadGameResult(studentId) {
        const teacherUid = getTeacherUid();
        if (!teacherUid || !gameResultTableBody) return;

        gameResultTableBody.innerHTML = '<tr><td colspan="2" style="padding:16px; color:#888;">Loading game results...</td></tr>';

        get(ref(database, `teachers/${teacherUid}/students/${studentId}/gameResults`))
            .then((snap) => {
                gameResultTableBody.innerHTML = '';
                const results = snap.exists() ? snap.val() : {};

                const levelKeys = Object.keys(results)
                    .filter((key) => /^level\d+$/.test(key))
                    .sort((a, b) => Number(a.replace('level', '')) - Number(b.replace('level', '')));

                if (levelKeys.length === 0) {
                    gameResultTableBody.innerHTML = '<tr><td colspan="2" style="padding:16px; color:#888;">No game results yet.</td></tr>';
                    return;
                }

                levelKeys.forEach((levelKey) => {
                    const points = Number(results[levelKey]) || 0;
                    const totalPerLevel = levelKey === 'level2' ? 360 : (levelKey === 'level3' ? 280 : 340);
                    const levelLabel = `Level ${levelKey.replace('level', '')}`;
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td style="font-weight:600;">${escapeHtml(levelLabel)}</td>
                        <td style="font-weight:700; color:#146c43;">${points} / ${totalPerLevel}</td>
                    `;
                    gameResultTableBody.appendChild(tr);
                });
            })
            .catch((err) => {
                console.error(err);
                gameResultTableBody.innerHTML = '<tr><td colspan="2" style="padding:16px; color:#888;">Unable to load game results.</td></tr>';
            });
    }

    // Add Student Modal
    function resetAddForm() {
        addStudentForm?.reset();
        newStudentNameInput?.classList.remove('input-error');
        newStudentPinInput?.classList.remove('input-error');
        if (newStudentNameHint) {
            newStudentNameHint.textContent = 'Name must be at least 3 characters.';
            newStudentNameHint.className = 'field-hint';
        }
        if (newStudentPinHint) {
            newStudentPinHint.textContent = 'PIN must be at least 4 digits.';
            newStudentPinHint.className = 'field-hint';
        }
    }

    function openAddStudentModal() {
        if (!addStudentModal) return;
        resetAddForm();
        addStudentModal.classList.remove('hidden');
        lockBodyScroll();
    }

    function closeAddStudentModal() {
        if (!addStudentModal) return;
        addStudentModal.classList.add('hidden');
        resetAddForm();
        unlockBodyScroll();
    }

    // Delete Student Modal
    function openDeleteModal(studentId) {
        const student = getStudents().find((s) => s.id === studentId);
        if (!student || !deleteStudentModal) return;
        pendingDeleteId = student.id;
        if (deleteStudentNameEl) deleteStudentNameEl.innerText = student.name;
        deleteStudentModal.classList.remove('hidden');
        lockBodyScroll();
    }

    function closeDeleteModal() {
        pendingDeleteId = null;
        deleteStudentModal?.classList.add('hidden');
        unlockBodyScroll();
    }

    // Listeners
    progressFilterMonth?.addEventListener('change', () => {
        if (currentProgressStudentId) loadStudentProgressReport(currentProgressStudentId);
    });
    progressFilterYear?.addEventListener('change', () => {
        if (currentProgressStudentId) loadStudentProgressReport(currentProgressStudentId);
    });
    btnCloseProgressModal?.addEventListener('click', closeStudentProgressModal);
    studentProgressModal?.addEventListener('click', (e) => {
        if (e.target === studentProgressModal) closeStudentProgressModal();
    });

    btnToggleProgressEdit?.addEventListener('click', () => {
        isProgressEditMode = !isProgressEditMode;
        btnToggleProgressEdit.innerText = isProgressEditMode ? 'Done' : 'Edit';
        btnToggleProgressEdit.classList.toggle('active-p', isProgressEditMode);
        if (currentProgressStudentId) loadStudentProgressReport(currentProgressStudentId);
    });

    progressModalTableBody?.addEventListener('click', (e) => {
        const editBtn = e.target.closest('[data-action="edit-progress-row"]');
        if (editBtn) openProgressEditModal(editBtn.dataset.date);
    });

    progressEditPresentBtn?.addEventListener('click', () => { isProgressEditPresent = true; updateProgressEditAttendanceUI(); });
    progressEditAbsentBtn?.addEventListener('click', () => { isProgressEditPresent = false; updateProgressEditAttendanceUI(); });
    btnCloseProgressEditModal?.addEventListener('click', closeProgressEditModal);

    btnSaveProgressEdit?.addEventListener('click', () => {
        const teacherUid = getTeacherUid();
        if (!currentProgressStudentId || !currentProgressEditDateKey || !teacherUid) return;

        const student = getStudents().find((s) => s.id === currentProgressStudentId);
        const payload = {
            name: student?.name || '',
            isPresent: isProgressEditPresent,
            newPages: clampInt(progressEditNew.value, 0, MAX_QURAN_PAGES),
            rev: clampInt(progressEditRev.value, 0, MAX_QURAN_PAGES),
            remarks: progressEditRemarks.value.trim(),
            revHeardBy: progressEditHeardBy.value.trim()
        };

        const logRef = ref(database, `teachers/${teacherUid}/logs/${currentProgressEditDateKey}/${currentProgressStudentId}`);
        update(logRef, payload).then(() => {
            showToast('Progress updated successfully.', 'success');
            if (currentProgressEditDateKey === getTodayStr() && student) {
                Object.assign(student, payload, { dirty: {} });
                onStudentsChanged();
            }
            closeProgressEditModal();
            loadStudentProgressReport(currentProgressStudentId);
        }).catch(() => {
            showToast('Failed to update progress.', 'error');
        });
    });

    btnCloseGameResult?.addEventListener('click', closeGameResultModal);
    gameResultModal?.addEventListener('click', (e) => {
        if (e.target === gameResultModal) closeGameResultModal();
    });

    newStudentNameInput?.addEventListener('input', () => {
        const val = newStudentNameInput.value.trim();
        const isValid = val.length >= 3;
        newStudentNameInput.classList.toggle('input-error', !isValid && val.length > 0);
        if (newStudentNameHint) {
            newStudentNameHint.textContent = isValid ? 'Name looks good.' : 'Name must be at least 3 characters.';
            newStudentNameHint.className = `field-hint ${isValid ? 'valid' : 'error'}`;
        }
    });

    newStudentPinInput?.addEventListener('input', () => {
        const val = newStudentPinInput.value.trim();
        const isValid = /^\d{4,}$/.test(val);
        newStudentPinInput.classList.toggle('input-error', !isValid && val.length > 0);
        if (newStudentPinHint) {
            newStudentPinHint.textContent = isValid ? 'PIN looks good.' : 'PIN must be at least 4 digits.';
            newStudentPinHint.className = `field-hint ${isValid ? 'valid' : 'error'}`;
        }
    });

    btnAddStudent?.addEventListener('click', openAddStudentModal);
    btnCancelAdd?.addEventListener('click', closeAddStudentModal);
    addStudentModal?.addEventListener('click', (e) => {
        if (e.target === addStudentModal) closeAddStudentModal();
    });

    addStudentForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const teacherUid = getTeacherUid();
        if (!teacherUid) return;

        const nameVal = newStudentNameInput.value.trim();
        const idVal = newStudentIdInput.value.trim().toLowerCase();
        const pinVal = newStudentPinInput.value.trim();

        if (nameVal.length < 3) {
            showToast('Name must be at least 3 characters', 'error');
            return;
        }
        if (!/^[a-z0-9._-]+$/i.test(idVal)) {
            showToast('Student ID can only contain letters, numbers, dots, underscores, or hyphens.', 'error');
            return;
        }
        if (!/^\d{4,}$/.test(pinVal)) {
            showToast('PIN must be at least 4 digits', 'error');
            return;
        }
        if (getStudents().some((s) => s.id === idVal)) {
            showToast('Student ID already exists.', 'error');
            return;
        }

        const submitBtn = addStudentForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerText;
        submitBtn.disabled = true;
        submitBtn.innerText = 'Saving...';

        const studentEmail = buildStudentAuthEmail(idVal);
        const authPassword = toAuthPassword(pinVal);

        createUserWithEmailAndPassword(secondaryAuth, studentEmail, authPassword)
            .then(() => secondarySignOut(secondaryAuth))
            .then(() => Promise.all([
                set(ref(database, `teachers/${teacherUid}/students/${idVal}`), { name: nameVal, pin: pinVal }),
                set(ref(database, `studentMap/${idVal}`), teacherUid)
            ]))
            .then(() => {
                const next = [...getStudents(), {
                    id: idVal,
                    name: nameVal,
                    pin: pinVal,
                    isPresent: false,
                    newPages: 0,
                    rev: 0,
                    remarks: '',
                    revHeardBy: '',
                    expanded: false,
                    dirty: {}
                }];
                setStudents(next);
                closeAddStudentModal();
                onStudentsChanged();
                showToast('Student added successfully!', 'success');
            })
            .catch((err) => {
                console.error(err);
                showToast(err.code === 'auth/email-already-in-use' ? 'Student ID already exists.' : 'Could not save student.', 'error');
            })
            .finally(() => {
                submitBtn.disabled = false;
                submitBtn.innerText = originalText;
            });
    });

    btnCancelDelete?.addEventListener('click', closeDeleteModal);
    deleteStudentModal?.addEventListener('click', (e) => {
        if (e.target === deleteStudentModal) closeDeleteModal();
    });

    btnConfirmDelete?.addEventListener('click', async () => {
        const teacherUid = getTeacherUid();
        if (!pendingDeleteId || !teacherUid) return;
        const idToDelete = pendingDeleteId;

        btnConfirmDelete.disabled = true;
        btnConfirmDelete.innerText = 'Deleting...';

        try {
            await Promise.all([
                remove(ref(database, `teachers/${teacherUid}/students/${idToDelete}`)),
                remove(ref(database, `studentMap/${idToDelete}`))
            ]);
            setStudents(getStudents().filter((s) => s.id !== idToDelete));
            onStudentsChanged();
            closeDeleteModal();
            showToast('Student removed successfully.', 'success');
        } catch (err) {
            console.error(err);
            showToast('Could not remove student.', 'error');
        } finally {
            btnConfirmDelete.disabled = false;
            btnConfirmDelete.innerText = 'Delete';
        }
    });

    return {
        openStudentProgressModal,
        openGameResultModal,
        openDeleteModal
    };
}
