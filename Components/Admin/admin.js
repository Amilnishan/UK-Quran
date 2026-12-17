import {
    createUserWithEmailAndPassword,
    signOut as secondarySignOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, get, set, remove, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { auth, database, secondaryAuth } from "../../JavaScript/firebase-config.js";
import { ADMIN_EMAIL, buildStudentAuthEmail, performLogout, requireAdmin } from "../../JavaScript/core/auth.js";
import { escapeHtml, lockBodyScroll, showToast, toAuthPassword, unlockBodyScroll } from "../../JavaScript/core/utils.js";

const teachersContainer = document.getElementById('teachers-container');

// Teacher Modal & Form
const modalTeacher = document.getElementById('modal-teacher');
const modalTeacherTitle = document.getElementById('modal-teacher-title');
const formTeacher = document.getElementById('form-teacher');
const teacherModeInput = document.getElementById('teacher-mode');
const editingTeacherUidInput = document.getElementById('editing-teacher-uid');
const teacherNameInput = document.getElementById('teacher-name');
const teacherEmailInput = document.getElementById('teacher-email');
const teacherEmailHint = document.getElementById('teacher-email-hint');
const teacherPasswordGroup = document.getElementById('teacher-password-group');
const teacherPasswordInput = document.getElementById('teacher-password');
const btnOpenAddTeacher = document.getElementById('btn-open-add-teacher');
const btnCloseTeacherModal = document.getElementById('btn-close-teacher-modal');

// Student Modal & Form
const modalAdminStudent = document.getElementById('modal-admin-student');
const adminStudentModalTitle = document.getElementById('admin-student-modal-title');
const formAdminStudent = document.getElementById('form-admin-student');
const studentModeInput = document.getElementById('student-mode');
const targetTeacherUidInput = document.getElementById('target-teacher-uid');
const editingStudentIdInput = document.getElementById('editing-student-id');
const adminStudentNameInput = document.getElementById('admin-student-name');
const adminStudentIdInput = document.getElementById('admin-student-id');
const adminStudentPinInput = document.getElementById('admin-student-pin');
const adminStudentPinHint = document.getElementById('admin-student-pin-hint');
const btnCloseAdminStudentModal = document.getElementById('btn-close-admin-student-modal');

// Delete Confirm Modal
const modalDeleteConfirm = document.getElementById('modal-delete-confirm');
const deleteModalTitle = document.getElementById('delete-modal-title');
const deleteModalText = document.getElementById('delete-modal-text');
const btnCancelDelete = document.getElementById('btn-cancel-delete');
const btnConfirmDelete = document.getElementById('btn-confirm-delete');

const btnGotoTeacherView = document.getElementById('btn-goto-teacher-view');
const btnAdminLogout = document.getElementById('btn-admin-logout');

let pendingDeleteAction = null;
let teachersCache = {};

const trashIconSVG = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
    <path d="M10 11v6"></path><path d="M14 11v6"></path>
    <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path>
</svg>`;

const editIconSVG = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
</svg>`;

requireAdmin(() => {
    loadAllTeachersAndStudents();
});

async function loadAllTeachersAndStudents() {
    teachersContainer.innerHTML = '<p style="color:#888;">Loading teachers and student data...</p>';

    try {
        const teachersSnap = await get(ref(database, 'teachers'));
        if (!teachersSnap.exists()) {
            teachersCache = {};
            teachersContainer.innerHTML = '<p style="color:#888;">No teachers registered yet.</p>';
            return;
        }

        teachersCache = teachersSnap.val() || {};
        const fragment = document.createDocumentFragment();

        teachersSnap.forEach((teacherSnap) => {
            const teacherUid = teacherSnap.key;
            const teacherData = teacherSnap.val() || {};
            const info = teacherData.info || {};
            const studentsObj = teacherData.students || {};

            const isMainAdmin = teacherUid === auth.currentUser?.uid;
            const teacherName = info.name || (isMainAdmin ? 'Main Admin Teacher' : 'Teacher');
            const teacherEmail = info.email || (isMainAdmin ? ADMIN_EMAIL : `UID: ${teacherUid}`);
            const teacherPin = info.pin || '';
            const studentKeys = Object.keys(studentsObj);

            const card = document.createElement('div');
            card.className = 'teacher-card-admin';
            card.id = `teacher-card-${teacherUid}`;
            card.dataset.teacherUid = teacherUid;

            let studentsHTML = '<p style="font-size:12px; color:#888; margin:8px 0;">No students assigned yet.</p>';
            if (studentKeys.length > 0) {
                studentsHTML = '<div class="student-grid-admin">';
                studentKeys.forEach((sId) => {
                    const st = studentsObj[sId] || {};
                    const stName = escapeHtml(st.name || 'Student');
                    const safeId = escapeHtml(sId);
                    const safePin = escapeHtml(st.pin || '');
                    studentsHTML += `
                        <div class="student-item-admin">
                            <div class="student-item-info">
                                <h5 title="${stName}">${stName}</h5>
                                <p>ID: ${safeId}${safePin ? ` | PIN: ${safePin}` : ''}</p>
                            </div>
                            <div class="admin-actions">
                                <button type="button" class="icon-btn-edit" title="Edit Student" data-action="edit-student" data-teacher-uid="${escapeHtml(teacherUid)}" data-student-id="${safeId}">
                                    ${editIconSVG}
                                </button>
                                <button type="button" class="icon-btn-delete" title="Delete Student" data-action="delete-student" data-teacher-uid="${escapeHtml(teacherUid)}" data-student-id="${safeId}">
                                    ${trashIconSVG}
                                </button>
                            </div>
                        </div>
                    `;
                });
                studentsHTML += '</div>';
            }

            card.innerHTML = `
                <div class="teacher-header-row" data-action="toggle-accordion" data-teacher-uid="${escapeHtml(teacherUid)}">
                    <div class="teacher-info-box">
                        <h3 class="teacher-name">${escapeHtml(teacherName)}</h3>
                        <p class="teacher-meta">ID : ${escapeHtml(teacherEmail)}</p>
                        ${teacherPin ? `<p class="teacher-meta">PIN : ${escapeHtml(teacherPin)}</p>` : ''}
                        <span class="teacher-badge-count">${studentKeys.length} Students</span>
                    </div>
                    <span class="accordion-arrow">▾</span>
                </div>

                <div class="teacher-actions-bar">
                    <button type="button" class="btn-sm-primary" data-action="add-student" data-teacher-uid="${escapeHtml(teacherUid)}">+ Add Student</button>
                    <button type="button" class="icon-btn-edit" title="Edit Teacher" data-action="edit-teacher" data-teacher-uid="${escapeHtml(teacherUid)}">
                        ${editIconSVG}
                    </button>
                    ${!isMainAdmin ? `
                    <button type="button" class="icon-btn-delete" title="Delete Teacher" data-action="delete-teacher" data-teacher-uid="${escapeHtml(teacherUid)}">
                        ${trashIconSVG}
                    </button>` : ''}
                </div>

                <div class="student-section-admin">
                    <h4 style="font-size:13px; color:#475569; margin:10px 0 6px;">Students (${studentKeys.length}):</h4>
                    ${studentsHTML}
                </div>
            `;

            fragment.appendChild(card);
        });

        teachersContainer.innerHTML = '';
        teachersContainer.appendChild(fragment);
    } catch (err) {
        console.error(err);
        showToast('Error loading teachers.', 'error');
    }
}

// Event Delegation for Teacher & Student Actions (safe against quotes/XSS)
teachersContainer?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    const teacherUid = target.dataset.teacherUid;
    const studentId = target.dataset.studentId;
    const teacherData = teachersCache[teacherUid] || {};
    const info = teacherData.info || {};
    const teacherName = info.name || (teacherUid === auth.currentUser?.uid ? 'Main Admin Teacher' : 'Teacher');

    if (action === 'toggle-accordion') {
        document.getElementById(`teacher-card-${teacherUid}`)?.classList.toggle('open');
        return;
    }

    e.stopPropagation();

    if (action === 'add-student') {
        openAddStudentModal(teacherUid, teacherName);
    } else if (action === 'edit-teacher') {
        openEditTeacherModal(teacherUid, teacherName, info.email || '');
    } else if (action === 'delete-teacher') {
        confirmDeleteTeacher(teacherUid, teacherName);
    } else if (action === 'edit-student') {
        const st = teacherData.students?.[studentId] || {};
        openEditStudentModal(teacherUid, studentId, st.name || '');
    } else if (action === 'delete-student') {
        const st = teacherData.students?.[studentId] || {};
        confirmDeleteStudent(teacherUid, studentId, st.name || studentId);
    }
});

// Teacher Modal Open/Close
btnOpenAddTeacher?.addEventListener('click', () => {
    teacherModeInput.value = 'add';
    editingTeacherUidInput.value = '';
    modalTeacherTitle.innerText = 'Add New Teacher';
    teacherNameInput.value = '';
    teacherEmailInput.value = '';
    teacherPasswordInput.value = '';
    teacherEmailInput.disabled = false;
    if (teacherEmailHint) {
        teacherEmailHint.textContent = 'Enter a valid email address.';
        teacherEmailHint.className = 'field-hint';
    }
    teacherPasswordGroup.style.display = 'block';
    teacherPasswordInput.required = true;
    teacherPasswordInput.placeholder = '••••••••';
    modalTeacher.classList.remove('hidden');
    lockBodyScroll();
});

function openEditTeacherModal(teacherUid, name, email) {
    teacherModeInput.value = 'edit';
    editingTeacherUidInput.value = teacherUid;
    modalTeacherTitle.innerText = 'Edit Teacher Info';
    teacherNameInput.value = name;
    teacherEmailInput.value = email;
    teacherEmailInput.disabled = true;
    if (teacherEmailHint) {
        teacherEmailHint.textContent = 'Login email is fixed and cannot be changed after creation.';
        teacherEmailHint.className = 'field-hint';
    }
    teacherPasswordGroup.style.display = 'none';
    teacherPasswordInput.required = false;
    teacherPasswordInput.value = '';
    modalTeacher.classList.remove('hidden');
    lockBodyScroll();
}

function closeTeacherModal() {
    modalTeacher?.classList.add('hidden');
    formTeacher?.reset();
    unlockBodyScroll();
}

btnCloseTeacherModal?.addEventListener('click', closeTeacherModal);
modalTeacher?.addEventListener('click', (e) => {
    if (e.target === modalTeacher) closeTeacherModal();
});

formTeacher?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = teacherModeInput.value;
    const name = teacherNameInput.value.trim();
    const email = teacherEmailInput.value.trim().toLowerCase();
    const password = teacherPasswordInput.value.trim();

    if (name.length < 3) {
        showToast('Name must be at least 3 characters.', 'error');
        return;
    }

    if (mode === 'add' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Enter a valid email address.', 'error');
        return;
    }

    const saveBtn = formTeacher.querySelector('button[type="submit"]');
    saveBtn.disabled = true;
    saveBtn.innerText = 'Saving...';

    try {
        if (mode === 'add') {
            if (password.length < 6) {
                showToast('Password must be at least 6 characters.', 'error');
                return;
            }
            const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
            const newTeacherUid = userCred.user.uid;
            await secondarySignOut(secondaryAuth);

            await set(ref(database, `teachers/${newTeacherUid}/info`), {
                name,
                email,
                authEmail: email,
                pin: password
            });
            showToast('Teacher created successfully!', 'success');
        } else {
            const uid = editingTeacherUidInput.value;
            await update(ref(database, `teachers/${uid}/info`), { name });
            showToast('Teacher updated successfully!', 'success');
        }

        closeTeacherModal();
        loadAllTeachersAndStudents();
    } catch (err) {
        console.error(err);
        showToast(err.code === 'auth/email-already-in-use' ? 'Email is already registered.' : 'Could not save teacher.', 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerText = 'Save Teacher';
    }
});

// Student Modal Open/Close
function openAddStudentModal(teacherUid, teacherName) {
    studentModeInput.value = 'add';
    targetTeacherUidInput.value = teacherUid;
    editingStudentIdInput.value = '';
    adminStudentModalTitle.innerText = `Add Student to ${teacherName}`;
    adminStudentNameInput.value = '';
    adminStudentIdInput.value = '';
    adminStudentPinInput.value = '';
    adminStudentIdInput.disabled = false;
    adminStudentPinInput.required = true;
    const pinLabel = document.getElementById('admin-student-pin-label');
    if (pinLabel) pinLabel.style.removeProperty('display');
    adminStudentPinInput.style.display = '';
    if (adminStudentPinHint) adminStudentPinHint.style.display = '';
    modalAdminStudent.classList.remove('hidden');
    lockBodyScroll();
}

function openEditStudentModal(teacherUid, studentId, studentName) {
    studentModeInput.value = 'edit';
    targetTeacherUidInput.value = teacherUid;
    editingStudentIdInput.value = studentId;
    adminStudentModalTitle.innerText = `Edit ${studentName}`;
    adminStudentNameInput.value = studentName;
    adminStudentIdInput.value = studentId;
    adminStudentIdInput.disabled = true;
    adminStudentPinInput.value = '';
    adminStudentPinInput.required = false;
    const pinLabel = document.getElementById('admin-student-pin-label');
    if (pinLabel) pinLabel.style.setProperty('display', 'none', 'important');
    adminStudentPinInput.style.display = 'none';
    if (adminStudentPinHint) adminStudentPinHint.style.display = 'none';
    modalAdminStudent.classList.remove('hidden');
    lockBodyScroll();
}

function closeAdminStudentModal() {
    modalAdminStudent?.classList.add('hidden');
    formAdminStudent?.reset();
    unlockBodyScroll();
}

btnCloseAdminStudentModal?.addEventListener('click', closeAdminStudentModal);
modalAdminStudent?.addEventListener('click', (e) => {
    if (e.target === modalAdminStudent) closeAdminStudentModal();
});

formAdminStudent?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = studentModeInput.value;
    const teacherUid = targetTeacherUidInput.value;
    const studentId = (mode === 'edit' ? editingStudentIdInput.value : adminStudentIdInput.value).trim().toLowerCase();
    const name = adminStudentNameInput.value.trim();
    const pin = adminStudentPinInput.value.trim();

    if (name.length < 3) {
        showToast('Name must be at least 3 characters.', 'error');
        return;
    }
    if (mode === 'add' && !/^[a-z0-9._-]+$/i.test(studentId)) {
        showToast('Student ID can only contain letters, numbers, dots, underscores, or hyphens.', 'error');
        return;
    }
    if (mode === 'add' && !/^\d{4,}$/.test(pin)) {
        showToast('PIN must be at least 4 digits.', 'error');
        return;
    }

    const saveBtn = formAdminStudent.querySelector('button[type="submit"]');
    saveBtn.disabled = true;
    saveBtn.innerText = 'Saving...';

    try {
        if (mode === 'add') {
            const studentEmail = buildStudentAuthEmail(studentId);
            const authPass = toAuthPassword(pin);

            await createUserWithEmailAndPassword(secondaryAuth, studentEmail, authPass);
            await secondarySignOut(secondaryAuth);

            await Promise.all([
                set(ref(database, `teachers/${teacherUid}/students/${studentId}`), { name, pin }),
                set(ref(database, `studentMap/${studentId}`), teacherUid)
            ]);
            showToast('Student created successfully!', 'success');
        } else {
            await update(ref(database, `teachers/${teacherUid}/students/${studentId}`), { name });
            showToast('Student updated successfully!', 'success');
        }

        closeAdminStudentModal();
        loadAllTeachersAndStudents();
    } catch (err) {
        console.error(err);
        showToast(err.code === 'auth/email-already-in-use' ? 'Student ID already exists.' : 'Could not save student.', 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerText = 'Save Student';
    }
});

// Delete Confirmation Handlers
function confirmDeleteTeacher(teacherUid, teacherName) {
    deleteModalTitle.innerText = 'Delete Teacher?';
    deleteModalText.innerText = `Are you sure you want to delete ${teacherName}? All students under this teacher will be removed.`;
    pendingDeleteAction = async () => {
        const studentIds = Object.keys(teachersCache[teacherUid]?.students || {});
        await Promise.all([
            remove(ref(database, `teachers/${teacherUid}`)),
            ...studentIds.map((id) => remove(ref(database, `studentMap/${id}`)))
        ]);
        showToast(`Teacher ${teacherName} removed.`, 'success');
    };
    modalDeleteConfirm.classList.remove('hidden');
    lockBodyScroll();
}

function confirmDeleteStudent(teacherUid, studentId, studentName) {
    deleteModalTitle.innerText = 'Remove Student?';
    deleteModalText.innerText = `Are you sure you want to remove ${studentName}?`;
    pendingDeleteAction = async () => {
        await Promise.all([
            remove(ref(database, `teachers/${teacherUid}/students/${studentId}`)),
            remove(ref(database, `studentMap/${studentId}`))
        ]);
        showToast(`Student ${studentName} removed.`, 'success');
    };
    modalDeleteConfirm.classList.remove('hidden');
    lockBodyScroll();
}

function closeDeleteConfirmModal() {
    modalDeleteConfirm?.classList.add('hidden');
    pendingDeleteAction = null;
    unlockBodyScroll();
}

btnCancelDelete?.addEventListener('click', closeDeleteConfirmModal);
modalDeleteConfirm?.addEventListener('click', (e) => {
    if (e.target === modalDeleteConfirm) closeDeleteConfirmModal();
});

btnConfirmDelete?.addEventListener('click', async () => {
    if (!pendingDeleteAction) return;
    btnConfirmDelete.disabled = true;
    btnConfirmDelete.innerText = 'Deleting...';

    try {
        await pendingDeleteAction();
        closeDeleteConfirmModal();
        loadAllTeachersAndStudents();
    } catch (err) {
        console.error(err);
        showToast('Delete operation failed.', 'error');
    } finally {
        btnConfirmDelete.disabled = false;
        btnConfirmDelete.innerText = 'Delete';
    }
});

btnGotoTeacherView?.addEventListener('click', () => {
    btnGotoTeacherView.disabled = true;
    btnGotoTeacherView.innerHTML = '🏫 Teacher View';
    window.location.href = '../Teacher/teacher.html';
});

btnAdminLogout?.addEventListener('click', () => performLogout('../../index.html'));
