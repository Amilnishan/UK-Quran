import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { auth, database } from "../firebase-config.js";

export const ADMIN_EMAIL = 'teacher@uk-quran.com';
export const STUDENT_DOMAIN = '@student.ukquran.com';

export function isAdminEmail(email) {
    return typeof email === 'string' && email.toLowerCase() === ADMIN_EMAIL;
}

export function isStudentEmail(email) {
    return typeof email === 'string' && email.toLowerCase().includes('@student');
}

export function extractStudentId(email) {
    return String(email || '').split('@')[0].toLowerCase();
}

export function buildStudentAuthEmail(studentId) {
    return `${String(studentId || '').trim().toLowerCase()}${STUDENT_DOMAIN}`;
}

/**
 * Resolves which teacher node owns a studentId via studentMap/{studentId}.
 */
export async function resolveStudentTeacher(studentId) {
    const normalizedId = String(studentId || '').trim().toLowerCase();
    if (!normalizedId) return null;

    const mapSnap = await get(ref(database, `studentMap/${normalizedId}`));
    if (!mapSnap.exists()) return null;

    const mapVal = mapSnap.val();
    const teacherUid = typeof mapVal === 'string' ? mapVal : mapVal?.teacherUid;
    if (!teacherUid) return null;

    const studentSnap = await get(ref(database, `teachers/${teacherUid}/students/${normalizedId}`));
    if (!studentSnap.exists()) return null;

    return {
        teacherUid,
        studentId: normalizedId,
        studentData: studentSnap.val() || {}
    };
}

/**
 * Prepares a teacher's login email without reading /teachers before authentication.
 */
export async function resolveTeacherLogin(emailInput) {
    const targetAuthEmail = String(emailInput || '').trim().toLowerCase();
    return { exists: Boolean(targetAuthEmail), targetAuthEmail };
}

/**
 * Signs out of Firebase Auth, clears guest session flag, and navigates cleanly.
 */
export async function performLogout(redirectPath = '../../index.html') {
    sessionStorage.removeItem('isGuest');
    try {
        await signOut(auth);
    } catch (err) {
        console.warn('Sign out error:', err);
    }
    window.location.href = redirectPath;
}

/**
 * Guards Admin-only pages.
 */
export function requireAdmin(onReady, loginRedirect = '../../index.html') {
    return onAuthStateChanged(auth, (user) => {
        if (user && isAdminEmail(user.email)) {
            onReady(user);
        } else {
            window.location.href = loginRedirect;
        }
    });
}

/**
 * Guards Teacher pages (allows Teachers and Admin Teacher View; blocks Students and Guests).
 */
export function requireTeacher(onReady, loginRedirect = '../../index.html') {
    return onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = loginRedirect;
            return;
        }
        if (isStudentEmail(user.email)) {
            window.location.href = '../Student/student.html';
            return;
        }
        try {
            if (isAdminEmail(user.email)) {
                onReady(user);
                return;
            }
            const teacherSnap = await get(ref(database, `teachers/${user.uid}`));
            if (teacherSnap.exists()) {
                onReady(user);
            } else {
                await performLogout(`${loginRedirect}?error=account_removed`);
            }
        } catch (err) {
            console.error('Teacher role verification failed:', err);
            window.location.href = loginRedirect;
        }
    });
}

/**
 * Guards Student-only pages and resolves { studentId, teacherUid, studentData }.
 */
export function requireStudent(onReady, loginRedirect = '../../index.html') {
    return onAuthStateChanged(auth, async (user) => {
        if (!user || !isStudentEmail(user.email)) {
            window.location.href = loginRedirect;
            return;
        }
        const studentId = extractStudentId(user.email);
        try {
            const resolved = await resolveStudentTeacher(studentId);
            if (resolved) {
                onReady({ user, ...resolved });
            } else {
                await performLogout(`${loginRedirect}?error=account_removed`);
            }
        } catch (err) {
            console.error('Student lookup failed:', err);
            await performLogout(loginRedirect);
        }
    });
}
