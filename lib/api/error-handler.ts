
import { toast } from "sonner";
import {
  ApiError,
  normalizeApiError,
} from "./api-error";

export const showApiError = (
  error: unknown,
  fallback?: string
): ApiError => {
  const apiError = normalizeApiError(error);
  const message = fallback || apiError.message;

  if (apiError.isValidationError) {
    const firstError = Object.values(apiError.errors)
      .flat()[0];

    toast.error(message, {
      description:
        firstError || "Please check your input.",
    });
  } else {
    toast.error(message);
  }

  return apiError;
};

export const showApiSuccess = (
  message: string
): void => {
  toast.success(message);
};

export const showApiInfo = (
  message: string
): void => {
  toast.info(message);
};

export const showApiWarning = (
  message: string
): void => {
  toast.warning(message);
};
