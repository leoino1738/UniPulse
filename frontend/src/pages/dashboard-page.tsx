import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Placeholder dashboard — will be built out in future sprints.
// For now it confirms that login worked and gives the user a way to log out.
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold text-gray-800">
        Welcome, {user?.name} 👋
      </h1>
      <p className="text-gray-500 text-sm">{user?.email}</p>
      <button
        onClick={handleLogout}
        className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600 transition-colors"
      >
        Log out
      </button>
    </div>
  );
}
