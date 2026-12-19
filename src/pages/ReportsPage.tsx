import { useCallback, useEffect, useMemo, useState } from 'react';
import { endAt, get, orderByKey, query, ref, startAt } from 'firebase/database';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { archivedReports, type ArchivedMonthReport } from '../lib/archived-data';
import { isAdminEmail } from '../lib/auth';
import { database } from '../lib/firebase';
import {
  aggregateMonthlyLogs,
  calculateAvgGrade,
  getMostFrequent,
  type LogsByDate,
  type StudentMapEntry
} from '../lib/report-helpers';
import { MONTHS, getYearOptions } from '../types/teacher';

interface ReportRow {
  name: string;
  newPages: number | '';
  rev: number | '';
  present: number;
  absent: number;
  remark: string;
}

interface ReportSummary {
  totalStudents: number;
  avgGrade: string;
  avgPresence: string;
}

let cachedArabicFontB64: string | null = null;

async function loadArabicFontBase64(): Promise<string | null> {
  if (cachedArabicFontB64) return cachedArabicFontB64;
  try {
    const res = await fetch('/fonts/NotoNaskhArabic-Regular.b64');
    if (!res.ok) return null;
    cachedArabicFontB64 = await res.text();
    return cachedArabicFontB64;
  } catch {
    return null;
  }
}

export function ReportsPage() {
  const navigate = useNavigate();
  const { teacherUid, user } = useAuth();
  const { showToast } = useToast();

  const activeTeacherUid = teacherUid ?? user?.uid ?? '';
  const currentTeacherEmail = user?.email ? user.email.toLowerCase() : '';
  const yearOptions = useMemo(() => getYearOptions(), []);

  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [studentsObj, setStudentsObj] = useState<Record<string, StudentMapEntry>>({});
  const [logsData, setLogsData] = useState<LogsByDate>({});

  const monthName = useMemo(
    () => MONTHS.find((m) => m.value === month)?.label ?? month,
    [month]
  );

  const loadData = useCallback(async () => {
    if (!activeTeacherUid) return;
    setLoading(true);
    const prefix = `${year}-${month}`;

    try {
      const studentsRef = ref(database, `teachers/${activeTeacherUid}/students`);
      const logsQuery = query(
        ref(database, `teachers/${activeTeacherUid}/logs`),
        orderByKey(),
        startAt(`${prefix}-01`),
        endAt(`${prefix}-31`)
      );
      const [studentSnap, logSnap] = await Promise.all([get(studentsRef), get(logsQuery)]);
      setStudentsObj(
        studentSnap.exists() ? (studentSnap.val() as Record<string, StudentMapEntry>) : {}
      );
      setLogsData(logSnap.exists() ? (logSnap.val() as LogsByDate) : {});
    } catch (err) {
      console.error(err);
      showToast('Could not load report data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTeacherUid, year, month, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const { rows, summary } = useMemo<{ rows: ReportRow[]; summary: ReportSummary }>(() => {
    const key = `${year}-${month}`;
    const archived: ArchivedMonthReport | undefined = isAdminEmail(currentTeacherEmail)
      ? archivedReports[key]
      : undefined;

    if (archived) {
      let totalPresencePct = 0;
      let studentsWithData = 0;
      const archivedRows: ReportRow[] = archived.students.map((s) => {
        const totalDays = s.present + s.absent;
        if (totalDays > 0) {
          totalPresencePct += (s.present / totalDays) * 100;
          studentsWithData++;
        }
        return {
          name: s.name,
          newPages: '',
          rev: s.rev > 0 ? s.rev : '',
          present: s.present,
          absent: s.absent,
          remark: s.remarks || '-'
        };
      });

      const avgPresence =
        studentsWithData > 0 ? `${(totalPresencePct / studentsWithData).toFixed(0)}%` : '0%';
      return {
        rows: archivedRows,
        summary: {
          totalStudents: archived.students.length,
          avgGrade: '-',
          avgPresence
        }
      };
    }

    const { totals, allRemarksList } = aggregateMonthlyLogs(studentsObj, logsData, key);
    let totalPresencePct = 0;
    let studentsWithData = 0;
    const computedRows: ReportRow[] = [];

    Object.keys(totals).forEach((id) => {
      const st = totals[id];
      if (!st) return;
      if (st.loggedDays > 0) {
        totalPresencePct += (st.present / st.loggedDays) * 100;
        studentsWithData++;
      }
      const finalRemark = getMostFrequent(st.remarksList);
      computedRows.push({
        name: st.name,
        newPages: st.newPages > 0 ? st.newPages : '',
        rev: st.rev > 0 ? st.rev : '',
        present: st.present,
        absent: st.absent,
        remark: finalRemark
      });
    });

    const avgPresence =
      studentsWithData > 0 ? `${(totalPresencePct / studentsWithData).toFixed(0)}%` : '0%';
    const avgGrade = calculateAvgGrade(allRemarksList);

    return {
      rows: computedRows,
      summary: {
        totalStudents: Object.keys(studentsObj).length,
        avgGrade,
        avgPresence
      }
    };
  }, [year, month, currentTeacherEmail, studentsObj, logsData]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    showToast('downloading....');

    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const fontB64 = await loadArabicFontBase64();
      const hasArabicFont = Boolean(fontB64);

      if (fontB64) {
        doc.addFileToVFS('NotoNaskhArabic-Regular-normal.ttf', fontB64);
        doc.addFont('NotoNaskhArabic-Regular-normal.ttf', 'NotoNaskhArabic-Regular', 'normal');
        doc.setFont('NotoNaskhArabic-Regular');
      } else {
        doc.setFont('helvetica', 'bold');
      }

      doc.setFontSize(18);
      doc.setTextColor(216, 130, 18);
      doc.text(`Monthly Report - ${monthName} ${year}`, 14, 16);

      const cardY = 24;
      const cardH = 18;

      doc.setFillColor(255, 243, 224);
      doc.roundedRect(14, cardY, 90, cardH, 3, 3, 'F');
      doc.setFontSize(9);
      doc.setTextColor(136, 136, 136);
      doc.setFont('helvetica', 'normal');
      doc.text('Total Students', 18, cardY + 7);
      doc.setFontSize(14);
      doc.setTextColor(216, 130, 18);
      doc.setFont('helvetica', 'bold');
      doc.text(String(summary.totalStudents), 18, cardY + 14);

      doc.setFillColor(232, 240, 254);
      doc.roundedRect(110, cardY, 85, cardH, 3, 3, 'F');
      doc.setFontSize(9);
      doc.setTextColor(25, 103, 210);
      doc.setFont('helvetica', 'normal');
      doc.text('Avg Grade', 114, cardY + 7);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(String(summary.avgGrade), 114, cardY + 14);

      doc.setFillColor(230, 244, 234);
      doc.roundedRect(201, cardY, 85, cardH, 3, 3, 'F');
      doc.setFontSize(9);
      doc.setTextColor(19, 115, 51);
      doc.setFont('helvetica', 'normal');
      doc.text('Avg Presence', 205, cardY + 7);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(String(summary.avgPresence), 205, cardY + 14);

      autoTable(doc, {
        head: [['Name', 'New (NW)', 'Revision (M)', 'Present (A)', 'Absent (AB)', 'Remarks']],
        body: rows.map((r) => [
          r.name,
          r.newPages,
          r.rev,
          r.present,
          r.absent,
          r.remark || '-'
        ]),
        startY: cardY + cardH + 8,
        theme: 'grid',
        headStyles: {
          fillColor: [74, 144, 226],
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center'
        },
        styles: { fontSize: 9, cellPadding: 3, halign: 'center' },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            data.cell.styles.textColor = [22, 163, 74];
          }
          if (data.section === 'body' && data.column.index === 4) {
            data.cell.styles.textColor = [220, 38, 38];
          }
          if (
            hasArabicFont &&
            data.section === 'body' &&
            (data.column.index === 0 || data.column.index === 5)
          ) {
            const text = String(data.cell.raw || '');
            if (/[\u0600-\u06FF]/.test(text)) {
              data.cell.styles.font = 'NotoNaskhArabic-Regular';
            }
          }
        }
      });

      doc.save(`Quran Learning Report - ${monthName} ${year}.pdf`);
    } catch (err) {
      console.error(err);
      showToast('Could not generate PDF. Please try again.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AppShell
      title="Monthly Reports"
      activeMenuKey="report"
      menuTitle="Menu"
      roleOverride="teacher"
      showBackButton
      onBack={() => navigate('/teacher')}
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-5 sm:px-8">
        {/* Summary Stats */}
        <section className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="col-span-2 flex items-center justify-between rounded-[18px] bg-[#FFF3E0] px-5 py-4 text-[#D88212]">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>Total Students</span>
            </div>
            <h2 className="m-0 text-2xl font-bold">{loading ? '...' : summary.totalStudents}</h2>
          </div>

          <div className="rounded-[18px] bg-[#E8F0FE] px-4 py-4 text-[#1967D2]">
            <span className="text-xs font-semibold">Avg Grade</span>
            <p className="m-0 mt-1 text-xl font-bold">{loading ? '...' : summary.avgGrade}</p>
          </div>

          <div className="rounded-[18px] bg-[#E6F4EA] px-4 py-4 text-[#137333]">
            <span className="text-xs font-semibold">Avg Presence</span>
            <p className="m-0 mt-1 text-xl font-bold">{loading ? '...' : summary.avgPresence}</p>
          </div>
        </section>

        {/* Filters */}
        <section className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-month" className="text-xs font-semibold text-slate-600">
              Month
            </label>
            <select
              id="filter-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-sm outline-none focus:border-indigo-500"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-year" className="text-xs font-semibold text-slate-600">
              Year
            </label>
            <select
              id="filter-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-sm outline-none focus:border-indigo-500"
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Table */}
        <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[540px] border-collapse text-center text-xs">
            <thead>
              <tr>
                <th
                  colSpan={6}
                  className="bg-[#F29C38] px-4 py-3 text-sm font-bold text-white"
                >
                  Month of {monthName} {year}
                </th>
              </tr>
              <tr className="bg-[#4A90E2] text-white">
                <th className="sticky left-0 z-10 bg-[#4A90E2] px-3 py-2.5 text-left font-semibold">
                  Name
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  New
                  <br />
                  (NW)
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  Revision
                  <br />
                  (M)
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  Present
                  <br />
                  (A)
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  Absent
                  <br />
                  (AB)
                </th>
                <th className="px-3 py-2.5 font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-6 text-slate-500">
                    Loading report...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-slate-500">
                    No report data for this month.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={`${row.name}-${idx}`} className="hover:bg-slate-50">
                    <td className="sticky left-0 bg-white px-3 py-2.5 text-left font-semibold text-slate-800">
                      {row.name}
                    </td>
                    <td className="px-2.5 py-2.5">{row.newPages}</td>
                    <td className="px-2.5 py-2.5">{row.rev}</td>
                    <td
                      className={`px-2.5 py-2.5 ${
                        row.present > 0 ? 'font-bold text-[#137333]' : ''
                      }`}
                    >
                      {row.present}
                    </td>
                    <td
                      className={`px-2.5 py-2.5 ${
                        row.absent > 0 ? 'bg-[#ffebee] font-bold text-[#b71c1c]' : ''
                      }`}
                    >
                      {row.absent}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-[11px] ${
                        row.remark && row.remark !== '-'
                          ? 'bg-[#e8f5e9] font-medium text-[#1b5e20]'
                          : 'text-slate-400'
                      }`}
                    >
                      {row.remark || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>

      {/* Floating Download Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-[100] flex justify-center border-t border-black/10 bg-[#F4F5F7]/95 px-5 py-4 backdrop-blur-md">
        <button
          type="button"
          disabled={downloading || loading}
          onClick={() => void handleDownloadPdf()}
          className="flex h-[50px] w-full max-w-[1200px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border-0 bg-[#111827] text-sm font-bold text-white shadow-md hover:bg-slate-800 disabled:opacity-65"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>{downloading ? 'Downloading...' : 'Download PDF Report'}</span>
        </button>
      </div>
    </AppShell>
  );
}
