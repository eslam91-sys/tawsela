import React from 'react';
import { AdminUserRole } from '../types.ts';

/**
 * Granular RBAC permissions enforced across the Tawwseela Admin Portal.
 * Mirrors NestJS `@Permissions(...)` guards for seamless backend alignment.
 */
export type AdminPermission =
  | 'view_overview'
  | 'manage_rides'
  | 'manage_users'
  | 'manage_pricing'
  | 'view_live_fleet'
  | 'manage_payments'
  | 'approve_payouts'
  | 'manage_promos'
  | 'manage_disputes'
  | 'send_notifications'
  | 'manage_app_updates'
  | 'manage_enterprise_rbac';

export const ROLE_PERMISSIONS: Readonly<
  Record<AdminUserRole, readonly AdminPermission[]>
> = Object.freeze({
  [AdminUserRole.SUPER_ADMIN]: [
    'view_overview',
    'manage_rides',
    'manage_users',
    'manage_pricing',
    'view_live_fleet',
    'manage_payments',
    'approve_payouts',
    'manage_promos',
    'manage_disputes',
    'send_notifications',
    'manage_app_updates',
    'manage_enterprise_rbac',
  ],
  [AdminUserRole.OPS_MANAGER]: [
    'view_overview',
    'manage_rides',
    'manage_users',
    'manage_pricing',
    'view_live_fleet',
    'manage_promos',
    'manage_disputes',
    'send_notifications',
  ],
  [AdminUserRole.FINANCE_ADMIN]: [
    'view_overview',
    'manage_payments',
    'approve_payouts',
    'manage_promos',
  ],
  [AdminUserRole.SUPPORT_AGENT]: [
    'view_overview',
    'manage_rides',
    'manage_disputes',
    'send_notifications',
  ],
  [AdminUserRole.FLEET_DISPATCHER]: [
    'view_overview',
    'manage_rides',
    'view_live_fleet',
  ],
  [AdminUserRole.VIEWER]: ['view_overview'],
});

/**
 * Validates whether an untrusted string maps to a known `AdminUserRole`.
 */
export function isKnownAdminRole(role: unknown): role is AdminUserRole {
  return (
    typeof role === 'string' &&
    Object.values(AdminUserRole).includes(role as AdminUserRole)
  );
}

/**
 * Returns the immutable permission list for a given role (deny-by-default).
 */
export function getRolePermissions(role: string | null | undefined): readonly AdminPermission[] {
  if (!isKnownAdminRole(role)) return [];
  return ROLE_PERMISSIONS[role];
}

/**
 * Deny-by-default check for a single permission.
 */
export function hasPermission(
  role: string | null | undefined,
  permission: AdminPermission
): boolean {
  const granted = getRolePermissions(role);
  return granted.includes(permission);
}

/**
 * Deny-by-default check requiring ALL specified permissions.
 */
export function hasAllPermissions(
  role: string | null | undefined,
  permissions: readonly AdminPermission[]
): boolean {
  if (permissions.length === 0) return false;
  const granted = getRolePermissions(role);
  return permissions.every((perm) => granted.includes(perm));
}

/**
 * Deny-by-default check requiring AT LEAST ONE specified permission.
 */
export function hasAnyPermission(
  role: string | null | undefined,
  permissions: readonly AdminPermission[]
): boolean {
  if (permissions.length === 0) return false;
  const granted = getRolePermissions(role);
  return permissions.some((perm) => granted.includes(perm));
}

export interface CanProps {
  /** Active admin role (e.g. from `admin_auth_session`). */
  role: string | null | undefined;
  /** Single required permission. */
  permission?: AdminPermission;
  /** Multiple permissions (evaluated via `mode`, defaults to `all`). */
  permissions?: readonly AdminPermission[];
  mode?: 'all' | 'any';
  /** Optional fallback element when permission is denied. */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Declarative RBAC UI Guard component (`<Can>`).
 * Uses `React.createElement` directly so it exports cleanly from `.ts`
 * without requiring `.tsx` extension changes when exported to VS Code.
 * Note: Always pair UI guards with server-side NestJS RBAC guards.
 */
export const Can: React.FC<CanProps> = ({
  role,
  permission,
  permissions,
  mode = 'all',
  fallback = null,
  children,
}) => {
  let allowed = false;

  if (permission) {
    allowed = hasPermission(role, permission);
  } else if (permissions && permissions.length > 0) {
    allowed =
      mode === 'any'
        ? hasAnyPermission(role, permissions)
        : hasAllPermissions(role, permissions);
  }

  if (!allowed) {
    return fallback ? React.createElement(React.Fragment, null, fallback) : null;
  }

  return React.createElement(React.Fragment, null, children);
};
