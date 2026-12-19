import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, signOut as secondarySignOut } from 'firebase/auth';
import { endAt, get, orderByKey, query, ref, remove, set, startAt, update } from 'firebase/database';
import { useToast } from '../../contexts/ToastContext';
import { buildStudentAuthEmail } from '../../lib/auth';
import { database, secondaryAuth } from '../../lib/firebase';
import type { DailyLogEntry, LogsByDate } from '../../lib/report-helpers';
import { MAX_QURAN_PAGES, clampInt, formatDateKey, toAuthPassword } from '../../lib/utils';
import { MONTHS, getYearOptions, type TeacherStudentRow } from '../../types/teacher';

const PAGE_OPTIONS = Array.from({ length: MAX_QURAN_PAGES + 1 }, (_, i) => i);

function useModalEffects(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('modal-open');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);
}

/* ==================== Add Student Modal ==================== */

export interface AddStudentModalProps {
  open: boolean;
  teacherUid: string;
  existingIds: string[];
  onClose: () => void;
  onAdded: (student: TeacherStudentRow) => void;
}

export function AddStudentModal({
  open,
  teacherUid,
  existingIds,
  onClose,
  onAdded
}: AddStudentModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [pin, setPin] = useState('');
  const [saving, setSaving] = useState(false);

  useModalEffects(open, onClose);

  useEffect(() => {
    if (open) {
      setName('');
      setStudentId('');
      setPin('');
    }
  }, [open]);

  if (!open) return null;

  const trimmedName = name.trim();
  const nameValid = trimmedName.length >= 3;
  const trimmedPin = pin.trim();
  const pinValid = /^\d{4,}$/.test(trimmedPin);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const idVal = studentId.trim().toLowerCase();

    if (!nameValid) {
      showToast('Name must be at least 3 characters', 'error');
      return;
    }
    if (!/^[a-z0-9._-]+$/i.test(idVal)) {
      showToast('Student ID can only contain letters, numbers, dots, underscores, or hyphens.', 'error');
      return;
    }
    if (!pinValid) {
      showToast('PIN must be at least 4 digits', 'error');
      return;
    }
    if (existingIds.includes(idVal)) {
      showToast('Student ID already exists.', 'error');
      return;
    }

    setSaving(true);
    try {
      const studentEmail = buildStudentAuthEmail(idVal);
      const authPassword = toAuthPassword(trimmedPin);

      await createUserWithEmailAndPassword(secondaryAuth, studentEmail, authPassword);
      await secondarySignOut(secondaryAuth);

      await Promise.all([
        set(ref(database, `teachers/${teacherUid}/students/${idVal}`), {
          name: trimmedName,
          pin: trimmedPin
        }),
        set(ref(database, `studentMap/${idVal}`), teacherUid)
      ]);

      onAdded({
        id: idVal,
        name: trimmedName,
        pin: trimmedPin,
        isPresent: false,
        newPages: 0,
        rev: 0,
        remarks: '',
        revHeardBy: '',
        expanded: false,
        dirty: {}
      });
      showToast('Student added successfully!', 'success');
      onClose();
    } catch (err) {
      console.error(err);
      const code = (err as { code?: string })?.code;
      showToast(
        code === 'auth/email-already-in-use'
          ? 'Student ID already exists.'
          : 'Could not save student.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-student-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[440px] rounded-[22px] bg-white p-6 shadow-2xl">
        <h3 id="add-student-title" className="m-0 mb-4 text-lg font-bold text-slate-900">
          Add New Student
        </h3>
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col">
          <label htmlFor="new-student-name" className="mb-1 text-xs font-semibold text-slate-700">
            Student Name
          </label>
          <input
            id="new-student-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Yasin"
            minLength={3}
            required
            className={`rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
              !nameValid && trimmedName.length > 0
                ? 'border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
            }`}
          />
          <small
            className={`mb-3.5 mt-1 text-xs ${
              trimmedName.length === 0
                ? 'text-slate-500'
                : nameValid
                  ? 'text-emerald-700'
                  : 'text-red-600'
            }`}
          >
            {nameValid ? 'Name looks good.' : 'Name must be at least 3 characters.'}
          </small>

          <label htmlFor="new-student-id" className="mb-1 text-xs font-semibold text-slate-700">
            Student ID
          </label>
          <input
            id="new-student-id"
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. 1001"
            required
            className="mb-3.5 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <label htmlFor="new-student-pin" className="mb-1 text-xs font-semibold text-slate-700">
            Login PIN
          </label>
          <input
            id="new-student-pin"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="e.g. 1234"
            minLength={4}
            required
            className={`rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
              !pinValid && trimmedPin.length > 0
                ? 'border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
            }`}
          />
          <small
            className={`mb-5 mt-1 text-xs ${
              trimmedPin.length === 0
                ? 'text-slate-500'
                : pinValid
                  ? 'text-emerald-700'
                  : 'text-red-600'
            }`}
          >
            {pinValid ? 'PIN looks good.' : 'PIN must be at least 4 digits.'}
          </small>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#146c43] bg-white px-5 py-2.5 text-sm font-bold text-[#146c43] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl border-0 bg-[#111827] px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-65"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== Delete Student Modal ==================== */

export interface DeleteStudentModalProps {
  student: TeacherStudentRow | null;
  teacherUid: string;
  onClose: () => void;
  onDeleted: (studentId: string) => void;
}

export function DeleteStudentModal({
  student,
  teacherUid,
  onClose,
  onDeleted
}: DeleteStudentModalProps) {
  const { showToast } = useToast();
  const [deleting, setDeleting] = useState(false);

  useModalEffects(Boolean(student), onClose);

  if (!student) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await Promise.all([
        remove(ref(database, `teachers/${teacherUid}/students/${student.id}`)),
        remove(ref(database, `studentMap/${student.id}`))
      ]);
      onDeleted(student.id);
      showToast('Student removed successfully.', 'success');
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Could not remove student.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-student-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[420px] rounded-[22px] bg-white p-6 shadow-2xl">
        <h3 id="delete-student-title" className="m-0 mb-2 text-lg font-bold text-slate-900">
          Remove Student?
        </h3>
        <p className="m-0 mb-5 text-[13px] leading-relaxed text-[#8E785C]">
          This will permanently delete <strong>{student.name}</strong> and remove their mapping.
          This cannot be undone.
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[#146c43] bg-white px-5 py-2.5 text-sm font-bold text-[#146c43] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleConfirm()}
            className="cursor-pointer rounded-xl border-0 bg-[#b71c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-65"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== Monthly Progress + Nested Edit Modal ==================== */

export interface MonthlyProgressModalProps {
  student: TeacherStudentRow | null;
  teacherUid: string;
  todayStr: string;
  onClose: () => void;
  onTodayUpdated: (studentId: string, entry: DailyLogEntry) => void;
}

interface ProgressRow {
  date: string;
  newPages: number;
  rev: number;
  isPresent: boolean;
  remarks: string;
  revHeardBy: string;
}

export function MonthlyProgressModal({
  student,
  teacherUid,
  todayStr,
  onClose,
  onTodayUpdated
}: MonthlyProgressModalProps) {
  const { showToast } = useToast();
  const yearOptions = useMemo(() => getYearOptions(), []);

  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ProgressRow[]>([]);

  // Nested edit modal state
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editNew, setEditNew] = useState(0);
  const [editRev, setEditRev] = useState(0);
  const [editPresent, setEditPresent] = useState(false);
  const [editRemarks, setEditRemarks] = useState('');
  const [editHeardBy, setEditHeardBy] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const handleCloseAll = useCallback(() => {
    setEditingDate(null);
    setEditMode(false);
    onClose();
  }, [onClose]);

  useModalEffects(Boolean(student), handleCloseAll);

  const loadMonth = useCallback(async () => {
    if (!student || !teacherUid) return;
    setLoading(true);
    const prefix = `${year}-${month}`;

    try {
      const monthQuery = query(
        ref(database, `teachers/${teacherUid}/logs`),
        orderByKey(),
        startAt(`${prefix}-01`),
        endAt(`${prefix}-31`)
      );
      const snap = await get(monthQuery);
      const snapshot = snap.exists() ? (snap.val() as LogsByDate) : {};
      const nextRows: ProgressRow[] = [];

      Object.keys(snapshot)
        .sort((a, b) => b.localeCompare(a))
        .forEach((dateKey) => {
          const entry = snapshot[dateKey]?.[student.id];
          if (!entry) return;
          nextRows.push({
            date: dateKey,
            newPages: Number(entry.newPages) || 0,
            rev: Number(entry.rev) || 0,
            isPresent: entry.isPresent === true,
            remarks: String(entry.remarks ?? ''),
            revHeardBy: String(entry.revHeardBy ?? '')
          });
        });

      setRows(nextRows);
    } catch (err) {
      console.error(err);
      setRows([]);
      showToast('Unable to load monthly data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [student, teacherUid, year, month, showToast]);

  useEffect(() => {
    if (!student) return;
    const today = new Date();
    setMonth(String(today.getMonth() + 1).padStart(2, '0'));
    setYear(String(today.getFullYear()));
    setEditMode(false);
    setEditingDate(null);
  }, [student]);

  useEffect(() => {
    if (student) {
      void loadMonth();
    }
  }, [student, month, year, loadMonth]);

  if (!student) return null;

  const openEditRow = (row: ProgressRow) => {
    setEditingDate(row.date);
    setEditNew(clampInt(row.newPages, 0, MAX_QURAN_PAGES));
    setEditRev(clampInt(row.rev, 0, MAX_QURAN_PAGES));
    setEditPresent(row.isPresent);
    setEditRemarks(row.remarks);
    setEditHeardBy(row.revHeardBy);
  };

  const handleSaveEdit = async () => {
    if (!editingDate) return;
    setSavingEdit(true);
    const payload: DailyLogEntry = {
      name: student.name,
      isPresent: editPresent,
      newPages: clampInt(editNew, 0, MAX_QURAN_PAGES),
      rev: clampInt(editRev, 0, MAX_QURAN_PAGES),
      remarks: editRemarks.trim(),
      revHeardBy: editHeardBy.trim()
    };

    try {
      await update(ref(database, `teachers/${teacherUid}/logs/${editingDate}/${student.id}`), payload);
      showToast('Progress updated successfully.', 'success');
      if (editingDate === todayStr) {
        onTodayUpdated(student.id, payload);
      }
      setEditingDate(null);
      await loadMonth();
    } catch (err) {
      console.error(err);
      showToast('Failed to update progress.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseAll();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-[22px] bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 id="progress-modal-title" className="m-0 text-lg font-bold text-slate-900">
            Monthly Progress - {student.name}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditMode((prev) => !prev)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold ${
                editMode
                  ? 'border-[#80e27e] bg-[#80e27e] text-[#004d40]'
                  : 'border-[#146c43] bg-white text-[#146c43]'
              }`}
            >
              {editMode ? 'Done' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={handleCloseAll}
              aria-label="Close"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-2xl leading-none text-[#8E785C] hover:bg-[#8E785C]/10"
            >
              ×
            </button>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="progress-filter-month" className="mb-1 block text-xs text-slate-600">
              Month
            </label>
            <select
              id="progress-filter-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="progress-filter-year" className="mb-1 block text-xs text-slate-600">
              Year
            </label>
            <select
              id="progress-filter-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-h-[320px] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-center text-xs">
            <thead className="sticky top-0 z-10 bg-[#4A90E2] text-white">
              <tr>
                <th className="sticky left-0 z-20 bg-[#4A90E2] px-3 py-2.5 text-left font-semibold">
                  Date
                </th>
                <th className="px-2 py-2.5 font-semibold">New</th>
                <th className="px-2 py-2.5 font-semibold">Rev</th>
                <th className="px-2 py-2.5 font-semibold">Present</th>
                <th className="px-2 py-2.5 font-semibold">Absent</th>
                <th className="px-2 py-2.5 text-left font-semibold">Remarks</th>
                <th className="px-2 py-2.5 text-left font-semibold">Heard by</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-4 text-slate-500">
                    Loading monthly data...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-slate-500">
                    No history found for this month.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const formatted = formatDateKey(row.date, 'en-GB', {
                    day: '2-digit',
                    month: 'short'
                  });
                  return (
                    <tr key={row.date} className="hover:bg-slate-50">
                      <td className="sticky left-0 bg-white px-3 py-2 text-left text-[11px] font-medium text-slate-700">
                        <div className="flex items-center gap-1.5">
                          {editMode && (
                            <button
                              type="button"
                              onClick={() => openEditRow(row)}
                              title={`Edit ${formatted}`}
                              className="cursor-pointer rounded-md border-0 bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-200"
                            >
                              ✎
                            </button>
                          )}
                          <span>{formatted}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2">{row.newPages > 0 ? row.newPages : ''}</td>
                      <td className="px-2 py-2">{row.rev > 0 ? row.rev : ''}</td>
                      <td className="px-2 py-2 font-bold text-[#137333]">
                        {row.isPresent ? 1 : 0}
                      </td>
                      <td className="bg-[#ffebee] px-2 py-2 font-bold text-[#b71c1c]">
                        {row.isPresent ? 0 : 1}
                      </td>
                      <td className="px-2 py-2 text-left text-[11px]">{row.remarks}</td>
                      <td className="px-2 py-2 text-left text-[11px]">{row.revHeardBy}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nested Date Edit Modal */}
      {editingDate && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingDate(null);
          }}
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-[460px] rounded-[22px] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="m-0 text-base font-bold text-slate-900">
                Edit Log - {student.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDate(null)}
                aria-label="Close edit modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-2xl leading-none text-[#8E785C]"
              >
                ×
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1 block text-xs text-slate-600">Date</span>
                <div className="rounded-[10px] border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">
                  {formatDateKey(editingDate, 'en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-new" className="mb-1 block text-xs text-slate-600">
                    New
                  </label>
                  <select
                    id="edit-new"
                    value={editNew}
                    onChange={(e) => setEditNew(clampInt(e.target.value, 0, MAX_QURAN_PAGES))}
                    className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {PAGE_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-rev" className="mb-1 block text-xs text-slate-600">
                    Rev
                  </label>
                  <select
                    id="edit-rev"
                    value={editRev}
                    onChange={(e) => setEditRev(clampInt(e.target.value, 0, MAX_QURAN_PAGES))}
                    className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {PAGE_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="mb-1 block text-xs text-slate-600">Attendance</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditPresent(true)}
                    className={`flex-1 cursor-pointer rounded-xl border px-3 py-2 text-sm font-bold ${
                      editPresent
                        ? 'border-[#80e27e] bg-[#80e27e] text-[#004d40]'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    Present
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPresent(false)}
                    className={`flex-1 cursor-pointer rounded-xl border px-3 py-2 text-sm font-bold ${
                      !editPresent
                        ? 'border-[#ff8a80] bg-[#ff8a80] text-[#b71c1c]'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    Absent
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="edit-heard-by" className="mb-1 block text-xs text-slate-600">
                  Revision heard by
                </label>
                <input
                  id="edit-heard-by"
                  type="text"
                  value={editHeardBy}
                  onChange={(e) => setEditHeardBy(e.target.value)}
                  placeholder="Enter name"
                  className="w-full rounded-[10px] border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-remarks" className="mb-1 block text-xs text-slate-600">
                  Remarks
                </label>
                <input
                  id="edit-remarks"
                  type="text"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Enter remarks"
                  className="w-full rounded-[10px] border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => void handleSaveEdit()}
                  className="w-full cursor-pointer rounded-xl border-0 bg-[#146c43] px-5 py-3 text-sm font-bold text-white hover:bg-[#0f5233] disabled:opacity-65"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== Game Results Modal ==================== */

export interface GameResultModalProps {
  student: TeacherStudentRow | null;
  teacherUid: string;
  onClose: () => void;
}

interface GameResultRow {
  levelKey: string;
  label: string;
  points: number;
  total: number;
}

export function GameResultModal({ student, teacherUid, onClose }: GameResultModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [results, setResults] = useState<GameResultRow[]>([]);

  useModalEffects(Boolean(student), onClose);

  useEffect(() => {
    if (!student || !teacherUid) return;
    let active = true;
    setLoading(true);
    setError(false);

    get(ref(database, `teachers/${teacherUid}/students/${student.id}/gameResults`))
      .then((snap) => {
        if (!active) return;
        const data = snap.exists() ? (snap.val() as Record<string, number>) : {};
        const parsed = Object.keys(data)
          .filter((key) => /^level\d+$/.test(key))
          .sort((a, b) => Number(a.replace('level', '')) - Number(b.replace('level', '')))
          .map((levelKey) => ({
            levelKey,
            label: `Level ${levelKey.replace('level', '')}`,
            points: Number(data[levelKey]) || 0,
            total: levelKey === 'level2' ? 360 : levelKey === 'level3' ? 280 : 340
          }));
        setResults(parsed);
      })
      .catch((err) => {
        console.error(err);
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [student, teacherUid]);

  if (!student) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-result-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[520px] rounded-[22px] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 id="game-result-title" className="m-0 text-lg font-bold text-slate-900">
            {student.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-2xl leading-none text-[#8E785C]"
          >
            ×
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-center text-[13px]">
            <thead className="bg-[#4A90E2] text-white">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Level</th>
                <th className="px-4 py-2.5 font-semibold">Points Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={2} className="p-4 text-slate-500">
                    Loading game results...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={2} className="p-4 text-red-700">
                    Unable to load game results.
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={2} className="p-4 text-slate-500">
                    No game results yet.
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r.levelKey}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{r.label}</td>
                    <td className="px-4 py-3 font-bold text-[#146c43]">
                      {r.points} / {r.total}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
