import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  useEffect(() => {
    refreshUser()
      .then(() => navigate('/dashboard', { replace: true }))
      .catch(() => navigate('/auth', { replace: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount to complete the OAuth handshake
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <p className="text-white text-sm">Signing you in...</p>
    </div>
  );
}