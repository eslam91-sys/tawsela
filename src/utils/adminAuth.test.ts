import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADMIN_SESSION_STORAGE_KEY,
  BOOTSTRAP_ADMIN_EMAIL,
  DEMO_ADMIN_ACCESS_CODE,
  DEMO_ADMIN_EMAIL,
  buildAdminLiveRideRows,
  buildOrdersChartSeries,
  clearAdminSession,
  computeAdminDashboardKpis,
  filterAdminRides,
  formatKwd,
  isAdminAuthorizedUser,
  isValidAdminSession,
  persistAdminSession,
  readAdminSession,
  resolveAdminRouteGuard,
  validateAdminPricingForm,
  verifyAdminCredentials,
} from './adminAuth.ts';
import { INITIAL_CAPTAINS, INITIAL_RIDE_HISTORY } from './tawseela.ts';

function createMockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('verifyAdminCredentials authenticates demo SUPER_ADMIN and rejects invalid credentials', () => {
  const badEmail = verifyAdminCredentials('not-an-email', 'Admin@1234');
  assert.equal(badEmail.valid, false);

  const wrongPwd = verifyAdminCredentials(DEMO_ADMIN_EMAIL, 'WrongPass99');
  assert.equal(wrongPwd.valid, false);

  const ok = verifyAdminCredentials(`  ${DEMO_ADMIN_EMAIL.toUpperCase()}  `, DEMO_ADMIN_ACCESS_CODE);
  assert.equal(ok.valid, true);
  assert.equal(ok.session?.role, 'SUPER_ADMIN');
  assert.equal(ok.session?.email, DEMO_ADMIN_EMAIL);
  assert.ok(isValidAdminSession(ok.session));
});

test('persistAdminSession, readAdminSession, and clearAdminSession enforce expiry and RBAC role', () => {
  const store = createMockStorage();
  const res = verifyAdminCredentials(DEMO_ADMIN_EMAIL, DEMO_ADMIN_ACCESS_CODE);
  assert.ok(res.session);

  persistAdminSession(res.session, store);
  assert.ok(store.getItem(ADMIN_SESSION_STORAGE_KEY));

  const loaded = readAdminSession(store);
  assert.equal(loaded?.role, 'SUPER_ADMIN');

  // Expired session is purged and rejected
  const expired = readAdminSession(store, res.session.expiresAt + 1000);
  assert.equal(expired, null);
  assert.equal(store.getItem(ADMIN_SESSION_STORAGE_KEY), null);

  // Tampered non-SUPER_ADMIN role is rejected
  store.setItem(
    ADMIN_SESSION_STORAGE_KEY,
    JSON.stringify({ ...res.session, role: 'RIDER' })
  );
  assert.equal(readAdminSession(store), null);

  // Explicit logout clears session
  persistAdminSession(res.session, store);
  clearAdminSession(store);
  assert.equal(readAdminSession(store), null);
});

test('resolveAdminRouteGuard enforces strict redirect to /admin/login when unauthenticated', () => {
  // Unauthenticated direct hit on /admin/dashboard -> forced redirect to /admin/login
  const blockedDashboard = resolveAdminRouteGuard('/admin/dashboard', '', false);
  assert.equal(blockedDashboard.isAdminPortal, true);
  assert.equal(blockedDashboard.view, 'login');
  assert.equal(blockedDashboard.canonicalPath, '/admin/login');

  // Unauthenticated hit on /admin -> /admin/login
  const blockedRoot = resolveAdminRouteGuard('/admin', '', false);
  assert.equal(blockedRoot.view, 'login');
  assert.equal(blockedRoot.canonicalPath, '/admin/login');

  // Authenticated hit on /admin/login -> redirects cleanly to /admin/dashboard
  const alreadyAuthed = resolveAdminRouteGuard('/admin/login', '', true);
  assert.equal(alreadyAuthed.view, 'dashboard');
  assert.equal(alreadyAuthed.canonicalPath, '/admin/dashboard');

  // Authenticated hit on /admin/dashboard -> grants dashboard view
  const authedDashboard = resolveAdminRouteGuard('/admin/dashboard', '', true);
  assert.equal(authedDashboard.view, 'dashboard');
  assert.equal(authedDashboard.canonicalPath, '/admin/dashboard');

  // Rider root path stays outside admin portal
  const riderRoot = resolveAdminRouteGuard('/', '?autostart=1', false);
  assert.equal(riderRoot.isAdminPortal, false);
  assert.equal(riderRoot.view, null);
});

test('dashboard KPIs, KWD formatting, live ride filtering, and pricing validation work accurately', () => {
  const rows = buildAdminLiveRideRows(null, INITIAL_RIDE_HISTORY);
  assert.ok(rows.length >= 5);

  const kpis = computeAdminDashboardKpis(rows, INITIAL_CAPTAINS);
  assert.equal(kpis.totalRidesToday, rows.length);
  assert.equal(kpis.activeDriversCount, INITIAL_CAPTAINS.filter((c) => c.status === 'active').length);
  assert.ok(kpis.revenueKwd > 0);
  assert.ok(kpis.completionRatePercent >= 0 && kpis.completionRatePercent <= 100);
  assert.match(formatKwd(kpis.revenueKwd), /KWD$/);

  const inProgressOnly = filterAdminRides(rows, 'in-progress', '', 20);
  assert.ok(inProgressOnly.every((r) => r.status === 'in-progress'));
  assert.ok(inProgressOnly.length >= 1);

  const searchRes = filterAdminRides(rows, 'all', 'TW-9041', 20);
  assert.equal(searchRes.length, 1);

  const series = buildOrdersChartSeries('today', kpis.totalRidesToday);
  assert.equal(series.length, 7);

  assert.equal(
    validateAdminPricingForm({ baseFareKwd: 1.0, perKmRateKwd: 0.25, surgeMultiplier: 1.25 }).valid,
    true
  );
  assert.equal(
    validateAdminPricingForm({ baseFareKwd: 0, perKmRateKwd: 0.25, surgeMultiplier: 1.0 }).valid,
    false
  );
  assert.equal(
    validateAdminPricingForm({ baseFareKwd: 1.0, perKmRateKwd: 0.25, surgeMultiplier: 5.5 }).valid,
    false
  );
});

test('unified admin portal merges /admin/enterprise & /sysadmin and restricts access to admin users', () => {
  // Enterprise & sysadmin legacy routes unify to /admin/dashboard when authenticated
  const unifiedEnterprise = resolveAdminRouteGuard('/admin/enterprise', '', true);
  assert.equal(unifiedEnterprise.isAdminPortal, true);
  assert.equal(unifiedEnterprise.view, 'dashboard');
  assert.equal(unifiedEnterprise.canonicalPath, '/admin/dashboard');

  const unifiedSysadmin = resolveAdminRouteGuard('/sysadmin', '', true);
  assert.equal(unifiedSysadmin.isAdminPortal, true);
  assert.equal(unifiedSysadmin.view, 'dashboard');
  assert.equal(unifiedSysadmin.canonicalPath, '/admin/dashboard');

  // Regular rider / captain without admin session or bootstrap email is denied UI entry
  assert.equal(isAdminAuthorizedUser(null, null), false);
  assert.equal(
    isAdminAuthorizedUser(null, { email: 'rider@example.com', emailVerified: true }),
    false
  );
  assert.equal(
    isAdminAuthorizedUser(null, { email: BOOTSTRAP_ADMIN_EMAIL, emailVerified: false }),
    false
  );

  // Verified bootstrap admin or valid RBAC session is authorized
  assert.equal(
    isAdminAuthorizedUser(null, { email: BOOTSTRAP_ADMIN_EMAIL, emailVerified: true }),
    true
  );
  const authRes = verifyAdminCredentials(DEMO_ADMIN_EMAIL, DEMO_ADMIN_ACCESS_CODE);
  assert.equal(isAdminAuthorizedUser(authRes.session ?? null, null), true);

  // Static regression check: standalone separate admin button & portal switch are removed
  const appSidebarSrc = fs.readFileSync(
    path.resolve(import.meta.dirname, '../components/app/AppSidebar.tsx'),
    'utf8'
  );
  assert.equal(appSidebarSrc.includes('نظام الإدارة المستقل'), false);
  assert.equal(appSidebarSrc.includes('open-standalone-admin-btn'), false);

  const adminSidebarSrc = fs.readFileSync(
    path.resolve(import.meta.dirname, '../components/admin/AdminSidebar.tsx'),
    'utf8'
  );
  assert.equal(adminSidebarSrc.includes('admin-open-enterprise-btn'), false);
  assert.equal(adminSidebarSrc.includes('نظام الإدارة المستقل'), false);
});
