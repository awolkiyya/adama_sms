
import { api } from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-error";
import { getResponseData } from "@/lib/api/api-response";
import { ApiResponse, PaginationMeta } from "@/lib/api/api-types";
import { AuthUser } from "@/types/auth";


// ------------------------------------------------------
// TYPES
// ------------------------------------------------------

export interface UserListResponse {
  success: boolean;
  message: string;
  data: AuthUser[];
  meta?: PaginationMeta;
}

// ------------------------------------------------------
// PRIVATE IMAGE
// ------------------------------------------------------

export async function fetchPrivateImage(
  path: string
): Promise<string> {
  try {
    const response = await api.get<Blob>(path, {
      responseType: "blob",
    });

    return URL.createObjectURL(response.data);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export function revokePrivateImage(
  url?: string | null
): void {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

// ------------------------------------------------------
// USER SERVICE
// ------------------------------------------------------

export const UserService = {
  // ----------------------------------------------------
  // GET USERS
  // ----------------------------------------------------

  // async getUsers(
  //   params: UserQueryParams = {}
  // ): Promise<UserListResponse> {
  //   try {
  //     const response = await api.get<UserListResponse>(
  //       "/users",
  //       { params }
  //     );

  //     return response.data;
  //   } catch (error) {
  //     throw normalizeApiError(error);
  //   }
  // },

  // ----------------------------------------------------
  // GET SINGLE USER
  // ----------------------------------------------------

  // async getUser(
  //   id: string | number
  // ): Promise<UserResponse> {
  //   try {
  //     const response = await api.get<ApiResponse<UserResponse>>(
  //       `/users/${id}`
  //     );

  //     return getResponseData(response);
  //   } catch (error) {
  //     throw normalizeApiError(error);
  //   }
  // },

  // ----------------------------------------------------
  // CREATE USER
  // ----------------------------------------------------

  // async createUser(
  //   data: CreateUserRequest
  // ): Promise<AuthUser> {
  //   try {
  //     const response = await api.post<ApiResponse<AuthUser>>(
  //       "/users",
  //       data
  //     );

  //     return getResponseData(response);
  //   } catch (error) {
  //     throw normalizeApiError(error);
  //   }
  // },

  // ----------------------------------------------------
  // UPDATE USER
  // JSON OR MULTIPART
  // ----------------------------------------------------

  // async updateUser(
  //   id: string | number,
  //   data: UpdateUserRequest | FormData
  // ): Promise<AuthUser> {
  //   try {
  //     if (data instanceof FormData) {
  //       const formData = new FormData();

  //       data.forEach((value, key) => {
  //         formData.append(key, value);
  //       });

  //       // Laravel multipart method spoofing.
  //       if (!formData.has("_method")) {
  //         formData.append("_method", "PUT");
  //       }

  //       const response = await api.post<ApiResponse<AuthUser>>(
  //         `/users/${id}`,
  //         formData
  //       );

  //       return getResponseData(response);
  //     }

  //     const response = await api.put<ApiResponse<AuthUser>>(
  //       `/users/${id}`,
  //       data
  //     );

  //     return getResponseData(response);
  //   } catch (error) {
  //     throw normalizeApiError(error);
  //   }
  // },

  // ----------------------------------------------------
  // UPDATE PASSWORD
  // ----------------------------------------------------

  async updatePassword(
    id: string | number,
    data: {
      password: string;
      password_confirmation?: string;
    }
  ): Promise<void> {
    try {
      await api.put(
        `/users/${id}/password`,
        data
      );
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  // ----------------------------------------------------
  // TOGGLE USER STATUS
  // ----------------------------------------------------

  async toggleStatus(
    id: string | number
  ): Promise<AuthUser> {
    try {
      const response = await api.patch<ApiResponse<AuthUser>>(
        `/users/${id}/status`
      );

      return getResponseData(response);
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  // ----------------------------------------------------
  // UPDATE STATUS EXPLICITLY
  // ----------------------------------------------------

  async updateStatus(
    id: string | number,
    is_active: boolean
  ): Promise<AuthUser> {
    try {
      const response = await api.patch<ApiResponse<AuthUser>>(
        `/users/${id}/status`,
        { is_active }
      );

      return getResponseData(response);
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
