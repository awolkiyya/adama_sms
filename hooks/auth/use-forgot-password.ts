
"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";
import type { ForgotPasswordRequest } from "@/types/auth";

export function useForgotPassword() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: ForgotPasswordRequest) =>
      authService.forgotPassword(data),

    onSuccess: (response, variables) => {
      toast.success(response.message);

      sessionStorage.setItem(
        "password_reset_phone",
        variables.phone_number
      );

      router.push("/auth/forgot-password/verify-otp");
    },

    onError: (error: unknown) => {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to process your password recovery request.";

      toast.error(message);
    },
  });
}
