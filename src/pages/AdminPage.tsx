import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, signOut as secondarySignOut } from 'firebase/auth';
import { get, ref, remove, set, update } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ADMIN_EMAIL, buildStudentAuthEmail } from '../lib/auth';
import { auth, database, secondaryAuth } from '../lib/firebase';
import { toAuthPassword } from '../lib/utils';

interface TeacherInfo {
  name?: string;
  email?: string;
  authEmail?: string;
  pin?: string;
}

interface StudentEntry {
  name?: string;
  pin?: string;
}

interface TeacherRecord {
  info?: TeacherInfo;
  students?: Record<string, StudentEntry | undefined>;
}

interface TeacherModalState {
  mode: 'add' | 'edit';
  teacherUid: string;
  name: string;
  email: string;
}

interface StudentModalState {
  mode: 'add' | 'edit';
  teacherUid: string;
  teacherName: string;
  studentId: string;
  name: string;
}

interface DeleteModalState {
  title: string;
  text: string;
  onConfirm: () => Promise<void>;
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function AdminPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { showToast } = useToast();

  const [teachers, setTeachers] = useState<Record<string, TeacherRecord>>({});
  const [loading, setLoading] = useState(true);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});

  // Teacher Modal
  const [teacherModal, setTeacherModal] = useState<TeacherModalState | null>(null);
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [savingTeacher, setSavingTeacher] = useState(false);

  // Student Modal
  const [studentModal, setStudentModal] = useState<StudentModalState | null>(null);
  const [sName, setSName] = useState('');
  const [sId, setSId] = useState('');
  const [sPin, setSPin] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Delete Confirm Modal
  const [deleteModal, setDeleteModal] = useState<DeleteModalState | null>(null);
  const [deleting, setDeleting] = useState(false);

  const anyModalOpen = Boolean(teacherModal || studentModal || deleteModal);

  useEffect(() => {
    if (!anyModalOpen) return;
    document.body.classList.add('modal-open');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteModal) setDeleteModal(null);
        else if (studentModal) setStudentModal(null);
        else if (teacherModal) setTeacherModal(null);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', handleKey);
    };
  }, [anyModalOpen, deleteModal, studentModal, teacherModal]);

  const loadAllTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await get(ref(database, 'teachers'));
      if (!snap.exists()) {
        setTeachers({});
        return;
      }
      setTeachers((snap.val() as Record<string, TeacherRecord>) || {});
    } catch (err) {
      console.error(err);
      showToast('Error loading teachers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAllTeachers();
  }, [loadAllTeachers]);

  const toggleAccordion = (teacherUid: string) => {
    setOpenAccordions((prev) => ({ ...prev, [teacherUid]: !prev[teacherUid] }));
  };

  /* ---- Teacher CRUD ---- */
  const openAddTeacher = () => {
    setTName('');
    setTEmail('');
    setTPassword('');
    setTeacherModal({ mode: 'add', teacherUid: '', name: '', email: '' });
  };

  const openEditTeacher = (teacherUid: string, name: string, email: string) => {
    setTName(name);
    setTEmail(email);
    setTPassword('');
    setTeacherModal({ mode: 'edit', teacherUid, name, email });
  };

  const handleSaveTeacher = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!teacherModal) return;

    const name = tName.trim();
    const email = tEmail.trim().toLowerCase();
    const password = tPassword.trim();

    if (name.length < 3) {
      showToast('Name must be at least 3 characters.', 'error');
      return;
    }
    if (teacherModal.mode === 'add' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Enter a valid email address.', 'error');
      return;
    }
    if (teacherModal.mode === 'add' && password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    setSavingTeacher(true);
    try {
      if (teacherModal.mode === 'add') {
        const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const newTeacherUid = userCred.user.uid;
        await secondarySignOut(secondaryAuth);

        await set(ref(database, `teachers/${newTeacherUid}/info`), {
          name,
          email,
          authEmail: email,
          pin: password
        });
        showToast('Teacher created successfully!', 'success');
      } else {
        await update(ref(database, `teachers/${teacherModal.teacherUid}/info`), { name });
        showToast('Teacher updated successfully!', 'success');
      }

      setTeacherModal(null);
      await loadAllTeachers();
    } catch (err) {
      console.error(err);
      const code = (err as { code?: string })?.code;
      showToast(
        code === 'auth/email-already-in-use'
          ? 'Email is already registered.'
          : 'Could not save teacher.',
        'error'
      );
    } finally {
      setSavingTeacher(false);
    }
  };

  /* ---- Student CRUD ---- */
  const openAddStudent = (teacherUid: string, teacherName: string) => {
    setSName('');
    setSId('');
    setSPin('');
    setStudentModal({
      mode: 'add',
      teacherUid,
      teacherName,
      studentId: '',
      name: ''
    });
  };

  const openEditStudent = (
    teacherUid: string,
    teacherName: string,
    studentId: string,
    studentName: string
  ) => {
    setSName(studentName);
    setSId(studentId);
    setSPin('');
    setStudentModal({
      mode: 'edit',
      teacherUid,
      teacherName,
      studentId,
      name: studentName
    });
  };

  const handleSaveStudent = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!studentModal) return;

    const studentId = (studentModal.mode === 'edit' ? studentModal.studentId : sId)
      .trim()
      .toLowerCase();
    const name = sName.trim();
    const pin = sPin.trim();

    if (name.length < 3) {
      showToast('Name must be at least 3 characters.', 'error');
      return;
    }
    if (studentModal.mode === 'add' && !/^[a-z0-9._-]+$/i.test(studentId)) {
      showToast(
        'Student ID can only contain letters, numbers, dots, underscores, or hyphens.',
        'error'
      );
      return;
    }
    if (studentModal.mode === 'add' && !/^\d{4,}$/.test(pin)) {
      showToast('PIN must be at least 4 digits.', 'error');
      return;
    }

    setSavingStudent(true);
    try {
      if (studentModal.mode === 'add') {
        const studentEmail = buildStudentAuthEmail(studentId);
        const authPass = toAuthPassword(pin);

        await createUserWithEmailAndPassword(secondaryAuth, studentEmail, authPass);
        await secondarySignOut(secondaryAuth);

        await Promise.all([
          set(ref(database, `teachers/${studentModal.teacherUid}/students/${studentId}`), {
            name,
            pin
          }),
          set(ref(database, `studentMap/${studentId}`), studentModal.teacherUid)
        ]);
        showToast('Student created successfully!', 'success');
      } else {
        await update(
          ref(database, `teachers/${studentModal.teacherUid}/students/${studentId}`),
          { name }
        );
        showToast('Student updated successfully!', 'success');
      }

      setStudentModal(null);
      await loadAllTeachers();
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
      setSavingStudent(false);
    }
  };

  /* ---- Delete Confirmation ---- */
  const confirmDeleteTeacher = (teacherUid: string, teacherName: string) => {
    const studentIds = Object.keys(teachers[teacherUid]?.students || {});
    setDeleteModal({
      title: 'Delete Teacher?',
      text: `Are you sure you want to delete ${teacherName}? All students under this teacher will be removed.`,
      onConfirm: async () => {
        await Promise.all([
          remove(ref(database, `teachers/${teacherUid}`)),
          ...studentIds.map((id) => remove(ref(database, `studentMap/${id}`)))
        ]);
        showToast(`Teacher ${teacherName} removed.`, 'success');
      }
    });
  };

  const confirmDeleteStudent = (teacherUid: string, studentId: string, studentName: string) => {
    setDeleteModal({
      title: 'Remove Student?',
      text: `Are you sure you want to remove ${studentName}?`,
      onConfirm: async () => {
        await Promise.all([
          remove(ref(database, `teachers/${teacherUid}/students/${studentId}`)),
          remove(ref(database, `studentMap/${studentId}`))
        ]);
        showToast(`Student ${studentName} removed.`, 'success');
      }
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await deleteModal.onConfirm();
      setDeleteModal(null);
      await loadAllTeachers();
    } catch (err) {
      console.error(err);
      showToast('Delete operation failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const teacherUids = Object.keys(teachers);

  return (
    <div className="min-h-dvh w-full bg-[#F4F5F7] pb-16">
      {/* Dark Admin Top Bar */}
      <header className="flex flex-col gap-2.5 bg-[#0f172a] px-6 py-4 text-white">
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex shrink-0 items-center gap-2.5">
            <img
              src="/images/Logo/logo-black-icon.webp"
              alt="UK Quran logo"
              width={48}
              height={48}
              className="h-12 w-12 rounded-full border-2 border-white/80 object-cover"
            />
            <h1 className="m-0 text-lg font-bold leading-none text-white">UK Quran</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/teacher')}
              className="cursor-pointer whitespace-nowrap rounded-[10px] border border-white/20 bg-white/12 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/22"
            >
              🏫 Teacher View
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="cursor-pointer whitespace-nowrap rounded-[10px] border border-red-600/40 bg-red-600/20 px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-600/35"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Overview & Add Teacher Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-8">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#5C4B37] sm:text-2xl">
            Teacher &amp; Student Management
          </h2>
          <p className="m-0 mt-1 text-sm text-[#888888]">
            Manage teachers and their respective student rosters.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddTeacher}
          className="h-12 cursor-pointer rounded-[14px] border border-white/20 bg-slate-800 px-5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-700"
        >
          + Add New Teacher
        </button>
      </div>

      {/* Teachers Accordion Container */}
      <main className="p-4 sm:px-8 sm:py-5">
        {loading ? (
          <p className="text-sm text-[#888]">Loading teachers and student data...</p>
        ) : teacherUids.length === 0 ? (
          <p className="text-sm text-[#888]">No teachers registered yet.</p>
        ) : (
          teacherUids.map((teacherUid) => {
            const teacherData = teachers[teacherUid] || {};
            const info = teacherData.info || {};
            const studentsObj = teacherData.students || {};
            const studentKeys = Object.keys(studentsObj);
            const isMainAdmin = teacherUid === auth.currentUser?.uid;
            const teacherName = info.name || (isMainAdmin ? 'Main Admin Teacher' : 'Teacher');
            const teacherEmail = info.email || (isMainAdmin ? ADMIN_EMAIL : `UID: ${teacherUid}`);
            const teacherPin = info.pin || '';
            const isOpen = Boolean(openAccordions[teacherUid]);

            return (
              <article
                key={teacherUid}
                className="mb-[18px] w-full rounded-[18px] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-5"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleAccordion(teacherUid)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleAccordion(teacherUid);
                    }
                  }}
                  className="flex cursor-pointer select-none items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 text-[17px] font-bold text-slate-800">{teacherName}</h3>
                    <p className="m-0 mt-0.5 break-all text-xs text-slate-500">
                      ID : {teacherEmail}
                    </p>
                    {teacherPin && (
                      <p className="m-0 mt-0.5 break-all text-xs text-slate-500">
                        PIN : {teacherPin}
                      </p>
                    )}
                    <span className="mt-1 inline-block rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                      {studentKeys.length} Students
                    </span>
                  </div>

                  <span
                    className={`inline-block text-lg text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    ▾
                  </span>
                </div>

                {/* Teacher Action Bar */}
                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openAddStudent(teacherUid, teacherName)}
                    className="cursor-pointer rounded-lg border-0 bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-200"
                  >
                    + Add Student
                  </button>
                  <button
                    type="button"
                    title="Edit Teacher"
                    aria-label={`Edit ${teacherName}`}
                    onClick={() => openEditTeacher(teacherUid, teacherName, info.email || '')}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                  >
                    <EditIcon />
                  </button>
                  {!isMainAdmin && (
                    <button
                      type="button"
                      title="Delete Teacher"
                      aria-label={`Delete ${teacherName}`}
                      onClick={() => confirmDeleteTeacher(teacherUid, teacherName)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#b71c1c]/25 bg-[#fff5f5] text-[#b71c1c] hover:bg-[#ffe3e3]"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>

                {/* Collapsible Student Section */}
                {isOpen && (
                  <div className="mt-4 border-t border-slate-200 pt-3.5">
                    <h4 className="m-0 mb-2 text-[13px] font-semibold text-slate-600">
                      Students ({studentKeys.length}):
                    </h4>

                    {studentKeys.length === 0 ? (
                      <p className="my-2 text-xs text-[#888]">No students assigned yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
                        {studentKeys.map((studentId) => {
                          const st = studentsObj[studentId] || {};
                          const stName = st.name || 'Student';
                          const stPin = st.pin || '';
                          return (
                            <div
                              key={studentId}
                              className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3"
                            >
                              <div className="min-w-0 flex-1">
                                <h5
                                  title={stName}
                                  className="m-0 truncate text-sm font-bold text-slate-900"
                                >
                                  {stName}
                                </h5>
                                <p className="m-0 mt-0.5 text-[11px] text-slate-500">
                                  ID: {studentId}
                                  {stPin ? ` | PIN: ${stPin}` : ''}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  title="Edit Student"
                                  aria-label={`Edit ${stName}`}
                                  onClick={() =>
                                    openEditStudent(teacherUid, teacherName, studentId, stName)
                                  }
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                                >
                                  <EditIcon />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Student"
                                  aria-label={`Delete ${stName}`}
                                  onClick={() =>
                                    confirmDeleteStudent(teacherUid, studentId, stName)
                                  }
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#b71c1c]/25 bg-[#fff5f5] text-[#b71c1c] hover:bg-[#ffe3e3]"
                                >
                                  <TrashIcon />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>

      {/* Add/Edit Teacher Modal */}
      {teacherModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTeacherModal(null);
          }}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[440px] rounded-[22px] bg-white p-6 shadow-2xl">
            <h3 className="m-0 mb-3 text-lg font-bold text-slate-900">
              {teacherModal.mode === 'add' ? 'Add New Teacher' : 'Edit Teacher Info'}
            </h3>
            <form onSubmit={(e) => void handleSaveTeacher(e)} className="flex flex-col">
              <label htmlFor="teacher-name" className="mt-2 text-[13px] font-bold text-slate-700">
                Teacher Name
              </label>
              <input
                id="teacher-name"
                type="text"
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="e.g. Usthad Rashid"
                required
                className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500"
              />
              <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">
                Name must be at least 3 characters.
              </small>

              <label htmlFor="teacher-email" className="mt-2 text-[13px] font-bold text-slate-700">
                Teacher Email
              </label>
              <input
                id="teacher-email"
                type="email"
                value={tEmail}
                onChange={(e) => setTEmail(e.target.value)}
                disabled={teacherModal.mode === 'edit'}
                placeholder="rashid@uk-quran.com"
                required
                className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
              <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">
                {teacherModal.mode === 'edit'
                  ? 'Login email is fixed and cannot be changed after creation.'
                  : 'Enter a valid email address.'}
              </small>

              {teacherModal.mode === 'add' && (
                <>
                  <label
                    htmlFor="teacher-password"
                    className="mt-2 text-[13px] font-bold text-slate-700"
                  >
                    Password / PIN
                  </label>
                  <input
                    id="teacher-password"
                    type="password"
                    value={tPassword}
                    onChange={(e) => setTPassword(e.target.value)}
                    placeholder="••••••••"
                    minLength={6}
                    required
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">
                    For new teachers, use at least 6 characters.
                  </small>
                </>
              )}

              <div className="mt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setTeacherModal(null)}
                  className="cursor-pointer rounded-xl border border-[#146c43] bg-white px-5 py-2.5 text-sm font-bold text-[#146c43] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeacher}
                  className="cursor-pointer rounded-xl border-0 bg-[#111827] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-65"
                >
                  {savingTeacher ? 'Saving...' : 'Save Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Student Modal */}
      {studentModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStudentModal(null);
          }}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[440px] rounded-[22px] bg-white p-6 shadow-2xl">
            <h3 className="m-0 mb-3 text-lg font-bold text-slate-900">
              {studentModal.mode === 'add'
                ? `Add Student to ${studentModal.teacherName}`
                : `Edit ${studentModal.name}`}
            </h3>
            <form onSubmit={(e) => void handleSaveStudent(e)} className="flex flex-col">
              <label
                htmlFor="admin-student-name"
                className="mt-2 text-[13px] font-bold text-slate-700"
              >
                Student Name
              </label>
              <input
                id="admin-student-name"
                type="text"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="e.g. Bilal"
                required
                className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500"
              />
              <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">
                Name must be at least 3 characters.
              </small>

              <label
                htmlFor="admin-student-id"
                className="mt-2 text-[13px] font-bold text-slate-700"
              >
                Student ID
              </label>
              <input
                id="admin-student-id"
                type="text"
                value={sId}
                onChange={(e) => setSId(e.target.value)}
                disabled={studentModal.mode === 'edit'}
                placeholder="e.g. bilal-101"
                required
                className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
              <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">ID must be unique.</small>

              {studentModal.mode === 'add' && (
                <>
                  <label
                    htmlFor="admin-student-pin"
                    className="mt-2 text-[13px] font-bold text-slate-700"
                  >
                    Login PIN
                  </label>
                  <input
                    id="admin-student-pin"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={sPin}
                    onChange={(e) => setSPin(e.target.value)}
                    placeholder="e.g. 1234"
                    minLength={4}
                    required
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-slate-300 px-3.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <small className="mb-2.5 mt-1 text-xs text-[#8E785C]">
                    PIN must be at least 4 digits.
                  </small>
                </>
              )}

              <div className="mt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setStudentModal(null)}
                  className="cursor-pointer rounded-xl border border-[#146c43] bg-white px-5 py-2.5 text-sm font-bold text-[#146c43] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="cursor-pointer rounded-xl border-0 bg-[#111827] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-65"
                >
                  {savingStudent ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteModal(null);
          }}
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[420px] rounded-[22px] bg-white p-6 shadow-2xl">
            <h3 className="m-0 text-lg font-bold text-slate-900">{deleteModal.title}</h3>
            <p className="mb-5 mt-2.5 text-sm text-slate-600">{deleteModal.text}</p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                className="cursor-pointer rounded-xl border border-[#146c43] bg-white px-5 py-2.5 text-sm font-bold text-[#146c43] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="cursor-pointer rounded-xl border-0 bg-[#b71c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-65"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
