

/**
 * =========================================================
 * APPLICATION PERMISSION TYPE
 * =========================================================
 */

import { PermissionAction } from "@/types/permission";

export interface AppPermission {
  resource: string;
  action: PermissionAction;
}

/**
 * =========================================================
 * APPLICATION PERMISSIONS
 * =========================================================
 *
 * Application: Adama City Trade SMS Management System
 *
 * Canonical format:
 * resource.action
 *
 * IMPORTANT:
 * These permission names must match PermissionSeeder.php
 * in the Laravel API.
 *
 * Frontend permissions control UI visibility.
 * Laravel remains responsible for authorization.
 * =========================================================
 */

export const APP_PERMISSIONS = {
  // =======================================================
  // 1. DASHBOARD
  // =======================================================

  DASHBOARD_VIEW: {
    resource: "dashboard",
    action: "view",
  },

  // =======================================================
  // 2. TRADER MANAGEMENT
  // =======================================================

  TRADERS_VIEW: {
    resource: "traders",
    action: "view",
  },

  TRADERS_CREATE: {
    resource: "traders",
    action: "create",
  },

  TRADERS_UPDATE: {
    resource: "traders",
    action: "update",
  },

  TRADERS_DELETE: {
    resource: "traders",
    action: "delete",
  },

  TRADERS_IMPORT: {
    resource: "traders",
    action: "import",
  },

  TRADERS_EXPORT: {
    resource: "traders",
    action: "export",
  },

  // =======================================================
  // 3. ANNUAL PERIOD MANAGEMENT
  // =======================================================

  ANNUAL_PERIODS_VIEW: {
    resource: "annual_periods",
    action: "view",
  },

  ANNUAL_PERIODS_CREATE: {
    resource: "annual_periods",
    action: "create",
  },

  ANNUAL_PERIODS_UPDATE: {
    resource: "annual_periods",
    action: "update",
  },

  ANNUAL_PERIODS_ACTIVATE: {
    resource: "annual_periods",
    action: "activate",
  },

  ANNUAL_PERIODS_CLOSE: {
    resource: "annual_periods",
    action: "close",
  },

  // =======================================================
  // 4. ANNUAL TRADER MANAGEMENT
  // =======================================================

  ANNUAL_TRADERS_VIEW: {
    resource: "annual_traders",
    action: "view",
  },

  ANNUAL_TRADERS_UPDATE: {
    resource: "annual_traders",
    action: "update",
  },

  ANNUAL_TRADERS_REMOVE: {
    resource: "annual_traders",
    action: "remove",
  },

  ANNUAL_TRADERS_RESTORE: {
    resource: "annual_traders",
    action: "restore",
  },

  // =======================================================
  // 5. IMPORT MANAGEMENT
  // =======================================================

  IMPORTS_VIEW: {
    resource: "imports",
    action: "view",
  },

  IMPORTS_CREATE: {
    resource: "imports",
    action: "create",
  },

  IMPORTS_VERIFY: {
    resource: "imports",
    action: "verify",
  },

  IMPORTS_DELETE: {
    resource: "imports",
    action: "delete",
  },

  // =======================================================
  // 6. SMS TEMPLATE MANAGEMENT
  // =======================================================

  SMS_TEMPLATES_VIEW: {
    resource: "sms_templates",
    action: "view",
  },

  SMS_TEMPLATES_CREATE: {
    resource: "sms_templates",
    action: "create",
  },

  SMS_TEMPLATES_UPDATE: {
    resource: "sms_templates",
    action: "update",
  },

  SMS_TEMPLATES_DELETE: {
    resource: "sms_templates",
    action: "delete",
  },

  // =======================================================
  // 7. SMS CAMPAIGN MANAGEMENT
  // =======================================================

  SMS_CAMPAIGNS_VIEW: {
    resource: "sms_campaigns",
    action: "view",
  },

  SMS_CAMPAIGNS_CREATE: {
    resource: "sms_campaigns",
    action: "create",
  },

  SMS_CAMPAIGNS_UPDATE: {
    resource: "sms_campaigns",
    action: "update",
  },

  SMS_CAMPAIGNS_APPROVE: {
    resource: "sms_campaigns",
    action: "approve",
  },

  SMS_CAMPAIGNS_SEND: {
    resource: "sms_campaigns",
    action: "send",
  },

  SMS_CAMPAIGNS_CANCEL: {
    resource: "sms_campaigns",
    action: "cancel",
  },

  SMS_CAMPAIGNS_DELETE: {
    resource: "sms_campaigns",
    action: "delete",
  },

  // =======================================================
  // 8. SMS RECIPIENT MANAGEMENT
  // =======================================================

  SMS_RECIPIENTS_VIEW: {
    resource: "sms_recipients",
    action: "view",
  },

  // =======================================================
  // 9. SMS DELIVERY LOGS
  // =======================================================

  SMS_DELIVERY_LOGS_VIEW: {
    resource: "sms_delivery_logs",
    action: "view",
  },

  // =======================================================
  // 10. CAMPAIGN AUDIT LOGS
  // =======================================================

  CAMPAIGN_AUDIT_LOGS_VIEW: {
    resource: "campaign_audit_logs",
    action: "view",
  },

  // =======================================================
  // 11. REPORTS
  // =======================================================

  REPORTS_VIEW: {
    resource: "reports",
    action: "view",
  },

  REPORTS_EXPORT: {
    resource: "reports",
    action: "export",
  },

  // =======================================================
  // 12. USER MANAGEMENT
  // =======================================================

  USERS_VIEW: {
    resource: "users",
    action: "view",
  },

  USERS_CREATE: {
    resource: "users",
    action: "create",
  },

  USERS_UPDATE: {
    resource: "users",
    action: "update",
  },

  USERS_DELETE: {
    resource: "users",
    action: "delete",
  },

  // =======================================================
  // 13. SYSTEM SETTINGS
  // =======================================================

  SETTINGS_VIEW: {
    resource: "settings",
    action: "view",
  },

  SETTINGS_UPDATE: {
    resource: "settings",
    action: "update",
  },

} as const satisfies Record<string, AppPermission>;

/**
 * =========================================================
 * PERMISSION HELPERS
 * =========================================================
 */

export type AppPermissionKey = keyof typeof APP_PERMISSIONS;

export const getPermissionString = (
  permission: AppPermission
): string => {
  return `${permission.resource}.${permission.action}`;
};

/**
 * =========================================================
 * ALL APPLICATION PERMISSION STRINGS
 * =========================================================
 */

export const ALL_APP_PERMISSIONS = Object.values(APP_PERMISSIONS).map(
  getPermissionString
);
