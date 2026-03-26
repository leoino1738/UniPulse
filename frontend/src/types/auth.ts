// Matches the User model returned by backend auth endpoints
export interface User {
  id: number;
  email: string;
  name: string;
  university: string | null;
  role: 'student' | 'admin';
}

// Shape of every auth endpoint response (login, register, refresh)
export interface AuthResponse {
  message: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  university?: string; // optional on the backend
}
