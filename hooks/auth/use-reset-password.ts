
"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";

import type {
  ResetPasswordRequest,
  ResetPasswordResponse,
} from "@/types/auth";

export function useResetPassword() {
  const router = useRouter();

  return useMutation<
    ResetPasswordResponse,
    Error,
    ResetPasswordRequest
  >({
    mutationFn: async (data) => {
      return await authService.resetPassword(data);
    },

    onSuccess: (response) => {
      sessionStorage.removeItem("password_reset_token");
      sessionStorage.removeItem("password_reset_phone");

      toast.success(
        response.message || "Your password has been reset successfully."
      );

      router.replace("/");
    },

    onError: (error) => {
      console.error("Password reset failed:", error);

      toast.error(
        error.message || "Unable to reset your password. Please try again."
      );
    },
  });
}
