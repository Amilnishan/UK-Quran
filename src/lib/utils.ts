/**
 * Shared pure utilities for UK Quran LMS.
 * Mirrors legacy JavaScript/core/utils.js for exact parity.
 */

export const MAX_QURAN_PAGES = 604;

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 * Avoids Date#toISOString() UTC shifting near midnight.
 */
export function getLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns local calendar month prefix formatted as YYYY-MM.
 */
export function getLocalMonthPrefix(date: Date = new Date()): string {
  return getLocalDateStr(date).slice(0, 7);
}

/**
 * Formats a YYYY-MM-DD key safely in the local calendar without UTC shifts.
 */
export function formatDateKey(
  dateKey: string,
  locale = 'en-GB',
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }
): string {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(dateKey || '');
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString(locale, options);
}

/**
 * Normalizes student PIN to Firebase Auth's 6-character minimum password requirement.
 * Kept backward-compatible with existing student accounts.
 */
export function toAuthPassword(pin: string | number): string {
  return String(pin ?? '').trim().padEnd(6, '0');
}

/**
 * Clamps a numeric value to a safe inclusive integer range.
 */
export function clampInt(value: unknown, min = 0, max = 1000): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.trunc(num)));
}
