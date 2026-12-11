
import { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { normalizeApiError } from "@/lib/api/api-error";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: unknown) => {
        const err = normalizeApiError(error);

        // Do not retry client-side HTTP errors (4xx).
        if (err.status >= 400 && err.status < 500) {
          return false;
        }

        // Retry network errors and server errors once.
        return failureCount < 1;
      },

      refetchOnWindowFocus: false,

      // Cache successful query data for 30 seconds.
      staleTime: 30 * 1000,
    },

    mutations: {
      onError: (error: unknown) => {
        const err = normalizeApiError(error);

        toast.error(
          err.message || "Something went wrong. Please try again."
        );
      },
    },
  },
});
