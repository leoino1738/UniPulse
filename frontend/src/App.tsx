import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/auth-page';
import DashboardPage from './pages/dashboard-page';

export default function App() {
  return (
    // AuthProvider must wrap everything so all pages can access auth state
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Redirect root to dashboard (ProtectedRoute will redirect to /auth if not logged in) */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Public — auth page handles login and register in a single toggling form */}
          <Route path="/auth" element={<AuthPage />} />

          {/* Protected — requires a valid session */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all: redirect unknown routes to dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
