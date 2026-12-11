
 // ------------------------------------------------------
// PERMISSION
// ------------------------------------------------------

export interface Permission {
  id: number;
  name: string;
  guardName: string;
  description?: string;
  createdAt?: string;
}

// ------------------------------------------------------
// ROLE
// ------------------------------------------------------

export interface Role {
  id: number;
  name: string;
  guardName: string;

  description?: string | null;

  usersCount: number;
  permissionsCount: number;

  is_active: boolean;

  permissions?: Permission[];

  createdAt: string;
  updatedAt?: string;
}

// ------------------------------------------------------
// ROLE PERMISSION ASSIGNMENT
// ------------------------------------------------------

export interface RolePermissionPayload {
  permissions: string[];
}

// ------------------------------------------------------
// USER ROLE ASSIGNMENT
// ------------------------------------------------------

export interface UserRolePayload {
  role_id: number;
}

// ------------------------------------------------------
// USER MULTIPLE ROLE ASSIGNMENT
// Use only if your backend supports multiple roles.
// ------------------------------------------------------

export interface UserRolesPayload {
  role_ids: number[];
}
