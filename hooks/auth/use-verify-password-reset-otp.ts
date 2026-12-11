
"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";
import type {
  VerifyPasswordResetOtpRequest,
  VerifyPasswordResetOtpResponse,
} from "@/types/auth";

export function useVerifyPasswordResetOtp() {
  const router = useRouter();

  return useMutation<
    VerifyPasswordResetOtpResponse,
    Error,
    VerifyPasswordResetOtpRequest
  >({
    mutationFn: (data) =>
      authService.verifyPasswordResetOtp(data),

    onSuccess: (response) => {
      const resetToken = response.data.reset_token;

      if (!resetToken) {
        toast.error("The server did not return a password reset token.");
        return;
      }

      sessionStorage.setItem(
        "password_reset_token",
        resetToken
      );

      toast.success(response.message);

      router.push("/auth/forgot-password/reset-password");
    },

    onError: (error) => {
      toast.error(
        error.message || "Invalid or expired verification code."
      );
    },
  });
}
