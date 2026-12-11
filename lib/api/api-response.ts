
import type { AxiosResponse } from "axios";
import type { ApiResponse } from "./api-types";

export const getResponseData = <T>(
  response: AxiosResponse<ApiResponse<T>>
): T => {
  return response.data.data;
};

export const getResponseMessage = <T>(
  response: AxiosResponse<ApiResponse<T>>
): string => {
  return response.data.message;
};

export const getResponseMeta = <T>(
  response: AxiosResponse<ApiResponse<T>>
) => {
  return response.data.meta;
};
