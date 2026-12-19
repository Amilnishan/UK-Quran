import { useEffect, useState } from 'react';
import { get, ref } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { database } from '../lib/firebase';

interface CertificateItem {
  id: string;
  title: string;
  dataUrl: string;
  uploadedAt?: string;
}

export function CertificatesPage() {
  const navigate = useNavigate();
  const { teacherUid, studentId } = useAuth();

  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!teacherUid || !studentId) return;
    let active = true;

    get(ref(database, `teachers/${teacherUid}/certificates/${studentId}`))
      .then((snap) => {
        if (!active) return;
        if (!snap.exists()) {
          setCertificates([]);
          return;
        }

        const list: CertificateItem[] = [];
        snap.forEach((child) => {
          const item = (child.val() as Partial<CertificateItem>) || {};
          list.push({
            id: child.key || String(list.length),
            title: item.title || 'Certificate',
            dataUrl: item.dataUrl || '',
            uploadedAt: item.uploadedAt
          });
        });

        setCertificates(list);
      })
      .catch((err) => {
        console.error('Failed to load certificates:', err);
        if (active) setError('Could not load certificates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [teacherUid, studentId]);

  return (
    <AppShell
      title="My Certificates"
      activeMenuKey="certificates"
      roleOverride="student"
      showBackButton
      onBack={() => navigate('/student')}
    >
      <div className="mx-auto w-full max-w-[960px] p-5">
        {loading ? (
          <p className="text-[13px] text-[#888]">Loading your certificates...</p>
        ) : error ? (
          <p className="text-[13px] text-red-700">{error}</p>
        ) : certificates.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center text-[13px] text-[#888] shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            No certificates uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {certificates.map((item) => {
              const dateStr = item.uploadedAt
                ? new Date(item.uploadedAt).toLocaleDateString()
                : '';
              return (
                <article
                  key={item.id}
                  className="rounded-xl bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
                >
                  <h4 className="m-0 mb-2.5 text-base font-semibold text-[#5C4B37]">
                    {item.title}
                  </h4>
                  {item.dataUrl && (
                    <img
                      src={item.dataUrl}
                      alt={item.title}
                      className="block max-w-full rounded-lg"
                    />
                  )}
                  {dateStr && <p className="m-0 mt-2 text-[11px] text-[#888]">{dateStr}</p>}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
