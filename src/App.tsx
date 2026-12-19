import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminPage } from './pages/AdminPage';
import { CertificateGeneratorPage } from './pages/CertificateGeneratorPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { GuestPage } from './pages/GuestPage';
import { LoginPage } from './pages/LoginPage';
import { QiraatPage } from './pages/QiraatPage';
import { ReportsPage } from './pages/ReportsPage';
import { StudentPage } from './pages/StudentPage';
import { TeacherPage } from './pages/TeacherPage';
import { ThajweedPage } from './pages/ThajweedPage';
import { UploadPage } from './pages/UploadPage';
import { GameLevel1Page } from './pages/learn-arabic/GameLevel1Page';
import { GameLevel2Page } from './pages/learn-arabic/GameLevel2Page';
import { GameLevel3Page } from './pages/learn-arabic/GameLevel3Page';
import { HarakatLessonPage } from './pages/learn-arabic/HarakatLessonPage';
import { LearnArabicHomePage } from './pages/learn-arabic/LearnArabicHomePage';
import { Level2Page } from './pages/learn-arabic/Level2Page';
import { Level3Page } from './pages/learn-arabic/Level3Page';
import { TracingPage } from './pages/learn-arabic/TracingPage';

export function App() {
  return (
    <Routes>
      {/* Public Landing, Login & Direct Guest Entry */}
      <Route path="/" element={<LoginPage />} />
      <Route path="/guest" element={<GuestPage />} />

      {/* Guest & Student Shared Lesson Routes */}
      <Route element={<ProtectedRoute allowedRoles={['guest', 'student']} />}>
        <Route path="/qiraat" element={<QiraatPage />} />
        <Route path="/thajweed" element={<ThajweedPage />} />
        <Route path="/learn-arabic" element={<LearnArabicHomePage />} />
        <Route path="/learn-arabic/level2" element={<Level2Page />} />
        <Route path="/learn-arabic/level2/:mode" element={<HarakatLessonPage />} />
        <Route path="/learn-arabic/tracing/:mode" element={<TracingPage />} />
        <Route path="/learn-arabic/level3" element={<Level3Page />} />
        <Route path="/learn-arabic/game/level1" element={<GameLevel1Page />} />
        <Route path="/learn-arabic/game/level2" element={<GameLevel2Page />} />
        <Route path="/learn-arabic/game/level3" element={<GameLevel3Page />} />
      </Route>

      {/* Student-only Routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student" element={<StudentPage />} />
        <Route path="/certificates" element={<CertificatesPage />} />
      </Route>

      {/* Teacher & Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
        <Route path="/teacher" element={<TeacherPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/certificate-generator" element={<CertificateGeneratorPage />} />
        <Route path="/upload" element={<UploadPage />} />
      </Route>

      {/* Admin-only Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
