// Matches the User model returned by backend auth endpoints
export interface User {
  id: number;
  email: string;
  name: string;
  university: string | null;
  role: 'student' | 'admin';
  avatar_url?: string | null;
  is_verified?: boolean;
  student_id?: string | null;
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
  university?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  university?: string;
  student_id?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
