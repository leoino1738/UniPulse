import axios from 'axios';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth';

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
