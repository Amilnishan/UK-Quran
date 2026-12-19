import { useCallback, useEffect, useMemo, useState } from 'react';
import { endAt, get, orderByKey, query, ref, startAt, update } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import {
  AddStudentModal,
  DeleteStudentModal,
  GameResultModal,
  MonthlyProgressModal
} from '../components/teacher/TeacherModals';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { database } from '../lib/firebase';
import type { DailyLogEntry, LogsByDate, StudentMapEntry } from '../lib/report-helpers';
import { MAX_QURAN_PAGES, clampInt, getLocalDateStr } from '../lib/utils';
import type { TeacherStudentRow } from '../types/teacher';

const BACKFILL_LOOKBACK_DAYS = 14;
const PAGE_OPTIONS = Array.from({ length: MAX_QURAN_PAGES + 1 }, (_, i) => i);

export function TeacherPage() {
  const navigate = useNavigate();
  const { teacherUid, user } = useAuth();
  const { showToast } = useToast();

  const activeTeacherUid = teacherUid ?? user?.uid ?? '';
  const todayStr = useMemo(() => getLocalDateStr(), []);
  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
    []
  );

  const [students, setStudents] = useState<TeacherStudentRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveLabel, setSaveLabel] = useState('Save Daily Report');

  // Modals state
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeacherStudentRow | null>(null);
  const [progressTarget, setProgressTarget] = useState<TeacherStudentRow | null>(null);
  const [gameTarget, setGameTarget] = useState<TeacherStudentRow | null>(null);

  const autoBackfillMissedDays = useCallback(
    async (rawStudents: Record<string, StudentMapEntry>) => {
      const studentIds = Object.keys(rawStudents);
      if (!activeTeacherUid || studentIds.length === 0) return;

      const cacheKey = `ukquran_backfill_${activeTeacherUid}`;
      if (localStorage.getItem(cacheKey) === todayStr) return;

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - BACKFILL_LOOKBACK_DAYS);

      const rangeSnap = await get(
        query(
          ref(database, `teachers/${activeTeacherUid}/logs`),
          orderByKey(),
          startAt(getLocalDateStr(startDate)),
          endAt(getLocalDateStr(yesterday))
        )
      );

      const existingLogs = rangeSnap.exists() ? (rangeSnap.val() as LogsByDate) : {};
      const updates: Record<string, DailyLogEntry> = {};

      for (let i = 1; i <= BACKFILL_LOOKBACK_DAYS; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = getLocalDateStr(d);
        const dayLog = existingLogs[dayStr] || {};

        studentIds.forEach((studentId) => {
          if (!dayLog[studentId]) {
            updates[`teachers/${activeTeacherUid}/logs/${dayStr}/${studentId}`] = {
              name: rawStudents[studentId]?.name || 'Student',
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
    },
    [activeTeacherUid, todayStr]
  );

  useEffect(() => {
    if (!activeTeacherUid) return;
    let active = true;
    setLoading(true);

    const studentsRef = ref(database, `teachers/${activeTeacherUid}/students`);
    const todayLogRef = ref(database, `teachers/${activeTeacherUid}/logs/${todayStr}`);

    Promise.all([get(studentsRef), get(todayLogRef)])
      .then(([snapshot, logSnap]) => {
        if (!active) return;
        const rawStudents: Record<string, StudentMapEntry> = {};
        const logData = logSnap.exists()
          ? (logSnap.val() as Record<string, DailyLogEntry | undefined>)
          : {};
        const loaded: TeacherStudentRow[] = [];

        if (snapshot.exists()) {
          snapshot.forEach((child) => {
            const key = child.key;
            if (!key) return;
            const val = (child.val() as StudentMapEntry) || {};
            rawStudents[key] = val;
            const todayEntry = logData[key] || {};
            loaded.push({
              id: key,
              name: val.name || 'Student',
              pin: val.pin || '0000',
              isPresent: todayEntry.isPresent === true,
              newPages: Number(todayEntry.newPages) || 0,
              rev: Number(todayEntry.rev) || 0,
              remarks: String(todayEntry.remarks || ''),
              revHeardBy: String(todayEntry.revHeardBy || ''),
              expanded: false,
              dirty: {}
            });
          });
        }

        setStudents(loaded);
        autoBackfillMissedDays(rawStudents).catch((err) => console.warn('Backfill skipped:', err));
      })
      .catch((err) => {
        console.error(err);
        showToast('Error loading student data', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTeacherUid, todayStr, autoBackfillMissedDays, showToast]);

  const visibleStudents = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return students;
    return students.filter((s) => s.name.toLowerCase().includes(term));
  }, [students, searchTerm]);

  const presentCount = useMemo(() => students.filter((s) => s.isPresent).length, [students]);

  const patchStudent = useCallback(
    (studentId: string, updater: (prev: TeacherStudentRow) => TeacherStudentRow) => {
      setStudents((prev) => prev.map((s) => (s.id === studentId ? updater(s) : s)));
    },
    []
  );

  const handleMarkAllPresent = () => {
    setStudents((prev) =>
      prev.map((s) => ({
        ...s,
        isPresent: true,
        dirty: { ...s.dirty, isPresent: true }
      }))
    );
  };

  /**
   * Concurrency-safe Daily Save:
   * Fetches latest today snapshot first so student self-submissions made after
   * the teacher opened this page are preserved unless the teacher explicitly edited that field.
   */
  const handleSaveDailyReport = async () => {
    if (!activeTeacherUid) return;
    setSaving(true);
    setSaveLabel('Saving to Database...');

    try {
      const logRef = ref(database, `teachers/${activeTeacherUid}/logs/${todayStr}`);
      const latestSnap = await get(logRef);
      const latestDayData = latestSnap.exists()
        ? (latestSnap.val() as Record<string, DailyLogEntry | undefined>)
        : {};

      const mergedPayload: Record<string, DailyLogEntry> = {};
      students.forEach((s) => {
        const remote = latestDayData[s.id] || {};
        mergedPayload[s.id] = {
          name: s.name,
          isPresent: s.dirty.isPresent ? s.isPresent : (remote.isPresent ?? s.isPresent),
          newPages: s.dirty.newPages ? s.newPages || 0 : (remote.newPages ?? s.newPages ?? 0),
          rev: s.dirty.rev ? s.rev || 0 : (remote.rev ?? s.rev ?? 0),
          revHeardBy: s.dirty.revHeardBy
            ? s.revHeardBy || ''
            : (remote.revHeardBy ?? s.revHeardBy ?? ''),
          remarks: s.dirty.remarks ? s.remarks || '' : (remote.remarks ?? s.remarks ?? '')
        };
      });

      await update(logRef, mergedPayload);

      setStudents((prev) =>
        prev.map((s) => {
          const saved = mergedPayload[s.id];
          if (!saved) return { ...s, dirty: {} };
          return {
            ...s,
            isPresent: saved.isPresent === true,
            newPages: Number(saved.newPages) || 0,
            rev: Number(saved.rev) || 0,
            revHeardBy: saved.revHeardBy || '',
            remarks: saved.remarks || '',
            dirty: {}
          };
        })
      );

      showToast('Daily report saved successfully!', 'success');
      setSaveLabel('✅ Saved Successfully!');
      window.setTimeout(() => setSaveLabel('Save Daily Report'), 2000);
    } catch (err) {
      console.error(err);
      showToast('Could not save report.', 'error');
      setSaveLabel('Save Daily Report');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Assalaamu Alaikum , Usthad"
      subtitle={formattedToday}
      activeMenuKey="home"
      roleOverride="teacher"
      showAvatar
      avatarBg="#F29C38"
    >
      {/* Summary Section */}
      <section className="grid grid-cols-[1fr_1fr_1.2fr] gap-2.5 px-5 py-4 sm:gap-4 sm:px-8 sm:pb-4 sm:pt-6">
        <div className="flex h-[90px] flex-col justify-between rounded-[18px] bg-[#ECECEC] p-3 sm:h-[100px] sm:p-4">
          <span className="text-[11px] font-semibold leading-tight text-[#888888]">
            TOTAL
            <br />
            STUDENTS
          </span>
          <h3 className="m-0 text-2xl font-bold text-[#333333] sm:text-[28px]">
            {loading ? '...' : students.length}
          </h3>
        </div>

        <div className="flex h-[90px] flex-col justify-between rounded-[18px] bg-[#82EE85] p-3 text-[#004d40] sm:h-[100px] sm:p-4">
          <span className="text-[11px] font-semibold leading-tight opacity-85">
            PRESENT
            <br />
            TODAY
          </span>
          <h3 className="m-0 text-2xl font-bold sm:text-[28px]">
            {loading ? '...' : presentCount}
          </h3>
        </div>

        <div className="flex h-[90px] flex-col justify-between gap-1.5 sm:h-[100px] sm:gap-2">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="flex flex-1 cursor-pointer items-center justify-center rounded-xl border-0 bg-[#FFF3E0] px-2 text-[11px] font-bold text-[#D88212] hover:bg-[#ffe4ba] sm:text-xs"
          >
            Mark All Present
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#146c43] bg-white px-2 text-[11px] font-bold text-[#146c43] hover:bg-slate-50 sm:text-xs"
          >
            <span>+ Add Student</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#146c43] bg-white px-2 text-[11px] font-bold text-[#146c43] hover:bg-slate-50 sm:text-xs"
          >
            <span>View Reports</span>
          </button>
        </div>
      </section>

      {/* Search */}
      <section className="px-4 pb-4 sm:px-8 sm:pb-5">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search student by name"
          className="w-full rounded-full border border-slate-200 bg-white px-[18px] py-3.5 text-sm shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none focus:border-[#F29C38] focus:ring-[3px] focus:ring-[#F29C38]/15"
        />
      </section>

      {/* Student Roster */}
      <section className="grid grid-cols-1 gap-4 px-4 md:grid-cols-2 md:gap-5 sm:px-8">
        {loading ? (
          <div className="col-span-full rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            Loading students...
          </div>
        ) : visibleStudents.length === 0 ? (
          <div className="col-span-full rounded-2xl bg-white p-6 text-center text-sm text-[#888] shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            {searchTerm.trim()
              ? `No student found matching “${searchTerm.trim()}”.`
              : 'No students added yet.'}
          </div>
        ) : (
          visibleStudents.map((student) => (
            <article
              key={student.id}
              className={`rounded-2xl border-l-[5px] bg-white p-[18px] shadow-[0_4px_15px_rgba(0,0,0,0.04)] ${
                student.isPresent ? 'border-l-[#2e7d32]' : 'border-l-[#EA4335]'
              }`}
            >
              {/* Card Header */}
              <div
                role="button"
                tabIndex={0}
                onClick={() =>
                  patchStudent(student.id, (s) => ({ ...s, expanded: !s.expanded }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    patchStudent(student.id, (s) => ({ ...s, expanded: !s.expanded }));
                  }
                }}
                className="flex cursor-pointer items-center justify-between gap-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#ffcc80]">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                      <path
                        d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z"
                        fill="white"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h4 className="m-0 truncate text-base font-semibold text-slate-900">
                      {student.name}
                    </h4>
                    <p className="m-0 mt-0.5 text-xs font-medium text-[#888]">ID: {student.id}</p>
                    <p className="m-0 text-xs font-medium text-[#888]">PIN: {student.pin}</p>
                  </div>
                </div>

                <div
                  className="flex shrink-0 items-center gap-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex overflow-hidden rounded-[20px] bg-[#f1f3f4]">
                    <button
                      type="button"
                      onClick={() =>
                        patchStudent(student.id, (s) => ({
                          ...s,
                          isPresent: true,
                          dirty: { ...s.dirty, isPresent: true }
                        }))
                      }
                      className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold ${
                        student.isPresent
                          ? 'bg-[#80e27e] text-[#004d40]'
                          : 'bg-transparent text-[#aaa]'
                      }`}
                    >
                      P
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchStudent(student.id, (s) => ({
                          ...s,
                          isPresent: false,
                          dirty: { ...s.dirty, isPresent: true }
                        }))
                      }
                      className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold ${
                        !student.isPresent
                          ? 'bg-[#ff8a80] text-[#b71c1c]'
                          : 'bg-transparent text-[#aaa]'
                      }`}
                    >
                      A
                    </button>
                  </div>

                  <button
                    type="button"
                    title="Remove student"
                    aria-label={`Remove ${student.name}`}
                    onClick={() => setDeleteTarget(student)}
                    className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[10px] border border-[#b71c1c]/25 bg-[#fff5f5] text-[#b71c1c] hover:bg-[#ffe3e3]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="16"
                      height="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Expanded Details */}
              {student.expanded && (
                <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-slate-600">New Pages</span>
                      <select
                        value={student.newPages}
                        onChange={(e) => {
                          const val = clampInt(e.target.value, 0, MAX_QURAN_PAGES);
                          patchStudent(student.id, (s) => ({
                            ...s,
                            newPages: val,
                            dirty: { ...s.dirty, newPages: true }
                          }));
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold"
                      >
                        {PAGE_OPTIONS.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-slate-600">Revision Pages</span>
                      <select
                        value={student.rev}
                        onChange={(e) => {
                          const val = clampInt(e.target.value, 0, MAX_QURAN_PAGES);
                          patchStudent(student.id, (s) => ({
                            ...s,
                            rev: val,
                            dirty: { ...s.dirty, rev: true }
                          }));
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold"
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
                    <label
                      htmlFor={`heard-by-${student.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-600"
                    >
                      Revision heard by
                    </label>
                    <input
                      id={`heard-by-${student.id}`}
                      type="text"
                      value={student.revHeardBy}
                      placeholder="Enter name"
                      onChange={(e) => {
                        const val = e.target.value;
                        patchStudent(student.id, (s) => ({
                          ...s,
                          revHeardBy: val,
                          dirty: { ...s.dirty, revHeardBy: true }
                        }));
                      }}
                      className="w-full rounded-[10px] border border-[#eaeaea] p-2.5 text-[13px] outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`remark-${student.id}`}
                      className="mb-1 block text-xs font-semibold text-slate-600"
                    >
                      Remarks
                    </label>
                    <input
                      id={`remark-${student.id}`}
                      type="text"
                      value={student.remarks}
                      placeholder="Remarks..."
                      onChange={(e) => {
                        const val = e.target.value;
                        patchStudent(student.id, (s) => ({
                          ...s,
                          remarks: val,
                          dirty: { ...s.dirty, remarks: true }
                        }));
                      }}
                      className="w-full rounded-[10px] border border-[#eaeaea] p-2.5 text-[13px] outline-none focus:border-indigo-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setProgressTarget(student)}
                    className="w-full cursor-pointer rounded-xl border border-[#146c43] bg-white px-4 py-2.5 text-xs font-bold text-[#146c43] hover:bg-slate-50"
                  >
                    View Monthly Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameTarget(student)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200"
                  >
                    Game Result
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </section>

      {/* Floating Save Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-[100] flex justify-center border-t border-black/10 bg-[#F4F5F7]/95 px-5 py-4 backdrop-blur-md">
        <button
          type="button"
          disabled={saving || loading}
          onClick={() => void handleSaveDailyReport()}
          className="flex h-[50px] w-full max-w-[1200px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border-0 bg-[#111827] text-sm font-bold text-white shadow-md hover:bg-slate-800 disabled:opacity-65"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z" />
          </svg>
          <span>{saveLabel}</span>
        </button>
      </div>

      {/* Modals */}
      <AddStudentModal
        open={addOpen}
        teacherUid={activeTeacherUid}
        existingIds={students.map((s) => s.id)}
        onClose={() => setAddOpen(false)}
        onAdded={(newStudent) => setStudents((prev) => [...prev, newStudent])}
      />

      <DeleteStudentModal
        student={deleteTarget}
        teacherUid={activeTeacherUid}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(id) => setStudents((prev) => prev.filter((s) => s.id !== id))}
      />

      <MonthlyProgressModal
        student={progressTarget}
        teacherUid={activeTeacherUid}
        todayStr={todayStr}
        onClose={() => setProgressTarget(null)}
        onTodayUpdated={(id, entry) =>
          patchStudent(id, (s) => ({
            ...s,
            isPresent: entry.isPresent === true,
            newPages: Number(entry.newPages) || 0,
            rev: Number(entry.rev) || 0,
            remarks: String(entry.remarks ?? ''),
            revHeardBy: String(entry.revHeardBy ?? ''),
            dirty: {}
          }))
        }
      />

      <GameResultModal
        student={gameTarget}
        teacherUid={activeTeacherUid}
        onClose={() => setGameTarget(null)}
      />
    </AppShell>
  );
}
