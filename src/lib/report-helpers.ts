/**
 * Pure aggregation & grading helpers for Monthly Reports.
 * Exact port of legacy Components/Report/report-helpers.js.
 */

export interface StudentMapEntry {
  name?: string;
  pin?: string;
}

export interface DailyLogEntry {
  name?: string;
  isPresent?: boolean;
  newPages?: number;
  rev?: number;
  revHeardBy?: string;
  remarks?: string;
}

export type LogsByDate = Record<string, Record<string, DailyLogEntry | undefined> | undefined>;

export interface AggregatedStudentTotal {
  name: string;
  newPages: number;
  rev: number;
  present: number;
  absent: number;
  loggedDays: number;
  remarksList: string[];
}

export function calculateAvgGrade(remarksArray: string[]): string {
  if (!remarksArray || remarksArray.length === 0) return '-';

  let totalScore = 0;
  let validRemarks = 0;

  remarksArray.forEach((remark) => {
    const r = String(remark || '').toLowerCase();
    if (
      r.includes('excellent') ||
      r.includes('smart') ||
      r.includes('perfect') ||
      r.includes('great') ||
      r.includes('masha')
    ) {
      totalScore += 5;
      validRemarks++;
    } else if (r.includes('good') || r.includes('well') || r.includes('nice')) {
      totalScore += 4;
      validRemarks++;
    } else if (r.includes('average') || r.includes('ok') || r.includes('fine')) {
      totalScore += 3;
      validRemarks++;
    } else if (r.includes('poor') || r.includes('bad') || r.includes('improve')) {
      totalScore += 2;
      validRemarks++;
    }
  });

  if (validRemarks === 0) return 'No Data';

  const avg = totalScore / validRemarks;
  if (avg >= 4.5) return 'Excellent';
  if (avg >= 3.5) return 'Good';
  if (avg >= 2.5) return 'Average';
  return 'Needs Work';
}

export function getMostFrequent(arr: string[]): string {
  if (!arr || arr.length === 0) return '-';
  const counts: Record<string, number> = {};
  let maxCount = 0;
  let mostFrequent = '-';
  for (const val of arr) {
    counts[val] = (counts[val] || 0) + 1;
    if (counts[val] > maxCount) {
      maxCount = counts[val];
      mostFrequent = val;
    }
  }
  return mostFrequent;
}

export function aggregateMonthlyLogs(
  studentsObj: Record<string, StudentMapEntry | undefined>,
  logsData: LogsByDate,
  prefix: string
): { totals: Record<string, AggregatedStudentTotal>; allRemarksList: string[] } {
  const totals: Record<string, AggregatedStudentTotal> = {};

  for (const studentId in studentsObj) {
    totals[studentId] = {
      name: studentsObj[studentId]?.name || 'Student',
      newPages: 0,
      rev: 0,
      present: 0,
      absent: 0,
      loggedDays: 0,
      remarksList: []
    };
  }

  const allRemarksList: string[] = [];

  for (const dateKey in logsData) {
    if (!dateKey.startsWith(prefix)) continue;
    const dailyLog = logsData[dateKey] || {};
    for (const studentId in dailyLog) {
      const entry = dailyLog[studentId];
      if (!entry) continue;
      if (!totals[studentId]) {
        totals[studentId] = {
          name: entry.name || 'Former Student',
          newPages: 0,
          rev: 0,
          present: 0,
          absent: 0,
          loggedDays: 0,
          remarksList: []
        };
      }
      totals[studentId].loggedDays += 1;
      totals[studentId].newPages += Number(entry.newPages || 0);
      totals[studentId].rev += Number(entry.rev || 0);
      if (entry.isPresent) {
        totals[studentId].present += 1;
      } else {
        totals[studentId].absent += 1;
      }
      if (entry.remarks && String(entry.remarks).trim() !== '') {
        const trimmed = String(entry.remarks).trim();
        totals[studentId].remarksList.push(trimmed);
        allRemarksList.push(trimmed);
      }
    }
  }

  return { totals, allRemarksList };
}
