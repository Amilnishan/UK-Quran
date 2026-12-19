import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  buildStudentAuthEmail,
  extractStudentId,
  hasGuestSession,
  isAdminEmail,
  isStudentEmail,
  resolveStudentTeacher,
  resolveTeacherLogin,
  setGuestSession,
  verifyTeacherExists
} from '../lib/auth';
import { toAuthPassword } from '../lib/utils';
import type { StudentRecord, UserRole } from '../types/auth';

export interface LoginResult {
  role: Exclude<UserRole, 'guest'>;
  redirectTo: string;
}

export interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  teacherUid: string | null;
  studentId: string | null;
  studentData: StudentRecord | null;
  isGuest: boolean;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  login: (identifier: string, passwordOrPin: string) => Promise<LoginResult>;
  enterGuestMode: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomeRouteForRole(role: UserRole | null): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'teacher':
      return '/teacher';
    case 'student':
      return '/student';
    case 'guest':
      return '/guest';
    default:
      return '/';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [teacherUid, setTeacherUid] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [studentData, setStudentData] = useState<StudentRecord | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const resetAuthState = useCallback(() => {
    setUser(null);
    setRole(null);
    setTeacherUid(null);
    setStudentId(null);
    setStudentData(null);
    setIsGuest(false);
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        if (hasGuestSession()) {
          setUser(null);
          setRole('guest');
          setTeacherUid(null);
          setStudentId(null);
          setStudentData(null);
          setIsGuest(true);
        } else {
          resetAuthState();
        }
        setLoading(false);
        return;
      }

      setLoading(true);
      setGuestSession(false);

      try {
        if (isAdminEmail(firebaseUser.email)) {
          if (!active) return;
          setUser(firebaseUser);
          setRole('admin');
          setTeacherUid(firebaseUser.uid);
          setStudentId(null);
          setStudentData(null);
          setIsGuest(false);
          setAuthError(null);
        } else if (isStudentEmail(firebaseUser.email)) {
          const parsedStudentId = extractStudentId(firebaseUser.email);
          const resolved = await resolveStudentTeacher(parsedStudentId);
          if (!active) return;

          if (resolved) {
            setUser(firebaseUser);
            setRole('student');
            setTeacherUid(resolved.teacherUid);
            setStudentId(resolved.studentId);
            setStudentData(resolved.studentData);
            setIsGuest(false);
            setAuthError(null);
          } else {
            await signOut(auth);
            resetAuthState();
            setAuthError('account_removed');
          }
        } else {
          const exists = await verifyTeacherExists(firebaseUser.uid);
          if (!active) return;

          if (exists) {
            setUser(firebaseUser);
            setRole('teacher');
            setTeacherUid(firebaseUser.uid);
            setStudentId(null);
            setStudentData(null);
            setIsGuest(false);
            setAuthError(null);
          } else {
            await signOut(auth);
            resetAuthState();
            setAuthError('account_removed');
          }
        }
      } catch (err) {
        console.error('[AuthContext] Role verification failed:', err);
        if (!active) return;
        await signOut(auth).catch(() => {});
        resetAuthState();
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [resetAuthState]);

  const login = useCallback(
    async (identifier: string, passwordOrPin: string): Promise<LoginResult> => {
      const userInput = identifier.trim();
      const userPass = passwordOrPin.trim();
      setAuthError(null);
      setGuestSession(false);

      const isEmailLogin = userInput.includes('@');

      if (isEmailLogin) {
        if (isAdminEmail(userInput)) {
          await signInWithEmailAndPassword(auth, userInput, userPass);
          return { role: 'admin', redirectTo: '/admin' };
        }

        const { exists, targetAuthEmail } = await resolveTeacherLogin(userInput);
        if (!exists) {
          throw new Error('This teacher account no longer exists. Contact Administrator.');
        }

        let cred;
        try {
          cred = await signInWithEmailAndPassword(auth, targetAuthEmail, userPass);
        } catch (err) {
          if (targetAuthEmail.toLowerCase() === userInput.toLowerCase()) throw err;
          cred = await signInWithEmailAndPassword(auth, userInput, userPass);
        }

        const teacherExists = await verifyTeacherExists(cred.user.uid);
        if (!teacherExists) {
          await signOut(auth);
          throw new Error('This teacher account no longer exists. Contact Administrator.');
        }

        return { role: 'teacher', redirectTo: '/teacher' };
      }

      const normalizedId = userInput.toLowerCase();
      const studentEmail = buildStudentAuthEmail(normalizedId);
      const authPassword = toAuthPassword(userPass);

      await signInWithEmailAndPassword(auth, studentEmail, authPassword);
      const resolved = await resolveStudentTeacher(normalizedId);

      if (!resolved) {
        await signOut(auth);
        throw new Error('This account no longer exists. Please contact your teacher.');
      }

      return { role: 'student', redirectTo: '/student' };
    },
    []
  );

  const enterGuestMode = useCallback(() => {
    setGuestSession(true);
    setUser(null);
    setRole('guest');
    setTeacherUid(null);
    setStudentId(null);
    setStudentData(null);
    setIsGuest(true);
    setAuthError(null);
  }, []);

  const logout = useCallback(async () => {
    setGuestSession(false);
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('[AuthContext] Sign out error:', err);
    }
    resetAuthState();
  }, [resetAuthState]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      teacherUid,
      studentId,
      studentData,
      isGuest,
      loading,
      authError,
      clearAuthError,
      login,
      enterGuestMode,
      logout
    }),
    [
      user,
      role,
      teacherUid,
      studentId,
      studentData,
      isGuest,
      loading,
      authError,
      clearAuthError,
      login,
      enterGuestMode,
      logout
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
