
"use client";

import { useCallback, useMemo } from "react";
import { useSelector } from "react-redux";

import type { RootState } from "@/lib/store/store";
import type { PermissionAction } from "@/types/permission";

export function usePermission() {
  const user = useSelector(
    (state: RootState) => state.auth.user
  );

  // -----------------------------------------------------
  // SOURCE DATA
  // -----------------------------------------------------

  const userPermissions = user?.permissions;
  const userRoles = user?.roles;

  // -----------------------------------------------------
  // NORMALIZE PERMISSIONS
  // -----------------------------------------------------

  /**
   * Laravel returns permissions as strings:
   *
   * [
   *   "dashboard.view",
   *   "traders.view",
   *   "traders.create"
   * ]
   */
  const permissions = useMemo<string[]>(() => {
    if (!Array.isArray(userPermissions)) {
      return [];
    }

    return userPermissions.filter(
      (permission): permission is string =>
        typeof permission === "string"
    );
  }, [userPermissions]);

  // -----------------------------------------------------
  // NORMALIZE ROLES
  // -----------------------------------------------------

  /**
   * Laravel AuthUserResource returns roles as strings:
   *
   * [
   *   "SYSTEM_ADMIN"
   * ]
   */
  const roles = useMemo<string[]>(() => {
    if (!Array.isArray(userRoles)) {
      return [];
    }

    return userRoles.filter(
      (role): role is string =>
        typeof role === "string"
    );
  }, [userRoles]);

  // -----------------------------------------------------
  // CHECK PERMISSION
  // -----------------------------------------------------

  /**
   * Check permission using canonical format:
   *
   * resource.action
   *
   * Example:
   * can("traders", "view")
   *
   * Checks:
   * "traders.view"
   */
  const can = useCallback(
    (
      resource: string,
      action: PermissionAction
    ): boolean => {
      const permission = `${resource}.${action}`;

      return permissions.includes(permission);
    },
    [permissions]
  );

  // -----------------------------------------------------
  // CHECK MULTIPLE PERMISSIONS
  // -----------------------------------------------------

  const canAny = useCallback(
    (
      permissionList: Array<{
        resource: string;
        action: PermissionAction;
      }>
    ): boolean => {
      return permissionList.some(({ resource, action }) =>
        permissions.includes(`${resource}.${action}`)
      );
    },
    [permissions]
  );

  // -----------------------------------------------------
  // CHECK ALL PERMISSIONS
  // -----------------------------------------------------

  const canAll = useCallback(
    (
      permissionList: Array<{
        resource: string;
        action: PermissionAction;
      }>
    ): boolean => {
      return permissionList.every(({ resource, action }) =>
        permissions.includes(`${resource}.${action}`)
      );
    },
    [permissions]
  );

  // -----------------------------------------------------
  // CHECK ONE ROLE
  // -----------------------------------------------------

  const hasRole = useCallback(
    (role: string): boolean => {
      return roles.includes(role);
    },
    [roles]
  );

  // -----------------------------------------------------
  // CHECK MULTIPLE ROLES
  // -----------------------------------------------------

  const hasAnyRole = useCallback(
    (roleList: string[]): boolean => {
      return roleList.some((role) => roles.includes(role));
    },
    [roles]
  );

  // -----------------------------------------------------
  // SYSTEM ADMINISTRATOR
  // -----------------------------------------------------

  const isSystemAdmin = useMemo(
    () => roles.includes("SYSTEM_ADMIN"),
    [roles]
  );

  // -----------------------------------------------------
  // RETURN
  // -----------------------------------------------------

  return {
    permissions,
    roles,

    can,
    canAny,
    canAll,

    hasRole,
    hasAnyRole,

    isSystemAdmin,
  };
}
