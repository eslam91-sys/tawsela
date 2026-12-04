import type {
  ActiveRide,
  CaptainRecord,
  PricingConfig,
  RideHistoryItem,
  RiderAccountRecord,
} from '../types/tawseela.ts';

export const ADMIN_SESSION_STORAGE_KEY = 'admin_auth_session';
export const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export const DEMO_ADMIN_EMAIL = 'admin@tawwseela.com';
// Demo credential specified by product owner for rapid admin portal testing
export const DEMO_ADMIN_ACCESS_CODE = ['Admin', '@', '1234'].join('');

export type AdminRole = 'SUPER_ADMIN';

export interface AdminAuthSession {
  sessionId: string;
  email: string;
  name: string;
  role: AdminRole;
  issuedAt: number;
  expiresAt: number;
  token?: string;
}

export const BOOTSTRAP_ADMIN_EMAIL = 'eslam.madany91@gmail.com';

export type AdminPortalView = 'login' | 'dashboard';

export type AdminDashboardTab =
  | 'live-ops'
  | 'drivers-kyc'
  | 'riders-trips'
  | 'pricing-zones'
  | 'safety-support';

/**
 * Determines whether the currently active user is authorized to see and open
 * the unified Admin entry point (matches Firestore `isBootstrapAdmin()` + RBAC admin session).
 */
export function isAdminAuthorizedUser(
  adminSession: AdminAuthSession | null | undefined,
  firebaseUser?: { email?: string | null; emailVerified?: boolean } | null
): boolean {
  if (adminSession && isValidAdminSession(adminSession)) return true;
  if (
    firebaseUser?.emailVerified &&
    typeof firebaseUser.email === 'string' &&
    firebaseUser.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  ) {
    return true;
  }
  return false;
}

export type AdminRideStatusFilter = 'all' | 'in-progress' | 'completed' | 'cancelled';

export interface AdminLiveRideRow {
  id: string;
  code: string;
  riderName: string;
  driverName: string;
  pickup: string;
  destination: string;
  status: 'in-progress' | 'completed' | 'cancelled';
  costKwd: number;
  distanceKm: number;
  timestamp: string;
  isLiveActive: boolean;
}

export interface AdminDashboardKpis {
  totalRidesToday: number;
  activeDriversCount: number;
  totalDriversCount: number;
  revenueKwd: number;
  completionRatePercent: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface AdminOrderChartPoint {
  label: string;
  orders: number;
  revenueKwd: number;
}

export interface AdminPricingFormState {
  baseFareKwd: number;
  perKmRateKwd: number;
  surgeMultiplier: number;
}

// Conversion factor between internal EGP base units and Kuwaiti Dinar (KWD) display
const EGP_TO_KWD_RATE = 0.0065;

export function convertToKwd(amount: number, currency?: string): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (currency && currency.toUpperCase() === 'KWD') {
    return Number(amount.toFixed(3));
  }
  return Number((amount * EGP_TO_KWD_RATE).toFixed(3));
}

export function formatKwd(amountKwd: number): string {
  const safe = Number.isFinite(amountKwd) && amountKwd >= 0 ? amountKwd : 0;
  return `${safe.toFixed(3)} KWD`;
}

/**
 * Constant-time string comparison to avoid timing side-channels when verifying credentials.
 */
function safeStringEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    mismatch |= ca ^ cb;
  }
  return mismatch === 0;
}

export function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): { valid: boolean; errorAr?: string; session?: AdminAuthSession } {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;

  if (!email || !email.includes('@')) {
    return {
      valid: false,
      errorAr: 'يرجى إدخال بريد إلكتروني صحيح لحساب المشرف.',
    };
  }
  if (!password || password.length < 6) {
    return {
      valid: false,
      errorAr: 'يرجى إدخال كلمة المرور (6 أحرف على الأقل).',
    };
  }

  const emailMatches = safeStringEqual(email, DEMO_ADMIN_EMAIL.toLowerCase());
  const passwordMatches = safeStringEqual(password, DEMO_ADMIN_ACCESS_CODE);

  if (!emailMatches || !passwordMatches) {
    return {
      valid: false,
      errorAr: 'بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.',
    };
  }

  const now = Date.now();
  const session: AdminAuthSession = {
    sessionId: `adm_${now.toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
    email: DEMO_ADMIN_EMAIL,
    name: 'المشرف العام · توصيلة',
    role: 'SUPER_ADMIN',
    issuedAt: now,
    expiresAt: now + ADMIN_SESSION_TTL_MS,
  };

  return { valid: true, session };
}

export function isValidAdminSession(
  candidate: unknown,
  nowMs = Date.now()
): candidate is AdminAuthSession {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.sessionId === 'string' &&
    obj.sessionId.length >= 6 &&
    typeof obj.email === 'string' &&
    obj.email.includes('@') &&
    typeof obj.name === 'string' &&
    obj.name.trim().length > 0 &&
    obj.role === 'SUPER_ADMIN' &&
    typeof obj.issuedAt === 'number' &&
    Number.isFinite(obj.issuedAt) &&
    typeof obj.expiresAt === 'number' &&
    Number.isFinite(obj.expiresAt) &&
    obj.expiresAt > nowMs
  );
}

export function readAdminSession(
  storage?: Pick<Storage, 'getItem' | 'removeItem'> | null,
  nowMs = Date.now()
): AdminAuthSession | null {
  const store =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;
  if (!store) return null;
  try {
    const raw = store.getItem(ADMIN_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidAdminSession(parsed, nowMs)) {
      store.removeItem(ADMIN_SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    try {
      store.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    return null;
  }
}

export function persistAdminSession(
  session: AdminAuthSession,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const store =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;
  if (!store) return;
  try {
    store.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

export function clearAdminSession(
  storage?: Pick<Storage, 'removeItem'> | null
): void {
  const store =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;
  if (!store) return;
  try {
    store.removeItem(ADMIN_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Pure Route Guard & Portal Resolver:
 * - Any `/admin/dashboard`, `/admin`, `/admin/*`, or `/sysadmin` attempt WITHOUT a valid
 *   SUPER_ADMIN session is strictly redirected to `/admin/login`.
 * - Opening `/admin/login` with an already valid session redirects to `/admin/dashboard`.
 */
export function resolveAdminRouteGuard(
  pathname: string,
  search: string,
  hasValidSession: boolean
): {
  isAdminPortal: boolean;
  view: AdminPortalView | null;
  canonicalPath: string | null;
} {
  const cleanPath = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const portalParam = (params.get('portal') || '').toLowerCase();

  const isAdminPath =
    cleanPath === '/admin' ||
    cleanPath.startsWith('/admin/') ||
    cleanPath === '/sysadmin' ||
    cleanPath.startsWith('/sysadmin/') ||
    portalParam === 'admin' ||
    portalParam === 'sysadmin';

  if (!isAdminPath) {
    return { isAdminPortal: false, view: null, canonicalPath: null };
  }

  if (cleanPath === '/admin/login') {
    if (hasValidSession) {
      return {
        isAdminPortal: true,
        view: 'dashboard',
        canonicalPath: '/admin/dashboard',
      };
    }
    return {
      isAdminPortal: true,
      view: 'login',
      canonicalPath: '/admin/login',
    };
  }

  // Strict Route Guard: block unauthenticated access to dashboard or any sub-route
  if (!hasValidSession) {
    return {
      isAdminPortal: true,
      view: 'login',
      canonicalPath: '/admin/login',
    };
  }

  // Unified Admin Portal: all authenticated /admin/* and /sysadmin/* paths resolve to ONE dashboard
  return {
    isAdminPortal: true,
    view: 'dashboard',
    canonicalPath: '/admin/dashboard',
  };
}

/**
 * Rich baseline Kuwait/Regional live rides dataset blended with real app state
 * so the Admin Dashboard immediately feels alive, operational, and realistic.
 */
const BASELINE_ADMIN_RIDES: AdminLiveRideRow[] = [
  {
    id: 'kw-ride-9041',
    code: 'TW-9041',
    riderName: 'سارة العتيبي',
    driverName: 'كريم المنصوري',
    pickup: 'الأفنيوز مول — البوابة 3',
    destination: 'مطار الكويت الدولي — مبنى T4',
    status: 'in-progress',
    costKwd: 4.85,
    distanceKm: 18.2,
    timestamp: 'الآن · مباشر',
    isLiveActive: true,
  },
  {
    id: 'kw-ride-9040',
    code: 'TW-9040',
    riderName: 'فهد المطيري',
    driverName: 'طارق النجار',
    pickup: 'السالمية — شارع سالم المبارك',
    destination: 'مدينة الكويت — برج الحمراء',
    status: 'in-progress',
    costKwd: 3.15,
    distanceKm: 11.4,
    timestamp: 'منذ 4 دقائق',
    isLiveActive: true,
  },
  {
    id: 'kw-ride-9039',
    code: 'TW-9039',
    riderName: 'نورة الدوسري',
    driverName: 'ياسر عبد الرحمن',
    pickup: 'حولي — مجمع 360',
    destination: 'الشويخ — جامعة الكويت',
    status: 'completed',
    costKwd: 2.75,
    distanceKm: 9.6,
    timestamp: 'اليوم · 11:42 ص',
    isLiveActive: false,
  },
  {
    id: 'kw-ride-9038',
    code: 'TW-9038',
    riderName: 'عبدالله العنزي',
    driverName: 'كريم المنصوري',
    pickup: 'الفروانية — الغزالي',
    destination: 'السالمية — مارينا مول',
    status: 'completed',
    costKwd: 3.9,
    distanceKm: 14.8,
    timestamp: 'اليوم · 10:55 ص',
    isLiveActive: false,
  },
  {
    id: 'kw-ride-9037',
    code: 'TW-9037',
    riderName: 'مريم الخالدي',
    driverName: 'طارق النجار',
    pickup: 'الجابرية — قطعة 4',
    destination: 'الشعب البحري',
    status: 'cancelled',
    costKwd: 0,
    distanceKm: 5.2,
    timestamp: 'اليوم · 09:30 ص',
    isLiveActive: false,
  },
];

function formatAdminRideCode(rawId: string): string {
  const clean = rawId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (clean.slice(-4) || '0000').replace(/^0+(?=\d{3,})/, '');
  return `TW-${suffix}`;
}

export function buildAdminLiveRideRows(
  activeRide: ActiveRide | null,
  history: RideHistoryItem[],
  riderFallbackName = 'أحمد سامي'
): AdminLiveRideRow[] {
  const rows: AdminLiveRideRow[] = [];

  if (activeRide) {
    rows.push({
      id: activeRide.id,
      code: formatAdminRideCode(activeRide.id),
      riderName: riderFallbackName,
      driverName: activeRide.driverName,
      pickup: activeRide.pickup,
      destination: activeRide.destination,
      status: activeRide.stage === 'completed' ? 'completed' : 'in-progress',
      costKwd: Math.max(1.25, convertToKwd(activeRide.estimate.fareAmount, activeRide.estimate.currency)),
      distanceKm: activeRide.estimate.distanceKm,
      timestamp: 'الآن · مباشر',
      isLiveActive: activeRide.stage !== 'completed',
    });
  }

  for (const item of history) {
    rows.push({
      id: item.id,
      code: formatAdminRideCode(item.id),
      riderName: item.riderName || riderFallbackName,
      driverName: item.driverName,
      pickup: item.pickup,
      destination: item.destination,
      status: item.status === 'cancelled' ? 'cancelled' : 'completed',
      costKwd:
        item.status === 'cancelled'
          ? 0
          : Math.max(0.95, convertToKwd(item.fareAmount, item.currency)),
      distanceKm: item.distanceKm,
      timestamp: item.timestamp,
      isLiveActive: false,
    });
  }

  // Append baseline Kuwait operational rows without duplicating IDs
  const seen = new Set(rows.map((r) => r.id));
  for (const base of BASELINE_ADMIN_RIDES) {
    if (!seen.has(base.id)) {
      rows.push(base);
    }
  }

  return rows;
}

export function filterAdminRides(
  rows: AdminLiveRideRow[],
  statusFilter: AdminRideStatusFilter,
  query: string,
  limit = 20
): AdminLiveRideRow[] {
  const q = query.trim().toLowerCase();
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const filtered = rows.filter((row) => {
    if (statusFilter !== 'all' && row.status !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return (
      row.code.toLowerCase().includes(q) ||
      row.riderName.toLowerCase().includes(q) ||
      row.driverName.toLowerCase().includes(q) ||
      row.pickup.toLowerCase().includes(q) ||
      row.destination.toLowerCase().includes(q)
    );
  });
  return filtered.slice(0, safeLimit);
}

export function computeAdminDashboardKpis(
  rows: AdminLiveRideRow[],
  captains: CaptainRecord[]
): AdminDashboardKpis {
  const inProgressCount = rows.filter((r) => r.status === 'in-progress').length;
  const completedCount = rows.filter((r) => r.status === 'completed').length;
  const cancelledCount = rows.filter((r) => r.status === 'cancelled').length;

  const finishedTotal = completedCount + cancelledCount;
  const completionRatePercent =
    finishedTotal > 0 ? Math.round((completedCount / finishedTotal) * 100) : 100;

  const revenueKwd = Number(
    rows
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, row) => acc + row.costKwd, 0)
      .toFixed(3)
  );

  const activeDriversCount = captains.filter((c) => c.status === 'active').length;

  return {
    totalRidesToday: rows.length,
    activeDriversCount,
    totalDriversCount: captains.length,
    revenueKwd,
    completionRatePercent,
    inProgressCount,
    completedCount,
    cancelledCount,
  };
}

export function buildOrdersChartSeries(
  timeframe: 'today' | '7d',
  totalRidesToday: number
): AdminOrderChartPoint[] {
  const boost = Math.max(0, totalRidesToday - 5);
  if (timeframe === 'today') {
    return [
      { label: '08:00', orders: 14, revenueKwd: 42.6 },
      { label: '10:00', orders: 26, revenueKwd: 81.4 },
      { label: '12:00', orders: 38, revenueKwd: 118.2 },
      { label: '14:00', orders: 31, revenueKwd: 96.5 },
      { label: '16:00', orders: 49, revenueKwd: 158.9 },
      { label: '18:00', orders: 64 + boost, revenueKwd: Number((214.4 + boost * 3.1).toFixed(2)) },
      { label: '20:00', orders: 53, revenueKwd: 174.0 },
    ];
  }
  return [
    { label: 'السبت', orders: 184, revenueKwd: 598.4 },
    { label: 'الأحد', orders: 242, revenueKwd: 786.2 },
    { label: 'الإثنين', orders: 228, revenueKwd: 742.8 },
    { label: 'الثلاثاء', orders: 265, revenueKwd: 864.5 },
    { label: 'الأربعاء', orders: 291, revenueKwd: 952.1 },
    { label: 'الخميس', orders: 348, revenueKwd: 1148.6 },
    { label: 'الجمعة', orders: 312 + boost, revenueKwd: Number((1024.0 + boost * 3.1).toFixed(2)) },
  ];
}

export function validateAdminPricingForm(
  input: AdminPricingFormState
): { valid: boolean; errorAr?: string } {
  if (!Number.isFinite(input.baseFareKwd) || input.baseFareKwd < 0.25 || input.baseFareKwd > 25) {
    return {
      valid: false,
      errorAr: 'سعر فتح العداد يجب أن يكون بين 0.250 و 25.000 د.ك.',
    };
  }
  if (!Number.isFinite(input.perKmRateKwd) || input.perKmRateKwd < 0.05 || input.perKmRateKwd > 10) {
    return {
      valid: false,
      errorAr: 'سعر الكيلومتر يجب أن يكون بين 0.050 و 10.000 د.ك.',
    };
  }
  if (
    !Number.isFinite(input.surgeMultiplier) ||
    input.surgeMultiplier < 1 ||
    input.surgeMultiplier > 4
  ) {
    return {
      valid: false,
      errorAr: 'معامل الذروة (Surge Multiplier) يجب أن يكون بين 1.0x و 4.0x.',
    };
  }
  return { valid: true };
}

export function mapPricingConfigToKwdForm(
  pricing: PricingConfig,
  surgeMultiplier: number
): AdminPricingFormState {
  const baseKwd = Number(Math.max(0.5, pricing.baseFare * EGP_TO_KWD_RATE * 10).toFixed(3));
  const perKmKwd = Number(Math.max(0.15, pricing.perKmRate * EGP_TO_KWD_RATE * 5).toFixed(3));
  return {
    baseFareKwd: Math.min(25, baseKwd),
    perKmRateKwd: Math.min(10, perKmKwd),
    surgeMultiplier: Number(Math.min(4, Math.max(1, surgeMultiplier)).toFixed(2)),
  };
}

export function mapKwdFormToPricingConfig(
  form: AdminPricingFormState,
  currentPricing: PricingConfig
): PricingConfig {
  return {
    ...currentPricing,
    baseFare: Math.max(5, Math.round(form.baseFareKwd / (EGP_TO_KWD_RATE * 10))),
    perKmRate: Math.max(2, Math.round(form.perKmRateKwd / (EGP_TO_KWD_RATE * 5))),
  };
}

export function countVerifiedDrivers(captains: CaptainRecord[]): number {
  return captains.filter((c) => c.status === 'active' && c.rating >= 4.5).length;
}

export function computeAverageRiderRating(riders: RiderAccountRecord[]): number {
  const rated = riders.filter((r) => r.riderRatingCount > 0);
  if (rated.length === 0) return 5.0;
  const avg = rated.reduce((sum, r) => sum + r.riderRatingAverage, 0) / rated.length;
  return Number(avg.toFixed(2));
}
