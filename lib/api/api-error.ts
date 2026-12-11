
import axios from "axios";
import type { ApiErrorResponse } from "./api-types";

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  isNetworkError: boolean;
  originalError?: unknown;

  constructor({
    message,
    status = 0,
    errors = {},
    isNetworkError = false,
    originalError,
  }: {
    message: string;
    status?: number;
    errors?: Record<string, string[]>;
    isNetworkError?: boolean;
    originalError?: unknown;
  }) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
    this.originalError = originalError;
  }

  get isValidationError(): boolean {
    return this.status === 422;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }

  get isCsrfError(): boolean {
    return this.status === 419;
  }
}

const getDefaultMessage = (status: number): string => {
  switch (status) {
    case 400:
      return "Invalid request. Please check your information.";

    case 401:
      return "Your session has expired. Please log in again.";

    case 403:
      return "You do not have permission to perform this action.";

    case 404:
      return "The requested information was not found.";

    case 409:
      return "This operation conflicts with existing data.";

    case 419:
      return "Your session has expired. Please refresh and try again.";

    case 422:
      return "Please check the submitted information.";

    case 429:
      return "Too many requests. Please try again later.";

    case 500:
    case 501:
    case 502:
    case 503:
    case 504:
      return "A server error occurred. Please try again later.";

    default:
      return "Something went wrong. Please try again.";
  }
};

const normalizeValidationErrors = (
  errors: unknown
): Record<string, string[]> => {
  if (!errors || typeof errors !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [
      field,
      Array.isArray(messages)
        ? messages.map(String)
        : [String(messages)],
    ])
  );
};

export const normalizeApiError = (
  error: unknown
): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status ?? 0;
    const responseData = error.response?.data;

    const isNetworkError =
      !error.response && error.request !== undefined;

    return new ApiError({
      status,
      message:
        responseData?.message ||
        (isNetworkError
          ? "Unable to connect to the server. Check your internet connection."
          : getDefaultMessage(status)),
      errors: normalizeValidationErrors(
        responseData?.errors
      ),
      isNetworkError,
      originalError: error,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      message: error.message || "An unexpected error occurred.",
      originalError: error,
    });
  }

  return new ApiError({
    message: "An unexpected error occurred.",
    originalError: error,
  });
};
