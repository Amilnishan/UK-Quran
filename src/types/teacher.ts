export interface TeacherStudentDirtyFlags {
  isPresent?: boolean;
  newPages?: boolean;
  rev?: boolean;
  revHeardBy?: boolean;
  remarks?: boolean;
}

export interface TeacherStudentRow {
  id: string;
  name: string;
  pin: string;
  isPresent: boolean;
  newPages: number;
  rev: number;
  remarks: string;
  revHeardBy: string;
  expanded: boolean;
  dirty: TeacherStudentDirtyFlags;
}

export const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' }
] as const;

export function getYearOptions(): number[] {
  const currentYear = new Date().getFullYear();
  const startYear = Math.min(2026, currentYear - 1);
  const endYear = Math.max(2030, currentYear + 2);
  const years: number[] = [];
  for (let y = startYear; y <= endYear; y++) {
    years.push(y);
  }
  return years;
}
