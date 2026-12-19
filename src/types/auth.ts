export type UserRole = 'guest' | 'student' | 'teacher' | 'admin';

export interface StudentRecord {
  name?: string;
  pin?: string;
  gameResults?: Record<string, number>;
  [key: string]: unknown;
}

export interface ResolvedStudent {
  teacherUid: string;
  studentId: string;
  studentData: StudentRecord;
}

export interface AuthErrorState {
  code?: string;
  message: string;
}
