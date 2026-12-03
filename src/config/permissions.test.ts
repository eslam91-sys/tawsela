import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {
  Can,
  ROLE_PERMISSIONS,
  getRolePermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isKnownAdminRole,
} from './permissions.ts';
import { AdminUserRole } from '../types.ts';

test('ROLE_PERMISSIONS grants SUPER_ADMIN full operational access and restricts VIEWER', () => {
  assert.equal(isKnownAdminRole(AdminUserRole.SUPER_ADMIN), true);
  assert.equal(isKnownAdminRole('UNKNOWN_ROLE'), false);

  assert.equal(hasPermission(AdminUserRole.SUPER_ADMIN, 'approve_payouts'), true);
  assert.equal(hasPermission(AdminUserRole.SUPER_ADMIN, 'manage_app_updates'), true);
  assert.equal(hasPermission(AdminUserRole.VIEWER, 'view_overview'), true);
  assert.equal(hasPermission(AdminUserRole.VIEWER, 'approve_payouts'), false);
  assert.equal(hasPermission(AdminUserRole.FINANCE_ADMIN, 'approve_payouts'), true);
  assert.equal(hasPermission(AdminUserRole.FINANCE_ADMIN, 'manage_pricing'), false);
});

test('permission helpers enforce deny-by-default for null, empty, or invalid roles', () => {
  assert.deepEqual(getRolePermissions(null), []);
  assert.deepEqual(getRolePermissions(undefined), []);
  assert.deepEqual(getRolePermissions('HACKER'), []);
  assert.equal(hasAllPermissions(AdminUserRole.SUPER_ADMIN, []), false);
  assert.equal(hasAnyPermission(AdminUserRole.SUPER_ADMIN, []), false);
  assert.equal(
    hasAnyPermission(AdminUserRole.SUPPORT_AGENT, ['approve_payouts', 'manage_disputes']),
    true
  );
  assert.equal(
    hasAllPermissions(AdminUserRole.SUPPORT_AGENT, ['approve_payouts', 'manage_disputes']),
    false
  );
  assert.ok(ROLE_PERMISSIONS[AdminUserRole.OPS_MANAGER].includes('view_live_fleet'));
});

test('<Can> returns children when allowed and fallback/null when denied', () => {
  const allowedEl = Can({
    role: AdminUserRole.FINANCE_ADMIN,
    permission: 'approve_payouts',
    children: 'ALLOWED_CONTENT',
  });
  assert.ok(React.isValidElement(allowedEl));
  assert.equal((allowedEl as React.ReactElement<{ children: string }>).props.children, 'ALLOWED_CONTENT');

  const deniedNoFallback = Can({
    role: AdminUserRole.VIEWER,
    permission: 'approve_payouts',
    children: 'SECRET',
  });
  assert.equal(deniedNoFallback, null);

  const deniedWithFallback = Can({
    role: AdminUserRole.VIEWER,
    permission: 'approve_payouts',
    fallback: 'READ_ONLY',
    children: 'SECRET',
  });
  assert.ok(React.isValidElement(deniedWithFallback));
  assert.equal(
    (deniedWithFallback as React.ReactElement<{ children: string }>).props.children,
    'READ_ONLY'
  );
});
