import { useCallback, useEffect, useMemo, useState } from 'react';
import { endAt, get, orderByKey, query, ref, startAt, update } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { database } from '../lib/firebase';
import {
  MAX_QURAN_PAGES,
  clampInt,
  formatDateKey,
  getLocalDateStr,
  getLocalMonthPrefix
} from '../lib/utils';

interface DailyLogEntry {
  name?: string;
  isPresent?: boolean;
  newPages?: number;
  rev?: number;
  revHeardBy?: string;
  remarks?: string;
}

interface MonthlyHistoryRow {
  dateKey: string;
  isPresent: boolean;
  newPages: number;
  rev: number;
  remarks: string;
}

const PAGE_OPTIONS = Array.from({ length: MAX_QURAN_PAGES + 1 }, (_, i) => i);

export function StudentPage() {
  const navigate = useNavigate();
  const { teacherUid, studentId, studentData } = useAuth();
  const { showToast } = useToast();

  const todayStr = useMemo(() => getLocalDateStr(), []);
  const currentMonthPrefix = useMemo(() => getLocalMonthPrefix(), []);
  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }),
    []
  );

  const studentName = studentData?.name || 'Student';
  const firstName = studentName.split(' ')[0];

  const [isPresent, setIsPresent] = useState(false);
  const [newPages, setNewPages] = useState(0);
  const [rev, setRev] = useState(0);
  const [revHeardBy, setRevHeardBy] = useState('');
  const [hasExistingToday, setHasExistingToday] = useState(false);
  const [loadingToday, setLoadingToday] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyRows, setHistoryRows] = useState<MonthlyHistoryRow[]>([]);

  // Load today's existing entry
  useEffect(() => {
    if (!teacherUid || !studentId) return;
    let active = true;

    const todayRef = ref(database, `teachers/${teacherUid}/logs/${todayStr}/${studentId}`);
    get(todayRef)
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const data = snap.val() as DailyLogEntry;
        setIsPresent(data.isPresent === true);
        setNewPages(clampInt(data.newPages ?? 0, 0, MAX_QURAN_PAGES));
        setRev(clampInt(data.rev ?? 0, 0, MAX_QURAN_PAGES));
        setRevHeardBy(String(data.revHeardBy ?? ''));
        setHasExistingToday(true);
      })
      .catch((err) => {
        console.error('Failed to load today data:', err);
      })
      .finally(() => {
        if (active) setLoadingToday(false);
      });

    return () => {
      active = false;
    };
  }, [teacherUid, studentId, todayStr]);

  // Single RTDB range query for the current month's logs
  const loadMonthlyHistory = useCallback(async () => {
    if (!teacherUid || !studentId) return;
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const monthLogsQuery = query(
        ref(database, `teachers/${teacherUid}/logs`),
        orderByKey(),
        startAt(`${currentMonthPrefix}-01`),
        endAt(`${currentMonthPrefix}-31`)
      );
      const snap = await get(monthLogsQuery);

      if (!snap.exists()) {
        setHistoryRows([]);
        return;
      }

      const monthLogs = snap.val() as Record<string, Record<string, DailyLogEntry | undefined>>;
      const rows: MonthlyHistoryRow[] = [];

      Object.keys(monthLogs)
        .sort((a, b) => b.localeCompare(a))
        .forEach((dateKey) => {
          const entry = monthLogs[dateKey]?.[studentId];
          if (!entry) return;
          rows.push({
            dateKey,
            isPresent: entry.isPresent === true,
            newPages: Number(entry.newPages) || 0,
            rev: Number(entry.rev) || 0,
            remarks: String(entry.remarks ?? '').trim()
          });
        });

      setHistoryRows(rows);
    } catch (err) {
      console.error('Failed to load monthly history:', err);
      setHistoryError('Unable to load monthly history right now.');
    } finally {
      setHistoryLoading(false);
    }
  }, [teacherUid, studentId, currentMonthPrefix]);

  // Modal Escape key + body scroll lock
  useEffect(() => {
    if (!historyOpen) return;
    document.body.classList.add('modal-open');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHistoryOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', handleKey);
    };
  }, [historyOpen]);

  const handleOpenHistory = () => {
    setHistoryOpen(true);
    void loadMonthlyHistory();
  };

  // Field-level update preserves teacher-owned fields like remarks
  const handleSubmit = async () => {
    if (!teacherUid || !studentId) return;
    setSubmitting(true);

    const payload = {
      name: studentName,
      isPresent,
      newPages: clampInt(newPages, 0, MAX_QURAN_PAGES),
      rev: clampInt(rev, 0, MAX_QURAN_PAGES),
      revHeardBy: revHeardBy.trim()
    };

    try {
      const studentLogRef = ref(database, `teachers/${teacherUid}/logs/${todayStr}/${studentId}`);
      await update(studentLogRef, payload);
      setHasExistingToday(true);
      showToast('Progress Saved! Alhamdulillah.');
      if (historyOpen) {
        void loadMonthlyHistory();
      }
    } catch (err) {
      console.error(err);
      showToast('Error saving data.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={studentName}
      subtitle={`ID: ${studentId ?? '...'}`}
      activeMenuKey="home"
      roleOverride="student"
      showAvatar
      avatarBg="#4A90E2"
      showDonateButton
    >
      {/* Greeting */}
      <section className="px-5 pt-5 sm:px-8 sm:pt-6">
        <h1 className="m-0 mb-1 text-[22px] font-bold text-[#5C4B37]">
          Assalamu Alaikum, {firstName}!
        </h1>
        <p className="m-0 text-[13px] text-[#888888]">Submit your progress for {todayLabel}.</p>
      </section>

      {/* Ask CTA */}
      <div className="mx-5 mt-2 flex justify-end sm:mx-8">
        <a
          href="https://fatawa.xyz/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask a question"
          className="ask-cta relative inline-flex min-h-[44px] shrink-0 items-center justify-center overflow-hidden rounded-l-[20px] bg-white text-sm font-bold text-[#99aceb] no-underline shadow-sm transition-colors hover:bg-slate-50"
        >
          <span className="ask-cta-label absolute whitespace-nowrap">Ask</span>
          <span className="ask-cta-question absolute whitespace-nowrap">have any questions ?</span>
        </a>
      </div>

      {/* Daily Entry Card */}
      <section className="mx-5 my-5 rounded-2xl bg-white p-5 shadow-[0_4px_15px_rgba(0,0,0,0.05)] sm:mx-8 sm:p-6">
        <h3 className="m-0 mb-5 flex items-center gap-2 text-base font-bold text-[#5C4B37]">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
          Today&apos;s Learning
        </h3>

        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#eaeaea] p-2.5">
          <span className="text-sm font-semibold text-[#333]">Mark Attendance Today</span>
          <div className="flex overflow-hidden rounded-[20px] bg-[#f1f3f4]">
            <button
              type="button"
              disabled={loadingToday}
              onClick={() => setIsPresent(true)}
              className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold transition-colors ${
                isPresent ? 'bg-[#80e27e] text-[#004d40]' : 'bg-transparent text-[#888]'
              }`}
            >
              Present
            </button>
            <button
              type="button"
              disabled={loadingToday}
              onClick={() => setIsPresent(false)}
              className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold transition-colors ${
                !isPresent ? 'bg-[#ff8a80] text-[#b71c1c]' : 'bg-transparent text-[#888]'
              }`}
            >
              Absent
            </button>
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between rounded-xl bg-[#f4f5f7] p-2.5">
          <label htmlFor="inp-new" className="text-sm font-semibold text-[#333]">
            New Pages
          </label>
          <select
            id="inp-new"
            value={newPages}
            disabled={loadingToday}
            onChange={(e) => setNewPages(clampInt(e.target.value, 0, MAX_QURAN_PAGES))}
            aria-label="New pages"
            className="min-w-[84px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
          >
            {PAGE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-5 flex items-center justify-between rounded-xl bg-[#f4f5f7] p-2.5">
          <label htmlFor="inp-rev" className="text-sm font-semibold text-[#333]">
            Revision Pages
          </label>
          <select
            id="inp-rev"
            value={rev}
            disabled={loadingToday}
            onChange={(e) => setRev(clampInt(e.target.value, 0, MAX_QURAN_PAGES))}
            aria-label="Revision pages"
            className="min-w-[84px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
          >
            {PAGE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-[#f3f3f3] pt-3">
          <label htmlFor="inp-rev-heard-by" className="min-w-[90px] text-[13px] font-semibold text-slate-600">
            Heard by
          </label>
          <input
            id="inp-rev-heard-by"
            type="text"
            value={revHeardBy}
            disabled={loadingToday}
            onChange={(e) => setRevHeardBy(e.target.value)}
            placeholder="Enter name"
            className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <button
          type="button"
          disabled={submitting || loadingToday}
          onClick={() => void handleSubmit()}
          className="mt-4 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-2xl border-0 bg-[#111827] text-base font-bold text-white shadow-[0_18px_40px_rgba(17,24,39,0.16)] transition-transform hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting
            ? 'Saving...'
            : hasExistingToday
              ? 'Update Progress'
              : 'Submit Progress'}
        </button>
      </section>

      {/* Action Banners */}
      <section className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] sm:gap-5 sm:px-8">
        <button
          type="button"
          onClick={handleOpenHistory}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-end rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-3.webp")' }}
        >
          PROGRESS
        </button>

        <button
          type="button"
          onClick={() => navigate('/learn-arabic')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-start rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
        >
          LEARN ARABIC
        </button>

        <button
          type="button"
          onClick={() => navigate('/qiraat')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-end rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-3.webp")' }}
        >
          QIRA&apos;AT
        </button>

        <button
          type="button"
          onClick={() => navigate('/thajweed')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-start rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
        >
          THAJWEED
        </button>

        <button
          type="button"
          onClick={() => navigate('/certificates')}
          className="flex min-h-[120px] w-full cursor-pointer items-center justify-end rounded-[20px] border border-white bg-cover bg-center px-[18px] text-[15px] font-bold text-black shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition-transform hover:-translate-y-0.5"
          style={{ backgroundImage: 'url("/images/Banner/banner-3.webp")' }}
        >
          CERTIFICATES
        </button>
      </section>

      {/* Monthly Progress Modal */}
      {historyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="monthly-progress-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false);
          }}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[85vh] w-full max-w-[680px] overflow-hidden rounded-[22px] bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 id="monthly-progress-title" className="m-0 text-lg font-bold text-slate-900">
                Monthly Progress
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close monthly progress"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-2xl leading-none text-[#8E785C] hover:bg-[#8E785C]/10"
              >
                ×
              </button>
            </div>

            <div className="max-h-[360px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-center text-xs">
                <thead className="sticky top-0 z-10 bg-[#4A90E2] text-white">
                  <tr>
                    <th className="sticky left-0 z-20 bg-[#4A90E2] px-3 py-2.5 text-left font-semibold">
                      Date
                    </th>
                    <th className="px-2.5 py-2.5 font-semibold">New</th>
                    <th className="px-2.5 py-2.5 font-semibold">Rev</th>
                    <th className="px-2.5 py-2.5 font-semibold">Present</th>
                    <th className="px-2.5 py-2.5 font-semibold">Absent</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Teacher Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {historyLoading ? (
                    <tr>
                      <td colSpan={6} className="p-5 text-slate-500">
                        Loading monthly history...
                      </td>
                    </tr>
                  ) : historyError ? (
                    <tr>
                      <td colSpan={6} className="p-5 text-red-700">
                        {historyError}
                      </td>
                    </tr>
                  ) : historyRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-5 text-slate-500">
                        No history yet for this month.
                      </td>
                    </tr>
                  ) : (
                    historyRows.map((row) => {
                      const formattedDate = formatDateKey(row.dateKey, 'en-GB', {
                        day: '2-digit',
                        month: 'short'
                      });
                      return (
                        <tr key={row.dateKey} className="hover:bg-slate-50">
                          <td className="sticky left-0 bg-white px-3 py-2 text-left text-[11px] font-medium text-slate-700">
                            {formattedDate}
                          </td>
                          <td className="px-2.5 py-2">{row.newPages > 0 ? row.newPages : ''}</td>
                          <td className="px-2.5 py-2">{row.rev > 0 ? row.rev : ''}</td>
                          <td
                            className={`px-2.5 py-2 ${
                              row.isPresent ? 'font-bold text-[#137333]' : 'text-slate-500'
                            }`}
                          >
                            {row.isPresent ? '1' : '0'}
                          </td>
                          <td
                            className={`px-2.5 py-2 ${
                              !row.isPresent
                                ? 'bg-[#ffebee] font-bold text-[#b71c1c]'
                                : 'text-slate-500'
                            }`}
                          >
                            {row.isPresent ? '0' : '1'}
                          </td>
                          <td
                            className={`px-3 py-2 text-left text-[11px] ${
                              row.remarks ? 'text-[#1b5e20]' : 'text-slate-400'
                            }`}
                          >
                            {row.remarks}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
