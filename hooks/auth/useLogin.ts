
"use client";

import { useMutation } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import axios from "axios";

import { authService } from "@/services/auth.service";
import { setAuth } from "@/lib/store/slices/user.slice";

import type {
  LoginRequest,
  LoginResponse,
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

      if (typeof firstError === "string") {
        return firstError;
      }
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

// ------------------------------------------------------
// LOGIN
// ------------------------------------------------------

export const useLogin = () => {
  const dispatch = useDispatch();
  const router = useRouter();

  return useMutation<LoginResponse, unknown, LoginRequest>({
    mutationFn: (credentials) => authService.login(credentials),

    onSuccess: (response) => {
      const { user } = response.data;

      dispatch(
        setAuth({
          user,
        }),
      );

      toast.success(`Welcome back, ${user.name}!`, {
        description: response.message,
      });

      router.replace("/dashboard");
    },

    onError: (error) => {
      toast.error("Login failed", {
        description: getErrorMessage(
          error,
          "Unable to sign in. Please check your credentials and try again.",
        ),
      });
    },
  });
};
