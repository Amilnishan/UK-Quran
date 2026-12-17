/**
 * Shared pure utilities & DOM helpers for UK Quran LMS.
 * Zero external dependencies so pure helpers can be unit-tested in Node.
 */

export const MAX_QURAN_PAGES = 604;

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 * Avoids Date#toISOString() UTC shifting near midnight.
 */
export function getLocalDateStr(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Returns local calendar month prefix formatted as YYYY-MM.
 */
export function getLocalMonthPrefix(date = new Date()) {
    return getLocalDateStr(date).slice(0, 7);
}

/**
 * Formats a YYYY-MM-DD key safely in the local calendar without UTC shifts.
 */
export function formatDateKey(dateKey, locale = 'en-GB', options = { day: '2-digit', month: 'short' }) {
    const parts = String(dateKey || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return String(dateKey || '');
    const [year, month, day] = parts;
    return new Date(year, month - 1, day).toLocaleDateString(locale, options);
}

/**
 * Escapes HTML special characters to prevent XSS and broken inline markup.
 */
export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Normalizes student PIN to Firebase Auth's 6-character minimum password requirement.
 * Kept backward-compatible with existing student accounts.
 */
export function toAuthPassword(pin) {
    return String(pin ?? '').trim().padEnd(6, '0');
}

/**
 * Clamps a numeric page count to a safe inclusive integer range.
 */
export function clampInt(value, min = 0, max = 1000) {
    const num = Number(value);
    if (!Number.isFinite(num)) return min;
    return Math.max(min, Math.min(max, Math.trunc(num)));
}

/**
 * Displays a transient toast notification in #toast-container (creating it if absent).
 */
export function showToast(message, type = 'success', durationMs = 2600) {
    if (typeof document === 'undefined') return;
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    }, durationMs);
}

export function lockBodyScroll() {
    if (typeof document !== 'undefined') {
        document.body.classList.add('modal-open');
    }
}

export function unlockBodyScroll() {
    if (typeof document === 'undefined') return;
    const anyModalOpen = document.querySelector('.modal-overlay:not(.hidden), .modal.open');
    if (!anyModalOpen) {
        document.body.classList.remove('modal-open');
    }
}

/**
 * Populates a <select> element with integer options [0..max].
 */
export function populateNumberSelect(selectEl, selectedValue = 0, max = 1000) {
    if (!selectEl) return;
    const safeValue = clampInt(selectedValue, 0, max);
    selectEl.innerHTML = Array.from({ length: max + 1 }, (_, i) => `<option value="${i}">${i}</option>`).join('');
    selectEl.value = String(safeValue);
}
