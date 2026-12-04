import type { FleetVehiclePin } from '../types.ts';
import type {
  ActiveRideStage,
  PaymentMethodId,
  PricingConfig,
  RideTier,
  StudioLanguage,
} from '../types/tawseela.ts';
import type { LatLngPoint } from '../utils/tawseela.ts';
import { readAdminSession } from '../utils/adminAuth.ts';
import { resolveApiBaseUrl } from './api.ts';

export interface ServerRideDto {
  id: string;
  code: string;
  countryCode: string;
  riderId: string;
  riderName: string;
  pickup: string;
  destination: string;
  pickupCoords: LatLngPoint;
  destCoords: LatLngPoint;
  tier: RideTier;
  paymentMethod: PaymentMethodId;
  driverId: string;
  driverName: string;
  driverNameEn: string;
  driverRating: number;
  vehicleModel: string;
  vehicleModelEn: string;
  vehiclePlate: string;
  distanceKm: number;
  distanceUnit: 'km' | 'mi';
  durationMinutes: number;
  etaMinutes: number;
  baseFareAmount: number;
  subtotalAmount: number;
  taxAmount: number;
  commissionAmount: number;
  promoCode?: string;
  promoDiscountAmount: number;
  surgeMultiplier: number;
  fareAmount: number;
  currency: string;
  stage: ActiveRideStage | 'cancelled';
  pinCode: string;
  pinVerified: boolean;
  driverLat: number;
  driverLng: number;
  driverBearing: number;
  userRating?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CountryServiceConfigDto {
  countryCode: string;
  zoneName: string;
  currency: string;
  distanceUnit: 'km' | 'mi';
  baseFare: number;
  perDistanceUnitRate: number;
  perMinuteRate: number;
  minimumFare: number;
  standardMultiplier: number;
  comfortMultiplier: number;
  flashMultiplier: number;
  taxRate: number;
  commissionRate: number;
  surgeMultiplier: number;
  isFallback?: boolean;
  updatedAtUtc: string;
}

export interface PaymentGatewaySummaryDto {
  id: string;
  displayNameEn: string;
  displayNameAr: string;
  isGlobalDefault: boolean;
  methods: Array<{
    id: string;
    gatewayId: string;
    labelEn: string;
    labelAr: string;
    type: string;
    global: boolean;
  }>;
}

export interface KycSubmissionDto {
  id: string;
  captainUid: string;
  captainName: string;
  phone: string;
  nationalIdNumber: string;
  driverLicenseNumber: string;
  vehicleRegistrationNumber: string;
  vehicleModel: string;
  vehiclePlate: string;
  criminalRecordVerified: boolean;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  submittedAt: string;
  updatedAt: string;
}

export interface SosAlertDto {
  id: string;
  rideId: string;
  reporterName: string;
  driverName: string;
  vehiclePlate: string;
  pickup: string;
  destination: string;
  reason: string;
  lat: number;
  lng: number;
  status: 'open' | 'resolved';
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiAssistantReplyDto {
  reply: string;
  source: 'gemini' | 'fallback';
  model: string;
  timestamp: string;
}

function getLocalApiUrl(path: string): string {
  const base = resolveApiBaseUrl();
  const cleanPath = path.replace(/^\/+/, '');
  return `${base}/${cleanPath}`;
}

async function fetchJson<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 5000
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const session = readAdminSession();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (init.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (session?.token && !headers.Authorization) {
      headers.Authorization = `Bearer ${session.token}`;
    }

    const res = await fetch(getLocalApiUrl(path), {
      ...init,
      headers,
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    const json = contentType.includes('application/json')
      ? ((await res.json()) as Record<string, unknown>)
      : null;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof json?.error === 'string' ? json.error : `HTTP ${res.status}`,
      };
    }

    return { ok: true, data: json as T };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network unavailable',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export const platformApi = {
  // Rides & Atomic Matching
  createRide: (payload: {
    idempotencyKey: string;
    countryCode?: string;
    riderId?: string;
    riderName: string;
    pickup: string;
    destination: string;
    pickupCoords?: LatLngPoint;
    destCoords?: LatLngPoint;
    distanceKm?: number;
    durationMinutes?: number;
    tier: RideTier;
    paymentMethod: PaymentMethodId;
    lang: StudioLanguage;
    promoCode?: string;
  }) =>
    fetchJson<{ ride: ServerRideDto; deduplicated?: boolean }>('rides', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Global Country Configs & Payment Gateways
  getCountryConfig: (countryCode: string) =>
    fetchJson<{ config: CountryServiceConfigDto }>(
      `geo/config/${encodeURIComponent(countryCode || 'GLOBAL')}`
    ),

  listCountryConfigs: () =>
    fetchJson<{ configs: CountryServiceConfigDto[] }>('geo/configs'),

  getPaymentMethods: (countryCode: string, currency: string) =>
    fetchJson<{
      countryCode: string;
      currency: string;
      defaultGateway: string;
      gateways: PaymentGatewaySummaryDto[];
      methods: PaymentGatewaySummaryDto['methods'];
    }>(
      `payments/methods?countryCode=${encodeURIComponent(countryCode)}&currency=${encodeURIComponent(currency)}`
    ),

  createPaymentIntent: (payload: {
    rideId: string;
    amount: number;
    currency: string;
    countryCode: string;
    gatewayId?: string;
    methodId: string;
  }) =>
    fetchJson<{ intent: { intentId: string; status: string; gatewayId: string } }>(
      'payments/intent',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  advanceRideStage: (rideId: string, stage: ActiveRideStage, pin?: string) =>
    fetchJson<{ ride: ServerRideDto }>(`rides/${encodeURIComponent(rideId)}/stage`, {
      method: 'POST',
      body: JSON.stringify({ stage, pin }),
    }),

  verifyRidePin: (rideId: string, pin: string) =>
    fetchJson<{ ride: ServerRideDto; verified: boolean }>(
      `rides/${encodeURIComponent(rideId)}/verify-pin`,
      {
        method: 'POST',
        body: JSON.stringify({ pin }),
      }
    ),

  rateRide: (rideId: string, rating: number) =>
    fetchJson<{ ride: ServerRideDto }>(`rides/${encodeURIComponent(rideId)}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    }),

  cancelRide: (rideId: string) =>
    fetchJson<{ ride: ServerRideDto }>(`rides/${encodeURIComponent(rideId)}/cancel`, {
      method: 'POST',
    }),

  // Live Fleet & Pricing
  getLiveFleet: () => fetchJson<FleetVehiclePin[]>('fleet/live'),

  getPricing: () =>
    fetchJson<{ pricing: PricingConfig; surgeMultiplier: number }>('pricing'),

  savePricing: (pricing: PricingConfig, surgeMultiplier: number) =>
    fetchJson<{ pricing: PricingConfig; surgeMultiplier: number }>('admin/pricing', {
      method: 'PUT',
      body: JSON.stringify({ pricing, surgeMultiplier }),
    }),

  // Server-only Gemini AI Assistant
  askAiAssistant: (payload: {
    message: string;
    lang: StudioLanguage;
    context?: { role?: string; activeRideId?: string; pickup?: string; destination?: string };
  }) =>
    fetchJson<AiAssistantReplyDto>(
      'ai/assistant',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      12000
    ),

  // Driver KYC Review
  submitKyc: (payload: {
    captainUid: string;
    captainName: string;
    phone: string;
    nationalIdNumber: string;
    driverLicenseNumber: string;
    vehicleRegistrationNumber: string;
    vehicleModel: string;
    vehiclePlate: string;
    criminalRecordVerified: boolean;
  }) =>
    fetchJson<{ kyc: KycSubmissionDto }>('kyc/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCaptainKyc: (captainUid: string) =>
    fetchJson<{ kyc: KycSubmissionDto }>(`kyc/${encodeURIComponent(captainUid)}`),

  listAdminKyc: () => fetchJson<{ items: KycSubmissionDto[] }>('admin/kyc'),

  reviewKyc: (id: string, status: 'approved' | 'rejected' | 'pending', reviewNote: string) =>
    fetchJson<{ kyc: KycSubmissionDto }>(`admin/kyc/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewNote }),
    }),

  // Emergency SOS Alerts
  triggerSos: (payload: {
    rideId: string;
    reporterName: string;
    driverName: string;
    vehiclePlate: string;
    pickup: string;
    destination: string;
    reason?: string;
    lat?: number;
    lng?: number;
  }) =>
    fetchJson<{ alert: SosAlertDto }>('sos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listAdminSos: () => fetchJson<{ alerts: SosAlertDto[] }>('admin/sos'),

  resolveSos: (id: string, resolutionNote?: string) =>
    fetchJson<{ alert: SosAlertDto }>(`admin/sos/${encodeURIComponent(id)}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolutionNote }),
    }),
};
