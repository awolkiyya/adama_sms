
import { api } from "@/lib/api/api-client";

import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  LogoutResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  VerifyPasswordResetOtpRequest,
  VerifyPasswordResetOtpResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from "@/types/auth";

// ------------------------------------------------------
// AUTHENTICATION SERVICE
// ------------------------------------------------------

export const authService = {
  // 1. LOGIN
  // POST /api/v1/auth/login
  login: async (
    data: LoginRequest,
  ): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>(
      "/auth/login",
      data,
    );

    return response.data;
  },

  // 2. GET AUTHENTICATED USER
  // GET /api/v1/auth/me
  me: async (): Promise<MeResponse> => {
    const response = await api.get<MeResponse>(
      "/auth/me",
    );

    return response.data;
  },

  // 3. LOGOUT
  // POST /api/v1/auth/logout
  logout: async (): Promise<LogoutResponse> => {
    const response = await api.post<LogoutResponse>(
      "/auth/logout",
    );

    return response.data;
  },

  // 4. FORGOT PASSWORD
  // POST /api/v1/auth/forgot-password
  forgotPassword: async (
    data: ForgotPasswordRequest,
  ): Promise<ForgotPasswordResponse> => {
    const response = await api.post<ForgotPasswordResponse>(
      "/auth/forgot-password",
      data,
    );

    return response.data;
  },

  // 5. VERIFY PASSWORD RESET OTP
  // POST /api/v1/auth/verify-reset-otp
  verifyPasswordResetOtp: async (
    data: VerifyPasswordResetOtpRequest,
  ): Promise<VerifyPasswordResetOtpResponse> => {
    const response =
      await api.post<VerifyPasswordResetOtpResponse>(
        "/auth/verify-reset-otp",
        data,
      );

    return response.data;
  },

  // 6. RESET PASSWORD
  // POST /api/v1/auth/reset-password
  resetPassword: async (
    data: ResetPasswordRequest,
  ): Promise<ResetPasswordResponse> => {
    const response = await api.post<ResetPasswordResponse>(
      "/auth/reset-password",
      data,
    );

    return response.data;
  },

  // 7. CHANGE PASSWORD
  // POST /api/v1/auth/change-password
  changePassword: async (
    data: ChangePasswordRequest,
  ): Promise<ChangePasswordResponse> => {
    const response = await api.post<ChangePasswordResponse>(
      "/auth/change-password",
      data,
    );

    return response.data;
  },
};
