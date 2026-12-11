
/**
 * =========================================================
 * AUTHENTICATION TYPES
 * =========================================================
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone_number: string | null;
  email_verified_at: string | null;
  created_at: string | null;
  roles: string[];
  permissions: string[];
}

// =========================================================
// LOGIN
// =========================================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
  };
}

// =========================================================
// CURRENT AUTHENTICATED USER
// =========================================================

export interface MeResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
  };
}

// =========================================================
// SESSION
// =========================================================

export interface SessionResponse {
  success: boolean;
  message: string;
  data: {
    authenticated: boolean;
    user: AuthUser | null;
  };
}

// =========================================================
// LOGOUT
// =========================================================

export interface LogoutResponse {
  success: boolean;
  message: string;
}

// =========================================================
// FORGOT PASSWORD
// =========================================================

export interface ForgotPasswordRequest {
  phone_number: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

// =========================================================
// VERIFY PASSWORD RESET OTP
// =========================================================

export interface VerifyPasswordResetOtpRequest {
  phone_number: string;
  otp: string;
}

export interface VerifyPasswordResetOtpResponse {
  success: boolean;
  message: string;
  data: {
    reset_token: string;
    expires_in: number;
  };
}

// =========================================================
// RESET PASSWORD
// =========================================================

export interface ResetPasswordRequest {
  reset_token: string;
  password: string;
  password_confirmation: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

// =========================================================
// CHANGE PASSWORD
// =========================================================

export interface ChangePasswordRequest {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}
