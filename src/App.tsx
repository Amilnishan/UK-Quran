import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';
import { activeFirebaseProjectId, isTestEnvironment } from './lib/firebase';

function Phase1Placeholder({ title, subtitle }: { title: string; subtitle: string }) {
  const { role, isGuest, logout } = useAuth();

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm border border-slate-200 text-center space-y-4">
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {isTestEnvironment ? 'TEST DB' : 'PROD DB'}: {activeFirebaseProjectId}
        </span>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600">{subtitle}</p>
        <p className="text-xs text-slate-500">
          Active role: <strong>{role ?? 'none'}</strong>
          {isGuest ? ' (Guest session)' : ''}
        </p>
        {role && (
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Sign Out
          </button>
        )}
      </section>
    </main>
  );
}

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Phase1Placeholder
            title="UK Quran LMS — Phase 1 Ready"
            subtitle="Vite + React + TypeScript + Tailwind + Firebase AuthContext & ProtectedRoute configured."
          />
        }
      />

      <Route element={<ProtectedRoute allowedRoles={['guest', 'student']} />}>
        <Route
          path="/guest"
          element={<Phase1Placeholder title="Guest Dashboard" subtitle="Pending Phase 2 migration." />}
        />
        <Route
          path="/qiraat"
          element={<Phase1Placeholder title="Qira'at" subtitle="Pending Phase 2 migration." />}
        />
        <Route
          path="/thajweed"
          element={<Phase1Placeholder title="Thajweed" subtitle="Pending Phase 2 migration." />}
        />
        <Route
          path="/learn-arabic/*"
          element={<Phase1Placeholder title="Learn Arabic" subtitle="Pending Phase 6 migration." />}
        />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route
          path="/student"
          element={<Phase1Placeholder title="Student Dashboard" subtitle="Pending Phase 3 migration." />}
        />
        <Route
          path="/certificates"
          element={<Phase1Placeholder title="Certificates" subtitle="Pending Phase 3 migration." />}
        />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
        <Route
          path="/teacher"
          element={<Phase1Placeholder title="Teacher Dashboard" subtitle="Pending Phase 4 migration." />}
        />
        <Route
          path="/reports"
          element={<Phase1Placeholder title="Monthly Reports" subtitle="Pending Phase 4 migration." />}
        />
        <Route
          path="/certificate-generator"
          element={<Phase1Placeholder title="Certificate Generator" subtitle="Pending Phase 4 migration." />}
        />
        <Route
          path="/upload"
          element={<Phase1Placeholder title="Upload Certificates" subtitle="Pending Phase 4 migration." />}
        />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route
          path="/admin"
          element={<Phase1Placeholder title="Admin Dashboard" subtitle="Pending Phase 5 migration." />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
