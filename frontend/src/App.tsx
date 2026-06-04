import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SidebarDrawerProvider } from './contexts/SidebarDrawerContext';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/auth-page';
import DashboardPage from './pages/dashboard-page';
import LandingPage from './pages/landing-page';
import PricingPage from './pages/pricing-page';
import MaterialsPage from './pages/materials-page';
import AITutorPage from './pages/ai-tutor-page';
import ProfilePage from './pages/profile-page';
import ClassesPage from './pages/classes-page';
import ClassDetailPage from './pages/class-detail-page';
import CalendarPage from './pages/calendar-page';
import AuthCallbackPage from './pages/auth-callback-page';
import MathTestPage from './pages/math-test-page';
import LibraryPage from './pages/library-page';
import MarkAssignmentsPage from './pages/mark-assignments-page';
import FlashcardsPage from "./pages/flashcards-page";
import NotesPage from './pages/notes-page';
import QuizzesPage from './pages/quizzes-page';
import PracticeQuestionsPage from './pages/practice-questions-page';
import ForgotPasswordPage from './pages/forgot-password-page';
import ResetPasswordPage from './pages/reset-password-page';
import VerifyEmailPage from './pages/verify-email-page';
import ExamPracticePage from './pages/exam-practice-page';

export default function App() {
  return (
    // AuthProvider must wrap everything so all pages can access auth state
    <AuthProvider>
      <SidebarDrawerProvider>
      <BrowserRouter>
        <Routes>
          {/* Public landing page */}
          <Route path="/" element={<LandingPage />} />
          
          <Route path="/math-test" element={<MathTestPage />} />

          {/* Public pricing page */}
          <Route path="/pricing" element={<PricingPage />} />

          {/* Public auth routes */}
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* Protected — requires a valid session */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/materials"
            element={
              <ProtectedRoute>
                <MaterialsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-tutor"
            element={
              <ProtectedRoute>
                <AITutorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute>
                <CalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/classes"
            element={
              <ProtectedRoute>
                <ClassesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/flashcards"
            element={
              <ProtectedRoute>
                <FlashcardsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/classes/:courseCode"
            element={
              <ProtectedRoute>
                <ClassDetailPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/settings" element={<Navigate to="/profile" replace />} />

          <Route
            path="/library"
            element={
              <ProtectedRoute>
                <LibraryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notes"
            element={
              <ProtectedRoute>
                <NotesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mark-assignments"
            element={
              <ProtectedRoute>
                <MarkAssignmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quizzes"
            element={
              <ProtectedRoute>
                <QuizzesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/practice"
            element={
              <ProtectedRoute>
                <PracticeQuestionsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/exam-practice"
            element={
              <ProtectedRoute>
                <ExamPracticePage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all: redirect unknown routes to dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </SidebarDrawerProvider>
    </AuthProvider>
  );
}
