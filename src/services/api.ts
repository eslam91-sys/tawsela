/**
 * Unified Tawwseela REST & WebSocket API Layer (NestJS + PostgreSQL Ready)
 * ------------------------------------------------------------------------
 * - Reads backend URL from `import.meta.env.VITE_API_URL` and WebSocket URL
 *   from `import.meta.env.VITE_WS_URL`.
 * - Enforces strict URL protocol validation, request timeouts (`AbortController`),
 *   and `Authorization: Bearer` header injection when an admin session is active.
 * - Falls back seamlessly to realistic deterministic Mock Data whenever the
 *   external NestJS server is unreachable (preview / offline mode).
 */

import {
  AppPlatform,
  DisputeSeverity,
  DisputeStatus,
  EgyptianPaymentGateway,
  FleetVehicleStatus,
  NotificationAudience,
  PayoutStatus,
  PromoType,
  QuestStatus,
  type ApiResponse,
  type AppReleaseConfig,
  type BroadcastNotificationRecord,
  type CaptainQuestRecord,
  type DisputeTicketRecord,
  type EgyptianPaymentTransaction,
  type FleetVehiclePin,
  type NestApiConfig,
  type PricingConfig,
  type PromoCodeRecord,
} from '../types.ts';
import { readAdminSession } from '../utils/adminAuth.ts';

export const DEFAULT_VITE_API_URL = '/api';
export const DEFAULT_VITE_WS_URL = '/fleet';
export const DEFAULT_REQUEST_TIMEOUT_MS = 3500;

/**
 * Reads `import.meta.env` safely in both Vite browser bundles and Node `tsx --test`.
 */
function readViteEnv(
  key: 'VITE_API_URL' | 'VITE_SOCKET_URL' | 'VITE_WS_URL'
): string | undefined {
  try {
    const metaEnv = (
      import.meta as ImportMeta & { env?: Record<string, string | undefined> }
    )?.env;
    const value = metaEnv?.[key];
    return typeof value === 'string' && value.trim().length > 0
      ? value.trim()
      : undefined;
  } catch {
    return undefined;
  }
}

function getRuntimeOriginFallback(suffix: string, websocket = false): string {
  if (typeof window !== 'undefined' && window.location?.host) {
    if (websocket) {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${window.location.host}${suffix}`;
    }
    return `${window.location.origin}${suffix}`;
  }
  return suffix;
}

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '[::1]';
}

function shouldRejectLoopbackInProduction(parsedHostname: string): boolean {
  if (!isLoopbackHost(parsedHostname)) return false;
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  return !isLoopbackHost(window.location.hostname);
}

/**
 * Validates and normalizes HTTP(S) base URLs, blocking unsafe protocols
 * (`javascript:`, `data:`, `file:`), trailing slashes, and stale loopback URLs
 * when deployed on a public production domain.
 */
export function resolveApiBaseUrl(overrideUrl?: string): string {
  const fallback = getRuntimeOriginFallback(DEFAULT_VITE_API_URL, false);
  const candidate = (overrideUrl ?? readViteEnv('VITE_API_URL') ?? '').trim();
  if (!candidate) return fallback;
  if (candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate.replace(/\/+$/, '') || DEFAULT_VITE_API_URL;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fallback;
    }
    if (shouldRejectLoopbackInProduction(parsed.hostname)) {
      return fallback;
    }
    return candidate.replace(/\/+$/, '');
  } catch {
    return fallback;
  }
}

/**
 * Validates and normalizes WebSocket/Socket.IO endpoint URLs (`http/https/ws/wss`).
 * Supports both `VITE_SOCKET_URL` and `VITE_WS_URL` and automatically falls back
 * to the live origin when a stale localhost URL is present on a public domain.
 */
export function resolveWsBaseUrl(overrideUrl?: string): string {
  const fallback = getRuntimeOriginFallback(DEFAULT_VITE_WS_URL, true);
  const candidate = (
    overrideUrl ??
    readViteEnv('VITE_SOCKET_URL') ??
    readViteEnv('VITE_WS_URL') ??
    ''
  ).trim();
  if (!candidate) return fallback;
  if (candidate.startsWith('/') && !candidate.startsWith('//')) {
    return getRuntimeOriginFallback(candidate.replace(/\/+$/, ''), true);
  }
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol !== 'http:' &&
      parsed.protocol !== 'https:' &&
      parsed.protocol !== 'ws:' &&
      parsed.protocol !== 'wss:'
    ) {
      return fallback;
    }
    if (shouldRejectLoopbackInProduction(parsed.hostname)) {
      return fallback;
    }
    return candidate.replace(/\/+$/, '');
  } catch {
    return fallback;
  }
}

/**
 * Builds a production-safe WebSocket URL for a specific server path
 * (e.g., `/ws/safety-audio`, `/ws/support-chat`).
 */
export function resolveSocketEndpointUrl(
  pathSuffix: string,
  overrideUrl?: string
): string {
  const normalizedSuffix = pathSuffix.startsWith('/')
    ? pathSuffix
    : `/${pathSuffix}`;
  const candidate = (
    overrideUrl ??
    readViteEnv('VITE_SOCKET_URL') ??
    readViteEnv('VITE_WS_URL') ??
    ''
  ).trim();
  if (candidate) {
    try {
      const originBase =
        typeof window !== 'undefined' && window.location?.origin
          ? window.location.origin
          : 'http://localhost';
      const parsed = new URL(candidate, originBase);
      if (
        (parsed.protocol === 'http:' ||
          parsed.protocol === 'https:' ||
          parsed.protocol === 'ws:' ||
          parsed.protocol === 'wss:') &&
        !shouldRejectLoopbackInProduction(parsed.hostname)
      ) {
        const wsProto =
          parsed.protocol === 'https:' || parsed.protocol === 'wss:'
            ? 'wss:'
            : 'ws:';
        return `${wsProto}//${parsed.host}${normalizedSuffix}`;
      }
    } catch {
      // Fall through to current origin
    }
  }
  return getRuntimeOriginFallback(normalizedSuffix, true);
}

export function getNestApiConfig(): NestApiConfig {
  return {
    apiUrl: resolveApiBaseUrl(),
    wsUrl: resolveWsBaseUrl(),
    timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
  };
}

/**
 * Normalizes a relative endpoint path so untrusted paths cannot override host/origin.
 */
export function buildSafeEndpointUrl(baseUrl: string, endpointPath: string): string {
  const cleanBase = resolveApiBaseUrl(baseUrl);
  const sanitizedPath = endpointPath
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/+/, '');
  return `${cleanBase}/${sanitizedPath}`;
}

export interface ApiRequestOptions<T> {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  fallback: () => T;
  timeoutMs?: number;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  /** Skip network call when explicitly running in offline mock mode */
  skipNetwork?: boolean;
}

/**
 * Executes a typed HTTP request against NestJS with automatic timeout,
 * Bearer auth header injection, JSON validation, and deterministic fallback.
 */
export async function apiRequest<T>(
  endpointPath: string,
  options: ApiRequestOptions<T>
): Promise<ApiResponse<T>> {
  const {
    method = 'GET',
    body,
    fallback,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    baseUrl,
    fetchImpl = typeof fetch === 'function' ? fetch : undefined,
    skipNetwork = false,
  } = options;

  const nowIso = new Date().toISOString();

  if (skipNetwork || !fetchImpl) {
    return {
      data: fallback(),
      source: 'fallback',
      statusCode: 200,
      timestamp: nowIso,
    };
  }

  // Only attempt live network call if `VITE_API_URL` is explicitly configured
  // or a custom `baseUrl` / `fetchImpl` is injected for external NestJS integration.
  const configuredEnvUrl = readViteEnv('VITE_API_URL');
  const shouldAttemptNetwork = Boolean(baseUrl || configuredEnvUrl);
  if (!shouldAttemptNetwork) {
    return {
      data: fallback(),
      source: 'fallback',
      statusCode: 200,
      timestamp: nowIso,
    };
  }

  const targetUrl = buildSafeEndpointUrl(baseUrl ?? configuredEnvUrl ?? DEFAULT_VITE_API_URL, endpointPath);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(250, timeoutMs));

  try {
    const session = readAdminSession();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Requested-With': 'TawwseelaWeb',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (session?.token) {
      headers['Authorization'] = `Bearer ${session.token}`;
    }

    const res = await fetchImpl(targetUrl, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        data: fallback(),
        source: 'fallback',
        statusCode: res.status,
        timestamp: nowIso,
        error: `HTTP ${res.status}`,
      };
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return {
        data: fallback(),
        source: 'fallback',
        statusCode: res.status,
        timestamp: nowIso,
        error: 'Non-JSON response from API',
      };
    }

    const payload = (await res.json()) as T;
    return {
      data: payload,
      source: 'api',
      statusCode: res.status,
      timestamp: nowIso,
    };
  } catch (err) {
    return {
      data: fallback(),
      source: 'fallback',
      statusCode: 0,
      timestamp: nowIso,
      error: err instanceof Error ? err.message : 'Network unreachable',
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Deterministic Fallback Mock Datasets (used seamlessly when NestJS is offline)
// ---------------------------------------------------------------------------

export const MOCK_FLEET_VEHICLES: readonly FleetVehiclePin[] = [
  {
    id: 'veh-101',
    driverId: 'cap-1',
    driverName: 'كريم المنصوري',
    vehicleModel: 'هيونداي إلنترا 2024',
    plate: 'س ط ن 4821',
    zone: 'السالمية · شارع الخليج',
    status: FleetVehicleStatus.ON_TRIP,
    xPct: 68,
    yPct: 36,
    lat: 29.3375,
    lng: 48.0758,
    headingDeg: 42,
    speedKmh: 54,
    rating: 4.92,
    activeRideCode: 'TW-9041',
    lastPingLabel: 'منذ 3 ثوانٍ',
  },
  {
    id: 'veh-102',
    driverId: 'cap-2',
    driverName: 'طارق النجار',
    vehicleModel: 'تويوتا كامري 2023',
    plate: 'أ ح د 3507',
    zone: 'مدينة الكويت · شرق',
    status: FleetVehicleStatus.EN_ROUTE_PICKUP,
    xPct: 38,
    yPct: 28,
    lat: 29.3759,
    lng: 47.9774,
    headingDeg: 118,
    speedKmh: 38,
    rating: 4.86,
    activeRideCode: 'TW-9040',
    lastPingLabel: 'منذ 5 ثوانٍ',
  },
  {
    id: 'veh-103',
    driverId: 'cap-3',
    driverName: 'ياسر عبد الرحمن',
    vehicleModel: 'كيا سيراتو 2024',
    plate: 'ق و م 9130',
    zone: 'حولي · مجمع 360',
    status: FleetVehicleStatus.AVAILABLE,
    xPct: 52,
    yPct: 58,
    lat: 29.3328,
    lng: 48.0286,
    headingDeg: 270,
    speedKmh: 0,
    rating: 4.81,
    lastPingLabel: 'منذ 2 ثانية',
  },
  {
    id: 'veh-104',
    driverId: 'cap-4',
    driverName: 'عمر الهاشمي',
    vehicleModel: 'نيسان صني 2024',
    plate: 'م ن ر 2194',
    zone: 'مطار الكويت · مبنى T4',
    status: FleetVehicleStatus.SURGE_ZONE,
    xPct: 24,
    yPct: 72,
    lat: 29.2267,
    lng: 47.9689,
    headingDeg: 15,
    speedKmh: 22,
    rating: 4.95,
    lastPingLabel: 'منذ 4 ثوانٍ',
  },
  {
    id: 'veh-105',
    driverId: 'cap-5',
    driverName: 'خالد العتيبي',
    vehicleModel: 'ميتسوبيشي أتراج 2023',
    plate: 'د ك ل 6612',
    zone: 'الفروانية · الغزالي',
    status: FleetVehicleStatus.AVAILABLE,
    xPct: 76,
    yPct: 68,
    lat: 29.2775,
    lng: 47.9586,
    headingDeg: 195,
    speedKmh: 12,
    rating: 4.78,
    lastPingLabel: 'منذ 6 ثوانٍ',
  },
  {
    id: 'veh-106',
    driverId: 'cap-6',
    driverName: 'حسام الدين علي',
    vehicleModel: 'شيفروليه أوبترا 2022',
    plate: 'ر ص ع 1140',
    zone: 'الجابرية · قطعة 4',
    status: FleetVehicleStatus.OFFLINE,
    xPct: 45,
    yPct: 79,
    lat: 29.3189,
    lng: 48.0332,
    headingDeg: 90,
    speedKmh: 0,
    rating: 4.7,
    lastPingLabel: 'غير متصل · منذ 18 د',
  },
];

export const MOCK_EGYPTIAN_PAYMENTS: readonly EgyptianPaymentTransaction[] = [
  {
    id: 'pay-eg-501',
    referenceCode: 'VF-88412',
    beneficiaryName: 'كريم المنصوري',
    accountType: 'captain',
    walletNumber: '01098421105',
    gateway: EgyptianPaymentGateway.VODAFONE_CASH,
    amountEgp: 4250,
    amountKwd: 26.85,
    status: PayoutStatus.PENDING,
    requestedAt: 'اليوم · 12:15 م',
    note: 'تسوية أرباح الأسبوع 48',
  },
  {
    id: 'pay-eg-502',
    referenceCode: 'IP-77304',
    beneficiaryName: 'عمر الهاشمي',
    accountType: 'captain',
    walletNumber: 'omar.hashimi@instapay',
    gateway: EgyptianPaymentGateway.INSTAPAY,
    amountEgp: 6800,
    amountKwd: 42.95,
    status: PayoutStatus.PENDING,
    requestedAt: 'اليوم · 11:48 ص',
    note: 'تحويل فوري لحساب الكابتن البنكي',
  },
  {
    id: 'pay-eg-503',
    referenceCode: 'FW-65910',
    beneficiaryName: 'ياسر عبد الرحمن',
    accountType: 'captain',
    walletNumber: '982041182',
    gateway: EgyptianPaymentGateway.FAWRY,
    amountEgp: 1950,
    amountKwd: 12.32,
    status: PayoutStatus.APPROVED,
    requestedAt: 'اليوم · 09:20 ص',
    note: 'شحن رصيد عمولة الكابتن عبر فوري',
  },
  {
    id: 'pay-eg-504',
    referenceCode: 'MZ-54188',
    beneficiaryName: 'سارة العتيبي',
    accountType: 'rider',
    walletNumber: '5078 **** **** 4419',
    gateway: EgyptianPaymentGateway.MEEZA,
    amountEgp: 620,
    amountKwd: 3.92,
    status: PayoutStatus.APPROVED,
    requestedAt: 'أمس · 07:45 م',
    note: 'شحن محفظة العميل ببطاقة ميزة',
  },
  {
    id: 'pay-eg-505',
    referenceCode: 'VF-53092',
    beneficiaryName: 'حسام الدين علي',
    accountType: 'captain',
    walletNumber: '01011294830',
    gateway: EgyptianPaymentGateway.VODAFONE_CASH,
    amountEgp: 3100,
    amountKwd: 19.58,
    status: PayoutStatus.REJECTED,
    requestedAt: 'أمس · 05:10 م',
    note: 'رقم المحفظة غير مطابق لاسم الكابتن المسجّل',
  },
];

export const MOCK_PROMO_CODES: readonly PromoCodeRecord[] = [
  {
    id: 'promo-1',
    code: 'TAWWSEELA25',
    title: 'خصم 25% على رحلات الصباح',
    type: PromoType.PERCENTAGE,
    discountValue: 25,
    maxDiscountLabel: 'بحد أقصى 60 ج.م / 1.500 KWD',
    usageCount: 342,
    usageLimit: 500,
    active: true,
    expiresAt: '2026-12-31',
  },
  {
    id: 'promo-2',
    code: 'AIRPORT50',
    title: 'خصم ثابت على توصيلات المطار',
    type: PromoType.FIXED_EGP,
    discountValue: 50,
    maxDiscountLabel: '50 ج.م لرحلات المطار',
    usageCount: 184,
    usageLimit: 300,
    active: true,
    expiresAt: '2026-12-25',
  },
  {
    id: 'promo-3',
    code: 'WELCOME100',
    title: 'ترحيب العملاء الجدد (أول 3 رحلات)',
    type: PromoType.FIXED_KWD,
    discountValue: 1.5,
    maxDiscountLabel: '1.500 KWD للرحلة الأولى',
    usageCount: 495,
    usageLimit: 500,
    active: false,
    expiresAt: '2026-12-15',
  },
];

export const MOCK_CAPTAIN_QUESTS: readonly CaptainQuestRecord[] = [
  {
    id: 'quest-1',
    title: 'تحدي ذروة المساء (15 رحلة)',
    targetTrips: 15,
    rewardEgp: 450,
    enrolledDrivers: 128,
    completedDrivers: 74,
    status: QuestStatus.ACTIVE,
    windowLabel: 'الخميس – السبت · 4 م – 11 م',
  },
  {
    id: 'quest-2',
    title: 'كابتن التقييم الذهبي (30 رحلة بتقييم 4.9+)',
    targetTrips: 30,
    rewardEgp: 1200,
    enrolledDrivers: 86,
    completedDrivers: 31,
    status: QuestStatus.ACTIVE,
    windowLabel: 'أسبوعي · ينتهي الأحد',
  },
  {
    id: 'quest-3',
    title: 'بونص رحلات المطار الصباحية',
    targetTrips: 8,
    rewardEgp: 350,
    enrolledDrivers: 54,
    completedDrivers: 0,
    status: QuestStatus.SCHEDULED,
    windowLabel: 'يبدأ الإثنين · 5 ص – 10 ص',
  },
];

export const MOCK_DISPUTES: readonly DisputeTicketRecord[] = [
  {
    id: 'dsp-1',
    code: 'DSP-4021',
    rideCode: 'TW-9038',
    reporterName: 'عبدالله العنزي',
    reporterRole: 'rider',
    counterpartName: 'كريم المنصوري',
    category: 'مراجعة أجرة ومسار',
    summary: 'العميل يطلب مراجعة فرق الأجرة بسبب تحويل مروري إضافي على طريق الغزالي.',
    requestedRefundEgp: 85,
    severity: DisputeSeverity.HIGH,
    status: DisputeStatus.OPEN,
    createdAt: 'منذ 18 دقيقة',
  },
  {
    id: 'dsp-2',
    code: 'DSP-4020',
    rideCode: 'TW-9037',
    reporterName: 'طارق النجار',
    reporterRole: 'captain',
    counterpartName: 'مريم الخالدي',
    category: 'رسوم إلغاء متأخر',
    summary: 'الكابتن وصل لنقطة الالتقاء وانتظر 8 دقائق قبل قيام العميل بإلغاء الرحلة.',
    requestedRefundEgp: 35,
    severity: DisputeSeverity.MEDIUM,
    status: DisputeStatus.INVESTIGATING,
    createdAt: 'منذ ساعة',
  },
  {
    id: 'dsp-3',
    code: 'DSP-4019',
    rideCode: 'TW-9039',
    reporterName: 'نورة الدوسري',
    reporterRole: 'rider',
    counterpartName: 'ياسر عبد الرحمن',
    category: 'مفقودات داخل السيارة',
    summary: 'تم التواصل مع الكابتن وتسليم الحقيبة الصغيرة للعميلة بنجاح وتأكيد الاستلام.',
    requestedRefundEgp: 0,
    severity: DisputeSeverity.LOW,
    status: DisputeStatus.RESOLVED,
    createdAt: 'اليوم · 10:15 ص',
    resolutionNote: 'تم التنسيق الهاتفي واسترجاع المفقودات وإغلاق التذكرة بتقييم 5/5.',
  },
];

export const MOCK_NOTIFICATIONS: readonly BroadcastNotificationRecord[] = [
  {
    id: 'ntf-1',
    title: 'ذروة المساء مفعّلة في السالمية وحولي',
    body: 'انطلق الآن واستفد من معامل ذروة 1.35x ومكافأة 450 ج.م عند إتمام 15 رحلة.',
    audience: NotificationAudience.DRIVERS,
    channel: 'push',
    sentAt: 'اليوم · 01:05 م',
    deliveredCount: 1420,
  },
  {
    id: 'ntf-2',
    title: 'خصم 25% بكود TAWWSEELA25',
    body: 'احجز مشوارك الصباحي الآن واستمتع بخصم فوري على كافة فئات توصيلة.',
    audience: NotificationAudience.RIDERS,
    channel: 'push',
    sentAt: 'أمس · 09:00 ص',
    deliveredCount: 8940,
  },
];

export const MOCK_APP_RELEASES: readonly AppReleaseConfig[] = [
  {
    platform: AppPlatform.ANDROID,
    latestVersion: '2.4.0',
    minSupportedVersion: '2.2.0',
    forceUpdate: false,
    maintenanceMode: false,
    releaseNotes: 'تحسين دقة تتبع السيارة 60fps وتحديث الدفع عبر InstaPay وفودافون كاش.',
    updatedAt: '2026-12-01',
  },
  {
    platform: AppPlatform.IOS,
    latestVersion: '2.4.0',
    minSupportedVersion: '2.1.5',
    forceUpdate: false,
    maintenanceMode: false,
    releaseNotes: 'تحديث استقرار الخريطة وإشعارات وصول الكابتن الفورية.',
    updatedAt: '2026-12-01',
  },
];

// ---------------------------------------------------------------------------
// Domain API Services (Plug-and-Play with NestJS Controllers)
// ---------------------------------------------------------------------------

export const fleetApi = {
  getLiveVehicles: () =>
    apiRequest<FleetVehiclePin[]>('/fleet/live', {
      fallback: () => MOCK_FLEET_VEHICLES.map((v) => ({ ...v })),
    }),
};

export const paymentsApi = {
  listTransactions: () =>
    apiRequest<EgyptianPaymentTransaction[]>('/payments/egypt', {
      fallback: () => MOCK_EGYPTIAN_PAYMENTS.map((p) => ({ ...p })),
    }),
  updatePayoutStatus: (transactionId: string, status: PayoutStatus) =>
    apiRequest<{ id: string; status: PayoutStatus }>(`/payments/egypt/${encodeURIComponent(transactionId)}/status`, {
      method: 'PATCH',
      body: { status },
      fallback: () => ({ id: transactionId, status }),
    }),
};

export const promosApi = {
  listPromos: () =>
    apiRequest<PromoCodeRecord[]>('/marketing/promos', {
      fallback: () => MOCK_PROMO_CODES.map((p) => ({ ...p })),
    }),
  createPromo: (promo: PromoCodeRecord) =>
    apiRequest<PromoCodeRecord>('/marketing/promos', {
      method: 'POST',
      body: promo,
      fallback: () => ({ ...promo }),
    }),
  togglePromo: (promoId: string, active: boolean) =>
    apiRequest<{ id: string; active: boolean }>(`/marketing/promos/${encodeURIComponent(promoId)}`, {
      method: 'PATCH',
      body: { active },
      fallback: () => ({ id: promoId, active }),
    }),
  listQuests: () =>
    apiRequest<CaptainQuestRecord[]>('/marketing/quests', {
      fallback: () => MOCK_CAPTAIN_QUESTS.map((q) => ({ ...q })),
    }),
};

export const disputesApi = {
  listTickets: () =>
    apiRequest<DisputeTicketRecord[]>('/support/disputes', {
      fallback: () => MOCK_DISPUTES.map((d) => ({ ...d })),
    }),
  updateTicketStatus: (
    ticketId: string,
    status: DisputeStatus,
    resolutionNote?: string
  ) =>
    apiRequest<{ id: string; status: DisputeStatus; resolutionNote?: string }>(
      `/support/disputes/${encodeURIComponent(ticketId)}`,
      {
        method: 'PATCH',
        body: { status, resolutionNote },
        fallback: () => ({ id: ticketId, status, resolutionNote }),
      }
    ),
};

export const notificationsApi = {
  listHistory: () =>
    apiRequest<BroadcastNotificationRecord[]>('/notifications/broadcasts', {
      fallback: () => MOCK_NOTIFICATIONS.map((n) => ({ ...n })),
    }),
  sendBroadcast: (payload: Omit<BroadcastNotificationRecord, 'id' | 'sentAt' | 'deliveredCount'>) =>
    apiRequest<BroadcastNotificationRecord>('/notifications/broadcasts', {
      method: 'POST',
      body: payload,
      fallback: () => ({
        ...payload,
        id: `ntf-${Date.now()}`,
        sentAt: 'الآن',
        deliveredCount:
          payload.audience === NotificationAudience.ALL
            ? 10360
            : payload.audience === NotificationAudience.RIDERS
            ? 8940
            : payload.audience === NotificationAudience.DRIVERS
            ? 1420
            : 640,
      }),
    }),
  getReleases: () =>
    apiRequest<AppReleaseConfig[]>('/system/releases', {
      fallback: () => MOCK_APP_RELEASES.map((r) => ({ ...r })),
    }),
  updateRelease: (release: AppReleaseConfig) =>
    apiRequest<AppReleaseConfig>(`/system/releases/${encodeURIComponent(release.platform)}`, {
      method: 'PUT',
      body: release,
      fallback: () => ({ ...release, updatedAt: new Date().toISOString().slice(0, 10) }),
    }),
};

export const pricingApi = {
  savePricing: (pricing: PricingConfig, surgeMultiplier: number) =>
    apiRequest<{ pricing: PricingConfig; surgeMultiplier: number }>('/admin/pricing', {
      method: 'PUT',
      body: { pricing, surgeMultiplier },
      fallback: () => ({ pricing, surgeMultiplier }),
    }),
};
