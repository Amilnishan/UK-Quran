import { get, ref } from 'firebase/database';
import { database } from './firebase';
import type { ResolvedStudent, StudentRecord } from '../types/auth';

export const ADMIN_EMAIL = 'teacher@uk-quran.com';
export const STUDENT_DOMAIN = '@student.ukquran.com';
export const GUEST_SESSION_KEY = 'isGuest';

export function isAdminEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.toLowerCase() === ADMIN_EMAIL;
}

export function isStudentEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.toLowerCase().includes('@student');
}

export function extractStudentId(email: string | null | undefined): string {
  return String(email || '').split('@')[0].toLowerCase();
}

export function buildStudentAuthEmail(studentId: string): string {
  return `${String(studentId || '').trim().toLowerCase()}${STUDENT_DOMAIN}`;
}

/**
 * Resolves which teacher node owns a studentId via studentMap/{studentId}.
 * Preserves compatibility with both string and { teacherUid } legacy shapes.
 */
export async function resolveStudentTeacher(studentId: string): Promise<ResolvedStudent | null> {
  const normalizedId = String(studentId || '').trim().toLowerCase();
  if (!normalizedId) return null;

  const mapSnap = await get(ref(database, `studentMap/${normalizedId}`));
  if (!mapSnap.exists()) return null;

  const mapVal = mapSnap.val() as string | { teacherUid?: string } | null;
  const teacherUid = typeof mapVal === 'string' ? mapVal : mapVal?.teacherUid;
  if (!teacherUid) return null;

  const studentSnap = await get(ref(database, `teachers/${teacherUid}/students/${normalizedId}`));
  if (!studentSnap.exists()) return null;

  return {
    teacherUid,
    studentId: normalizedId,
    studentData: (studentSnap.val() as StudentRecord) || {}
  };
}

/**
 * Prepares a teacher's login email without reading /teachers before authentication.
 */
export async function resolveTeacherLogin(emailInput: string): Promise<{ exists: boolean; targetAuthEmail: string }> {
  const targetAuthEmail = String(emailInput || '').trim().toLowerCase();
  return { exists: Boolean(targetAuthEmail), targetAuthEmail };
}

/**
 * Verifies whether a teacher node exists in RTDB for the authenticated UID.
 */
export async function verifyTeacherExists(uid: string): Promise<boolean> {
  if (!uid) return false;
  const teacherSnap = await get(ref(database, `teachers/${uid}`));
  return teacherSnap.exists();
}

export function hasGuestSession(): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(GUEST_SESSION_KEY) === 'true';
}

export function setGuestSession(active: boolean): void {
  if (typeof sessionStorage === 'undefined') return;
  if (active) {
    sessionStorage.setItem(GUEST_SESSION_KEY, 'true');
  } else {
    sessionStorage.removeItem(GUEST_SESSION_KEY);
  }
}
