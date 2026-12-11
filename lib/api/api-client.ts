
import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";

import { normalizeApiError } from "./api-error";

/*
|--------------------------------------------------------------------------
| TYPES
|--------------------------------------------------------------------------
*/

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _csrfRetry?: boolean;
};

/*
|--------------------------------------------------------------------------
| REDIRECT STATE
|--------------------------------------------------------------------------
*/

let isRedirectingToLogin = false;

/*
|--------------------------------------------------------------------------
| AUTH ENDPOINTS
|--------------------------------------------------------------------------
|
| Do not redirect when login or logout requests return 401.
| Invalid login credentials must remain on the login page.
|
*/

const isAuthEndpoint = (requestUrl: string): boolean => {
  const url = requestUrl.toLowerCase().split("?")[0];

  return (
    url.endsWith("/auth/login") ||
    url.endsWith("/auth/logout")
  );
};

/*
|--------------------------------------------------------------------------
| LOGIN PAGE
|--------------------------------------------------------------------------
*/

const isLoginPage = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.location.pathname === "/";
};

/*
|--------------------------------------------------------------------------
| REDIRECT TO LOGIN
|--------------------------------------------------------------------------
*/

const redirectToLogin = (
  requestUrl: string,
  status: number
): void => {
  if (typeof window === "undefined") {
    return;
  }

  // Prevent multiple simultaneous redirects.
  if (isRedirectingToLogin) {
    return;
  }

  // Already on the login page.
  if (isLoginPage()) {
    return;
  }

  isRedirectingToLogin = true;

  // Reset CSRF state after authentication expires.
  resetCsrf();

  console.warn(
    "Authentication required. Redirecting to login.",
    {
      status,
      requestUrl,
      currentPath: window.location.pathname,
    }
  );

  // Single application login page.
  window.location.replace("/");
};

/*
|--------------------------------------------------------------------------
| LARAVEL API CLIENT
|--------------------------------------------------------------------------
|
| Authentication:
| Laravel Sanctum SPA authentication
|
| Credentials:
| XSRF-TOKEN
| Laravel session cookie
|
*/

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
});

/*
|--------------------------------------------------------------------------
| SANCTUM CLIENT
|--------------------------------------------------------------------------
*/

const sanctum = axios.create({
  baseURL: "/",
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
  headers: {
    Accept: "application/json",
  },
});

/*
|--------------------------------------------------------------------------
| CSRF STATE
|--------------------------------------------------------------------------
*/

let csrfInitialized = false;
let csrfPromise: Promise<void> | null = null;

/*
|--------------------------------------------------------------------------
| READ XSRF TOKEN
|--------------------------------------------------------------------------
*/

const getXsrfToken = (): string | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookie = document.cookie
    .split("; ")
    .find((row) => row.startsWith("XSRF-TOKEN="));

  if (!cookie) {
    return null;
  }

  const value = cookie.substring("XSRF-TOKEN=".length);

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/*
|--------------------------------------------------------------------------
| INITIALIZE CSRF
|--------------------------------------------------------------------------
*/

export const initializeCsrf = async (): Promise<void> => {
  if (typeof window === "undefined") {
    return;
  }

  if (csrfInitialized) {
    return;
  }

  if (csrfPromise) {
    return csrfPromise;
  }

  csrfPromise = (async () => {
    try {
      await sanctum.get("/sanctum/csrf-cookie");

      const token = getXsrfToken();

      if (!token) {
        throw new Error(
          "XSRF-TOKEN cookie was not received from Laravel."
        );
      }

      csrfInitialized = true;

      console.debug(
        "Sanctum CSRF initialized successfully."
      );
    } catch (error) {
      csrfInitialized = false;
      throw error;
    } finally {
      csrfPromise = null;
    }
  })();

  return csrfPromise;
};

/*
|--------------------------------------------------------------------------
| RESET CSRF STATE
|--------------------------------------------------------------------------
*/

export const resetCsrf = (): void => {
  csrfInitialized = false;
};

/*
|--------------------------------------------------------------------------
| REQUEST INTERCEPTOR
|--------------------------------------------------------------------------
*/

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    /*
    |--------------------------------------------------------------------------
    | NEVER SEND BEARER AUTHENTICATION
    |--------------------------------------------------------------------------
    */

    if (config.headers?.has("Authorization")) {
      config.headers.delete("Authorization");
    }

    /*
    |--------------------------------------------------------------------------
    | CSRF PROTECTION
    |--------------------------------------------------------------------------
    */

    if (typeof window !== "undefined") {
      const method = config.method?.toLowerCase();

      const requiresCsrf =
        method === "post" ||
        method === "put" ||
        method === "patch" ||
        method === "delete";

      if (requiresCsrf) {
        await initializeCsrf();

        const xsrfToken = getXsrfToken();

        if (xsrfToken) {
          config.headers.set(
            "X-XSRF-TOKEN",
            xsrfToken
          );
        } else {
          console.warn(
            "XSRF-TOKEN cookie is missing before state-changing request.",
            {
              method,
              url: config.url,
            }
          );
        }
      }
    }

    /*
    |--------------------------------------------------------------------------
    | DEBUG
    |--------------------------------------------------------------------------
    */

    if (typeof window !== "undefined") {
      console.debug("API REQUEST", {
        method: config.method?.toUpperCase(),
        url: `${config.baseURL ?? ""}${config.url ?? ""}`,
        withCredentials: config.withCredentials,
        hasXsrfHeader: config.headers.has("X-XSRF-TOKEN"),
        hasAuthorization: config.headers.has("Authorization"),
      });
    }

    return config;
  },

  (error) => Promise.reject(error)
);

/*
|--------------------------------------------------------------------------
| RESPONSE INTERCEPTOR
|--------------------------------------------------------------------------
*/

api.interceptors.response.use(
  /*
  |--------------------------------------------------------------------------
  | SUCCESS
  |--------------------------------------------------------------------------
  */

  (response) => response,

  /*
  |--------------------------------------------------------------------------
  | ERROR
  |--------------------------------------------------------------------------
  */

  async (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? "";

    /*
    |--------------------------------------------------------------------------
    | 419 — CSRF FAILURE
    |--------------------------------------------------------------------------
    */

    if (status === 419) {
      const originalRequest =
        error.config as RetryableRequestConfig | undefined;

      if (
        originalRequest &&
        !originalRequest._csrfRetry
      ) {
        originalRequest._csrfRetry = true;

        try {
          resetCsrf();

          await initializeCsrf();

          const xsrfToken = getXsrfToken();

          if (
            xsrfToken &&
            originalRequest.headers
          ) {
            originalRequest.headers.set(
              "X-XSRF-TOKEN",
              xsrfToken
            );
          }

          return api(originalRequest);
        } catch (csrfError) {
          return Promise.reject(
            normalizeApiError(csrfError)
          );
        }
      }
    }

    /*
    |--------------------------------------------------------------------------
    | 401 — UNAUTHENTICATED
    |--------------------------------------------------------------------------
    |
    | Any protected page:
    |
    | HTTP 401 -> /
    |
    | Login and logout requests are excluded.
    |
    */

    if (
      status === 401 &&
      typeof window !== "undefined"
    ) {
      const authenticationRequest =
        isAuthEndpoint(requestUrl);

      if (
        !isLoginPage() &&
        !authenticationRequest
      ) {
        redirectToLogin(
          requestUrl,
          status
        );
      }
    }

    /*
    |--------------------------------------------------------------------------
    | NORMALIZE ERROR
    |--------------------------------------------------------------------------
    */

    return Promise.reject(
      normalizeApiError(error)
    );
  }
);
