import { useCallback, useEffect, useRef, useState } from 'react';
import { get, push, ref, remove, set } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { database } from '../lib/firebase';

const MAX_IMAGE_BYTES = 1 * 1024 * 1024; // 1MB raw limit before compression

interface StudentOption {
  id: string;
  name: string;
}

interface UploadedCertificate {
  key: string;
  title: string;
  dataUrl: string;
  uploadedAt?: string;
}

function compressImageToDataUrl(file: File, maxWidth = 800, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = (e) => {
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const webpUrl = canvas.toDataURL('image/webp', quality);
        if (webpUrl.startsWith('data:image/webp')) {
          resolve(webpUrl);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        }
      };
      img.onerror = reject;
      img.src = String(e.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function UploadPage() {
  const navigate = useNavigate();
  const { teacherUid, user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTeacherUid = teacherUid ?? user?.uid ?? '';

  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [uploads, setUploads] = useState<UploadedCertificate[]>([]);
  const [loadingUploads, setLoadingUploads] = useState(false);

  useEffect(() => {
    if (!activeTeacherUid) return;
    let active = true;

    get(ref(database, `teachers/${activeTeacherUid}/students`))
      .then((snap) => {
        if (!active) return;
        const list: StudentOption[] = [];
        if (snap.exists()) {
          snap.forEach((child) => {
            if (!child.key) return;
            const val = child.val() as { name?: string } | null;
            list.push({ id: child.key, name: val?.name || child.key });
          });
        }
        setStudents(list);
      })
      .catch((err) => {
        console.error(err);
        showToast('Could not load students.', 'error');
      })
      .finally(() => {
        if (active) setLoadingStudents(false);
      });

    return () => {
      active = false;
    };
  }, [activeTeacherUid, showToast]);

  const loadUploadsForStudent = useCallback(
    async (studentId: string) => {
      if (!activeTeacherUid || !studentId) {
        setUploads([]);
        return;
      }
      setLoadingUploads(true);
      try {
        const snap = await get(
          ref(database, `teachers/${activeTeacherUid}/certificates/${studentId}`)
        );
        const list: UploadedCertificate[] = [];
        if (snap.exists()) {
          snap.forEach((child) => {
            if (!child.key) return;
            const item = (child.val() as Partial<UploadedCertificate>) || {};
            list.push({
              key: child.key,
              title: item.title || 'Untitled',
              dataUrl: item.dataUrl || '',
              uploadedAt: item.uploadedAt
            });
          });
        }
        setUploads(list);
      } catch (err) {
        console.error(err);
        showToast('Could not load uploads.', 'error');
      } finally {
        setLoadingUploads(false);
      }
    },
    [activeTeacherUid, showToast]
  );

  useEffect(() => {
    if (selectedStudentId) {
      void loadUploadsForStudent(selectedStudentId);
    } else {
      setUploads([]);
    }
  }, [selectedStudentId, loadUploadsForStudent]);

  const handleUpload = async () => {
    if (!selectedStudentId) {
      showToast('Please select a student first.', 'error');
      return;
    }
    if (!selectedFile) {
      showToast('Choose a certificate image to upload.', 'error');
      return;
    }
    if (selectedFile.size > MAX_IMAGE_BYTES) {
      showToast('Image is too large (max 1MB).', 'error');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(selectedFile);
      const baseRef = ref(
        database,
        `teachers/${activeTeacherUid}/certificates/${selectedStudentId}`
      );
      await set(push(baseRef), {
        type: 'certificate',
        title: title.trim() || 'Untitled',
        fileName: selectedFile.name,
        dataUrl,
        uploadedAt: new Date().toISOString()
      });

      showToast('Uploaded successfully!', 'success');
      setTitle('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadUploadsForStudent(selectedStudentId);
    } catch (err) {
      console.error(err);
      showToast('Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteUpload = async (uploadKey: string) => {
    if (!selectedStudentId) return;
    try {
      await remove(
        ref(database, `teachers/${activeTeacherUid}/certificates/${selectedStudentId}/${uploadKey}`)
      );
      showToast('Removed.', 'success');
      await loadUploadsForStudent(selectedStudentId);
    } catch (err) {
      console.error(err);
      showToast('Could not remove upload.', 'error');
    }
  };

  return (
    <AppShell
      title="Upload Certificate"
      activeMenuKey="upload"
      menuTitle="MENU"
      roleOverride="teacher"
      showBackButton
      onBack={() => navigate('/teacher')}
    >
      <div className="mx-auto w-full max-w-[760px] p-5">
        <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-1.5">
            <label htmlFor="student-select" className="text-xs font-semibold text-slate-700">
              Select Student
            </label>
            <select
              id="student-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">
                {loadingStudents ? 'Loading students...' : 'Select a student...'}
              </option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-4 flex flex-col gap-1.5">
            <label htmlFor="upload-title" className="text-xs font-semibold text-slate-700">
              Title / Label
            </label>
            <input
              id="upload-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Juz 30 Certificate"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mb-5 flex flex-col gap-1.5">
            <label htmlFor="cert-file" className="text-xs font-semibold text-slate-700">
              Certificate Image (max 1MB)
            </label>
            <input
              ref={fileInputRef}
              id="cert-file"
              type="file"
              accept="image/*"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
            />
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={() => void handleUpload()}
            className="h-12 w-full cursor-pointer rounded-2xl border-0 bg-[#111827] text-sm font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-65"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </section>

        <section>
          <h3 className="m-0 mb-3 text-[15px] font-bold text-[#5C4B37]">
            Existing Uploads for this Student
          </h3>

          {!selectedStudentId ? (
            <p className="text-[13px] text-[#888]">Select a student to view uploads.</p>
          ) : loadingUploads ? (
            <p className="text-[13px] text-[#888]">Loading...</p>
          ) : uploads.length === 0 ? (
            <p className="text-[13px] text-[#888]">No certificates yet for this student.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {uploads.map((item) => {
                const dateStr = item.uploadedAt
                  ? new Date(item.uploadedAt).toLocaleDateString()
                  : '';
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800">
                        📄 {item.title}{' '}
                        {dateStr && <small className="text-[#888]">({dateStr})</small>}
                      </span>
                      <button
                        type="button"
                        title="Remove"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => void handleDeleteUpload(item.key)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#b71c1c]/25 bg-[#fff5f5] text-xs font-bold text-[#b71c1c] hover:bg-[#ffe3e3]"
                      >
                        ✕
                      </button>
                    </div>
                    {item.dataUrl && (
                      <img
                        src={item.dataUrl}
                        alt={item.title}
                        className="block max-w-full rounded-lg"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
