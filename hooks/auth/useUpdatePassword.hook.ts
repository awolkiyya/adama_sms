
"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import axios from "axios";

import { authService } from "@/services/auth.service";

import type {
  ChangePasswordRequest,
  ChangePasswordResponse,
} from "@/types/auth";

// ------------------------------------------------------
// ERROR HELPER
// ------------------------------------------------------

const getErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }

    const errors = error.response?.data?.errors;

    if (errors && typeof errors === "object") {
      const firstError = Object.values(errors)
        .flat()
        .find((value) => typeof value === "string");

      if (firstError) {
        return firstError as string;
      }
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

// ------------------------------------------------------
// CHANGE PASSWORD
// ------------------------------------------------------

export const useUpdatePassword = () => {
  return useMutation<
    ChangePasswordResponse,
    unknown,
    ChangePasswordRequest
  >({
    mutationFn: authService.changePassword,

    onSuccess: (response) => {
      toast.success("Password changed successfully", {
        description: response.message,
      });
    },

    onError: (error) => {
      toast.error("Password change failed", {
        description: getErrorMessage(
          error,
          "Unable to change your password. Please try again.",
        ),
      });
    },
  });
};
