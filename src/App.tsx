import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';
import { activeFirebaseProjectId, isTestEnvironment } from './lib/firebase';
import { GuestPage } from './pages/GuestPage';
import { LoginPage } from './pages/LoginPage';
import { QiraatPage } from './pages/QiraatPage';
import { ThajweedPage } from './pages/ThajweedPage';

function PendingMigrationPage({ title, subtitle }: { title: string; subtitle: string }) {
  const { role, isGuest, logout } = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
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
            className="cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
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
      {/* Public Landing & Login */}
      <Route path="/" element={<LoginPage />} />

      {/* Guest & Student Shared Routes */}
      <Route element={<ProtectedRoute allowedRoles={['guest', 'student']} />}>
        <Route path="/guest" element={<GuestPage />} />
        <Route path="/qiraat" element={<QiraatPage />} />
        <Route path="/thajweed" element={<ThajweedPage />} />
        <Route
          path="/learn-arabic/*"
          element={
            <PendingMigrationPage
              title="Learn Arabic"
              subtitle="Pending Phase 6 migration."
            />
          }
        />
      </Route>

      {/* Student-only Routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route
          path="/student"
          element={
            <PendingMigrationPage
              title="Student Dashboard"
              subtitle="Pending Phase 3 migration."
            />
          }
        />
        <Route
          path="/certificates"
          element={
            <PendingMigrationPage
              title="Certificates"
              subtitle="Pending Phase 3 migration."
            />
          }
        />
      </Route>

      {/* Teacher & Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
        <Route
          path="/teacher"
          element={
            <PendingMigrationPage
              title="Teacher Dashboard"
              subtitle="Pending Phase 4 migration."
            />
          }
        />
        <Route
          path="/reports"
          element={
            <PendingMigrationPage
              title="Monthly Reports"
              subtitle="Pending Phase 4 migration."
            />
          }
        />
        <Route
          path="/certificate-generator"
          element={
            <PendingMigrationPage
              title="Certificate Generator"
              subtitle="Pending Phase 4 migration."
            />
          }
        />
        <Route
          path="/upload"
          element={
            <PendingMigrationPage
              title="Upload Certificates"
              subtitle="Pending Phase 4 migration."
            />
          }
        />
      </Route>

      {/* Admin-only Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route
          path="/admin"
          element={
            <PendingMigrationPage
              title="Admin Dashboard"
              subtitle="Pending Phase 5 migration."
            />
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
