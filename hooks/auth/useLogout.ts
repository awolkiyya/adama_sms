
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authService } from "@/services/auth.service";
import { logout } from "@/lib/store/slices/user.slice";

import type { LogoutResponse } from "@/types/auth";

// ------------------------------------------------------
// LOGOUT
// ------------------------------------------------------

export const useLogout = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const router = useRouter();

  const clearAuthentication = () => {
    dispatch(logout());

    queryClient.clear();

    router.replace("/");
  };

  return useMutation<LogoutResponse, unknown, void>({
    mutationFn: () => authService.logout(),

    onSuccess: (response) => {
      toast.success(response.message || "Logged out successfully.");
    },

    onError: () => {
      toast.info("Your local session has been cleared.");
    },

    onSettled: () => {
      clearAuthentication();
    },
  });
};
