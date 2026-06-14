import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

type Status = 'loading' | 'success' | 'error';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();

  const [status, setStatus] = useState<Status>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMsg('No verification token found in the link.');
      return;
    }

    axios
      .get(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, { withCredentials: true })
      .then(() => {
        setStatus('success');
        setTimeout(() => navigate('/dashboard'), 3000);
      })
      .catch((err) => {
        const detail = err.response?.data?.detail ?? 'Verification failed. The link may have expired.';
        setErrorMsg(detail);
        setStatus('error');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- verify only when the token changes
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md text-center space-y-5">
        {status === 'loading' && (
          <>
            <svg className="w-10 h-10 text-[#023e8a] animate-spin mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            <p className="text-sm text-gray-600">Verifying your email…</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-lg font-bold text-gray-900">Email verified!</p>
            <p className="text-sm text-gray-500">Redirecting you to your dashboard…</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-lg font-bold text-gray-900">Verification failed</p>
            <p className="text-sm text-gray-500">{errorMsg}</p>
            <Link to="/auth" className="inline-block text-sm font-semibold text-[#023e8a] hover:underline">
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
