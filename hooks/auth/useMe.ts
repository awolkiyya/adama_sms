
"use client";

import { useQuery } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { useEffect } from "react";
import axios from "axios";

import { authService } from "@/services/auth.service";
import {
  setUser,
  logout,
} from "@/lib/store/slices/user.slice";

// ------------------------------------------------------
// GET AUTHENTICATED USER
// ------------------------------------------------------

export const useMe = () => {
  const dispatch = useDispatch();

  const query = useQuery({
    // --------------------------------------------------
    // QUERY KEY
    // --------------------------------------------------

    queryKey: ["me"],

    // --------------------------------------------------
    // REQUEST
    // --------------------------------------------------

    queryFn: authService.me,

    // --------------------------------------------------
    // CACHE
    // --------------------------------------------------

    staleTime: 1000 * 60 * 5,

    // --------------------------------------------------
    // RETRY
    // --------------------------------------------------

    retry: (failureCount, error) => {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        // Do not retry client errors.
        if (status && status >= 400 && status < 500) {
          return false;
        }
      }

      // Retry temporary server/network failures.
      return failureCount < 2;
    },

    // --------------------------------------------------
    // REFETCH SETTINGS
    // --------------------------------------------------

    refetchOnWindowFocus: false,
  });

  // ----------------------------------------------------
  // SYNCHRONIZE AUTHENTICATED USER WITH REDUX
  // ----------------------------------------------------

  useEffect(() => {
    const user = query.data?.data?.user;

    if (user) {
      dispatch(setUser(user));
    }
  }, [query.data, dispatch]);

  // ----------------------------------------------------
  // HANDLE UNAUTHENTICATED SESSION
  // ----------------------------------------------------

  useEffect(() => {
    if (!query.isError) {
      return;
    }

    const isUnauthorized =
      axios.isAxiosError(query.error) &&
      query.error.response?.status === 401;

    if (isUnauthorized) {
      dispatch(logout());
    }
  }, [query.isError, query.error, dispatch]);

  // ----------------------------------------------------
  // RETURN QUERY
  // ----------------------------------------------------

  return query;
};
