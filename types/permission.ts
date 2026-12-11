/**
 * Permission actions supported by the backend.
 */
export type PermissionAction =
  | "view"
  | "create"
  | "update"
  | "delete"
  | "import"
  | "export"
  | "activate"
  | "close"
  | "archive"
  | "remove"
  | "restore"
  | "verify"
  | "approve"
  | "send"
  | "cancel";

/**
 * Application permission structure.
 */
export interface AppPermission {
  resource: string;
  action: PermissionAction;
}