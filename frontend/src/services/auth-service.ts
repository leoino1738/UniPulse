import axios from 'axios';
import type {
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  User,
} from '../types/auth';

// withCredentials: true is required so the browser includes/receives the
// httpOnly auth cookies on every request to the backend
const api = axios.create({
  withCredentials: true,
});

// Extract a readable error message from an Axios error response
function extractError(err: unknown): Error {
  if (axios.isAxiosError(err) && err.response?.data?.detail) {
    return new Error(err.response.data.detail);
  }
  return new Error('Something went wrong. Please try again.');
}

export async function login(data: LoginRequest): Promise<AuthResponse> {
  try {
    const res = await api.post<AuthResponse>('/api/auth/login', data);
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  try {
    const res = await api.post<AuthResponse>('/api/auth/register', data);
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

// Called on app mount to restore session from an existing refresh cookie
export async function refreshSession(): Promise<AuthResponse> {
  try {
    const res = await api.post<AuthResponse>('/api/auth/refresh');
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

export async function logout(): Promise<void> {
  try {
    await api.post('/api/auth/logout');
  } catch (err) {
    throw extractError(err);
  }
}

export async function getMe(): Promise<User> {
  try {
    const res = await api.get<User>('/api/auth/me');
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

export async function updateProfile(data: UpdateProfileRequest): Promise<User> {
  try {
    const res = await api.patch<User>('/api/auth/me', data);
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

export async function uploadAvatar(file: File): Promise<User> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await api.post<User>('/api/auth/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } catch (err) {
    throw extractError(err);
  }
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
  try {
    await api.post('/api/auth/change-password', data);
  } catch (err) {
    throw extractError(err);
  }
}

export async function deleteAccount(): Promise<void> {
  try {
    await api.delete('/api/auth/me');
  } catch (err) {
    throw extractError(err);
  }
}

export async function forgotPassword(email: string): Promise<void> {
  try {
    await api.post('/api/auth/forgot-password', { email });
  } catch (err) {
    throw extractError(err);
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  try {
    await api.post('/api/auth/reset-password', { token, new_password: newPassword });
  } catch (err) {
    throw extractError(err);
  }
}

export async function resendVerification(): Promise<void> {
  try {
    await api.post('/api/auth/resend-verification');
  } catch (err) {
    throw extractError(err);
  }
}
