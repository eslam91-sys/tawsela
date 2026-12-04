import crypto from 'node:crypto';
import type express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  FleetVehicleStatus,
  type FleetVehiclePin,
} from '../src/types.ts';
import type {
  ActiveRideStage,
  PaymentMethodId,
  PricingConfig,
  RideTier,
  StudioLanguage,
} from '../src/types/tawseela.ts';
import {
  inferCountryCodeFromCoords,
  type DistanceUnit,
} from '../src/utils/countries.ts';
import {
  createCountryConfigHub,
  type CountryConfigHub,
  type CountryServiceConfig,
} from './countryConfigHub.ts';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ServerFleetCaptain extends FleetVehiclePin {
  driverNameEn: string;
  vehicleModelEn: string;
  activeRideId?: string;
  lastPingAt: number;
  waypoints: GeoPoint[];
  waypointIndex: number;
}

export interface ServerRideRecord {
  id: string;
  code: string;
  riderId: string;
  riderName: string;
  pickup: string;
  destination: string;
  pickupCoords: GeoPoint;
  destCoords: GeoPoint;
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
  distanceUnit: DistanceUnit;
  countryCode: string;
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

export interface ServerPromoRule {
  code: string;
  discountPercent?: number;
  fixedDiscountEgp?: number;
  maxDiscountEgp: number;
  active: boolean;
}

export interface RideDispatchDeps {
  verifyAdminToken: (token: unknown) => boolean;
  extractBearerToken: (authHeader: string | undefined) => string;
  countryConfigHub?: CountryConfigHub;
  tickIntervalMs?: number;
}

const DEFAULT_PRICING: PricingConfig = {
  baseFare: 18,
  perKmRate: 6.2,
  standardMultiplier: 1.0,
  comfortMultiplier: 1.32,
  flashMultiplier: 1.55,
};

const DEFAULT_PROMOS: ServerPromoRule[] = [
  { code: 'TAWSEELA20', discountPercent: 20, maxDiscountEgp: 50, active: true },
  { code: 'TAWWSEELA25', discountPercent: 25, maxDiscountEgp: 60, active: true },
  { code: 'AIRPORT50', fixedDiscountEgp: 50, maxDiscountEgp: 50, active: true },
  { code: 'WELCOME100', discountPercent: 30, maxDiscountEgp: 100, active: true },
];

export const CAIRO_BOUNDS = {
  minLat: 29.95,
  maxLat: 30.16,
  minLng: 31.14,
  maxLng: 31.48,
};

export const CAIRO_DEFAULT_PICKUP: GeoPoint = { lat: 30.0444, lng: 31.2357 }; // Tahrir Square
export const CAIRO_DEFAULT_DEST: GeoPoint = { lat: 30.1219, lng: 31.4056 }; // Cairo Intl Airport T3

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Number((R * c).toFixed(2));
}

export function computeGeographicBearing(from: GeoPoint, to: GeoPoint): number {
  if (
    Math.abs(from.lat - to.lat) < 1e-7 &&
    Math.abs(from.lng - to.lng) < 1e-7
  ) {
    return 0;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.round(((toDeg(Math.atan2(y, x)) % 360) + 360) % 360);
}

export function projectCairoCoordsToPct(pt: GeoPoint): { xPct: number; yPct: number } {
  const xRaw =
    ((pt.lng - CAIRO_BOUNDS.minLng) /
      (CAIRO_BOUNDS.maxLng - CAIRO_BOUNDS.minLng)) *
    80 +
    10;
  const yRaw =
    (1 -
      (pt.lat - CAIRO_BOUNDS.minLat) /
        (CAIRO_BOUNDS.maxLat - CAIRO_BOUNDS.minLat)) *
      76 +
    12;
  return {
    xPct: Number(Math.max(8, Math.min(92, xRaw)).toFixed(1)),
    yPct: Number(Math.max(10, Math.min(90, yRaw)).toFixed(1)),
  };
}

export function calculateServerFare(params: {
  distanceKm: number;
  durationMinutes?: number;
  tier: RideTier;
  lang?: StudioLanguage;
  pricing?: PricingConfig;
  countryConfig?: CountryServiceConfig;
  surgeMultiplier: number;
  promoCode?: string;
  promos?: ServerPromoRule[];
}): {
  countryCode: string;
  distanceKm: number;
  distanceUnit: DistanceUnit;
  durationMinutes: number;
  etaMinutes: number;
  baseFareAmount: number;
  subtotalAmount: number;
  taxAmount: number;
  commissionAmount: number;
  promoDiscountAmount: number;
  appliedPromoCode?: string;
  surgeMultiplier: number;
  fareAmount: number;
  currency: string;
} {
  const safeDistKm = Math.max(0.5, Math.min(500, Number(params.distanceKm) || 6.5));
  const safeDuration = Math.max(
    4,
    Math.round(Number(params.durationMinutes) || safeDistKm * 2.1 + 4)
  );
  const safeSurge = Math.max(1, Math.min(5, Number(params.surgeMultiplier) || 1));

  // Dynamic multi-country mode when countryConfig is provided
  if (params.countryConfig) {
    const cfg = params.countryConfig;
    const distanceInUnit =
      cfg.distanceUnit === 'mi' ? safeDistKm * 0.621371 : safeDistKm;
    const tierMult =
      params.tier === 'flash'
        ? cfg.flashMultiplier
        : params.tier === 'comfort'
        ? cfg.comfortMultiplier
        : cfg.standardMultiplier;

    const effectiveSurge = Math.max(safeSurge, cfg.surgeMultiplier);
    const rawSubtotal = Math.max(
      cfg.minimumFare,
      (cfg.baseFare +
        distanceInUnit * cfg.perDistanceUnitRate +
        safeDuration * cfg.perMinuteRate) *
        tierMult *
        effectiveSurge
    );

    const decimals =
      cfg.currency === 'KWD' || cfg.currency === 'BHD' || cfg.currency === 'OMR' || cfg.currency === 'JOD'
        ? 3
        : 2;
    const roundMoney = (n: number) => Number(n.toFixed(decimals));

    let promoDiscountAmount = 0;
    let appliedPromoCode: string | undefined;
    const normalizedCode = (params.promoCode ?? '').trim().toUpperCase();
    if (normalizedCode) {
      const rule = (params.promos ?? DEFAULT_PROMOS).find(
        (p) => p.active && p.code.toUpperCase() === normalizedCode
      );
      if (rule) {
        const pct = rule.discountPercent ?? 15;
        promoDiscountAmount = roundMoney(
          Math.min(rawSubtotal * 0.5, (rawSubtotal * pct) / 100)
        );
        if (promoDiscountAmount > 0) {
          appliedPromoCode = rule.code;
        }
      }
    }

    const subtotalAfterDiscount = Math.max(
      cfg.minimumFare,
      roundMoney(rawSubtotal - promoDiscountAmount)
    );
    const taxAmount = roundMoney(subtotalAfterDiscount * cfg.taxRate);
    const fareAmount = roundMoney(subtotalAfterDiscount + taxAmount);
    const commissionAmount = roundMoney(subtotalAfterDiscount * cfg.commissionRate);
    const etaMinutes =
      params.tier === 'flash' ? 3 : params.tier === 'comfort' ? 4 : 5;

    return {
      countryCode: cfg.countryCode,
      distanceKm: Number(safeDistKm.toFixed(1)),
      distanceUnit: cfg.distanceUnit,
      durationMinutes: safeDuration,
      etaMinutes,
      baseFareAmount: roundMoney(rawSubtotal),
      subtotalAmount: subtotalAfterDiscount,
      taxAmount,
      commissionAmount,
      promoDiscountAmount,
      appliedPromoCode,
      surgeMultiplier: Number(effectiveSurge.toFixed(2)),
      fareAmount,
      currency: cfg.currency,
    };
  }

  // Legacy pricing calculation (preserves full backwards compatibility)
  const activePricing = params.pricing ?? DEFAULT_PRICING;
  const tierMultiplier: Record<RideTier, number> = {
    standard: activePricing.standardMultiplier,
    comfort: activePricing.comfortMultiplier,
    flash: activePricing.flashMultiplier,
  };
  const mult = tierMultiplier[params.tier] ?? activePricing.standardMultiplier;

  const rawFare = Math.max(
    10,
    Math.round((activePricing.baseFare + safeDistKm * activePricing.perKmRate) * mult * safeSurge)
  );

  let promoDiscountAmount = 0;
  let appliedPromoCode: string | undefined;
  const normalizedCode = (params.promoCode ?? '').trim().toUpperCase();
  if (normalizedCode) {
    const rule = (params.promos ?? DEFAULT_PROMOS).find(
      (p) => p.active && p.code.toUpperCase() === normalizedCode
    );
    if (rule) {
      const computed =
        typeof rule.fixedDiscountEgp === 'number'
          ? rule.fixedDiscountEgp
          : Math.round((rawFare * (rule.discountPercent ?? 0)) / 100);
      promoDiscountAmount = Math.min(rawFare - 10, Math.min(rule.maxDiscountEgp, Math.max(0, computed)));
      if (promoDiscountAmount > 0) {
        appliedPromoCode = rule.code;
      }
    }
  }

  const fareAmount = Math.max(10, rawFare - promoDiscountAmount);
  const etaMinutes =
    params.tier === 'flash' ? 3 : params.tier === 'comfort' ? 4 : 5;

  return {
    countryCode: 'EG',
    distanceKm: Number(safeDistKm.toFixed(1)),
    distanceUnit: 'km',
    durationMinutes: safeDuration,
    etaMinutes,
    baseFareAmount: rawFare,
    subtotalAmount: fareAmount,
    taxAmount: 0,
    commissionAmount: Number((fareAmount * 0.15).toFixed(2)),
    promoDiscountAmount,
    appliedPromoCode,
    surgeMultiplier: Number(safeSurge.toFixed(2)),
    fareAmount,
    currency: params.lang === 'en' ? 'EGP' : 'ج.م',
  };
}

function buildInitialCairoFleet(): ServerFleetCaptain[] {
  const now = Date.now();
  const seeds: Array<{
    id: string;
    driverId: string;
    driverName: string;
    driverNameEn: string;
    vehicleModel: string;
    vehicleModelEn: string;
    plate: string;
    zone: string;
    status: FleetVehicleStatus;
    lat: number;
    lng: number;
    headingDeg: number;
    speedKmh: number;
    rating: number;
    waypoints: GeoPoint[];
  }> = [
    {
      id: 'veh-101',
      driverId: 'cap-1',
      driverName: 'كريم المنصوري',
      driverNameEn: 'Karim El-Mansoury',
      vehicleModel: 'هيونداي إلنترا 2024',
      vehicleModelEn: 'Hyundai Elantra 2024',
      plate: 'س ط ن 4821',
      zone: 'وسط البلد · ميدان التحرير',
      status: FleetVehicleStatus.AVAILABLE,
      lat: 30.0468,
      lng: 31.2369,
      headingDeg: 42,
      speedKmh: 28,
      rating: 4.92,
      waypoints: [
        { lat: 30.0468, lng: 31.2369 },
        { lat: 30.0545, lng: 31.2421 },
        { lat: 30.0602, lng: 31.2328 },
        { lat: 30.0444, lng: 31.2357 },
      ],
    },
    {
      id: 'veh-102',
      driverId: 'cap-2',
      driverName: 'ياسر عبد الرحمن',
      driverNameEn: 'Yasser Abdelrahman',
      vehicleModel: 'كيا سيراتو 2024',
      vehicleModelEn: 'Kia Cerato 2024',
      plate: 'ق و م 9130',
      zone: 'الزمالك · شارع 26 يوليو',
      status: FleetVehicleStatus.AVAILABLE,
      lat: 30.0609,
      lng: 31.2197,
      headingDeg: 118,
      speedKmh: 34,
      rating: 4.86,
      waypoints: [
        { lat: 30.0609, lng: 31.2197 },
        { lat: 30.0642, lng: 31.2248 },
        { lat: 30.0561, lng: 31.2212 },
      ],
    },
    {
      id: 'veh-103',
      driverId: 'cap-3',
      driverName: 'عمر الهاشمي',
      driverNameEn: 'Omar Al-Hashimi',
      vehicleModel: 'تويوتا كورولا 2024',
      vehicleModelEn: 'Toyota Corolla 2024',
      plate: 'أ ج د 3507',
      zone: 'المعادي · شارع 9',
      status: FleetVehicleStatus.AVAILABLE,
      lat: 29.9602,
      lng: 31.2569,
      headingDeg: 15,
      speedKmh: 24,
      rating: 4.95,
      waypoints: [
        { lat: 29.9602, lng: 31.2569 },
        { lat: 29.9721, lng: 31.2615 },
        { lat: 29.9665, lng: 31.2498 },
      ],
    },
    {
      id: 'veh-104',
      driverId: 'cap-5',
      driverName: 'طارق النجار',
      driverNameEn: 'Tarek El-Naggar',
      vehicleModel: 'نيسان صني 2024',
      vehicleModelEn: 'Nissan Sunny 2024',
      plate: 'م ن ر 2194',
      zone: 'مدينة نصر · سيتي ستارز',
      status: FleetVehicleStatus.AVAILABLE,
      lat: 30.0729,
      lng: 31.3458,
      headingDeg: 270,
      speedKmh: 36,
      rating: 4.84,
      waypoints: [
        { lat: 30.0729, lng: 31.3458 },
        { lat: 30.0825, lng: 31.3355 },
        { lat: 30.0684, lng: 31.3292 },
      ],
    },
    {
      id: 'veh-105',
      driverId: 'cap-6',
      driverName: 'محمود الشاذلي',
      driverNameEn: 'Mahmoud El-Shazly',
      vehicleModel: 'إم جي 5 2024',
      vehicleModelEn: 'MG 5 2024',
      plate: 'د ك ل 6612',
      zone: 'التجمع الخامس · كايرو فيستيفال',
      status: FleetVehicleStatus.SURGE_ZONE,
      lat: 30.0298,
      lng: 31.4077,
      headingDeg: 195,
      speedKmh: 42,
      rating: 4.89,
      waypoints: [
        { lat: 30.0298, lng: 31.4077 },
        { lat: 30.0211, lng: 31.4254 },
        { lat: 30.0365, lng: 31.4182 },
      ],
    },
    {
      id: 'veh-106',
      driverId: 'cap-4',
      driverName: 'حسام الدين علي',
      driverNameEn: 'Hossam El-Din Ali',
      vehicleModel: 'شيفروليه أوبترا 2023',
      vehicleModelEn: 'Chevrolet Optra 2023',
      plate: 'ر ص ع 1140',
      zone: 'مصر الجديدة · الكوربة',
      status: FleetVehicleStatus.OFFLINE,
      lat: 30.0912,
      lng: 31.3245,
      headingDeg: 90,
      speedKmh: 0,
      rating: 4.7,
      waypoints: [{ lat: 30.0912, lng: 31.3245 }],
    },
  ];

  return seeds.map((s) => {
    const pct = projectCairoCoordsToPct({ lat: s.lat, lng: s.lng });
    return {
      ...s,
      xPct: pct.xPct,
      yPct: pct.yPct,
      lastPingLabel: s.status === FleetVehicleStatus.OFFLINE ? 'غير متصل' : 'متصل الآن',
      lastPingAt: now,
      waypointIndex: 0,
    };
  });
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function isValidGeoPoint(val: unknown): val is GeoPoint {
  if (!val || typeof val !== 'object') return false;
  const p = val as { lat?: unknown; lng?: unknown };
  return (
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= -90 &&
    p.lat <= 90 &&
    p.lng >= -180 &&
    p.lng <= 180
  );
}

function timingSafePinMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function safeStr(val: unknown, maxLen = 160): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

const VALID_TRANSITIONS: Record<ActiveRideStage, Array<ActiveRideStage | 'cancelled'>> = {
  matching: ['arriving', 'cancelled'],
  arriving: ['arrived', 'cancelled'],
  arrived: ['in-progress', 'cancelled'],
  'in-progress': ['completed', 'cancelled'],
  completed: [],
};

export function createRideDispatchHub(
  app: express.Express,
  deps: RideDispatchDeps
) {
  let pricing: PricingConfig = { ...DEFAULT_PRICING };
  let surgeMultiplier = 1.0;
  const promos: ServerPromoRule[] = DEFAULT_PROMOS.map((p) => ({ ...p }));
  const countryHub = deps.countryConfigHub ?? createCountryConfigHub();

  const fleet = new Map<string, ServerFleetCaptain>();
  for (const cap of buildInitialCairoFleet()) {
    fleet.set(cap.driverId, cap);
  }

  /**
   * Dynamically provisions regional drivers when a ride is requested in a new country/city
   * outside existing fleet coverage (> 100 km from any known captain).
   */
  const ensureRegionalFleetNear = (center: GeoPoint, countryCode: string): void => {
    for (const cap of fleet.values()) {
      if (haversineKm({ lat: cap.lat, lng: cap.lng }, center) <= 100) {
        return;
      }
    }
    const safeRegion = (countryCode || 'GLB').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
    const offsets: GeoPoint[] = [
      { lat: 0.008, lng: 0.006 },
      { lat: -0.009, lng: 0.011 },
      { lat: 0.014, lng: -0.008 },
      { lat: -0.012, lng: -0.009 },
      { lat: 0.004, lng: 0.015 },
    ];
    const now = Date.now();
    offsets.forEach((off, idx) => {
      const driverId = `cap-${safeRegion.toLowerCase()}-${idx + 1}`;
      const lat = center.lat + off.lat;
      const lng = center.lng + off.lng;
      const pct = projectCairoCoordsToPct({ lat, lng });
      fleet.set(driverId, {
        id: `veh-${safeRegion.toLowerCase()}-${idx + 1}`,
        driverId,
        driverName: `كابتن ${safeRegion} #${idx + 1}`,
        driverNameEn: `Captain ${safeRegion} #${idx + 1}`,
        vehicleModel: 'سيدان عالمية 2025',
        vehicleModelEn: 'Global Comfort Sedan 2025',
        plate: `${safeRegion}-${1000 + idx * 111}`,
        zone: `${safeRegion} Metro`,
        status: FleetVehicleStatus.AVAILABLE,
        xPct: pct.xPct,
        yPct: pct.yPct,
        lat,
        lng,
        headingDeg: (idx * 72) % 360,
        speedKmh: 28,
        rating: Number((4.82 + idx * 0.04).toFixed(2)),
        lastPingLabel: 'الآن · بث حي',
        lastPingAt: now,
        waypoints: [
          { lat, lng },
          { lat: lat + 0.006, lng: lng + 0.005 },
          { lat: lat - 0.004, lng: lng + 0.007 },
        ],
        waypointIndex: 0,
      });
    });
  };

  // Atomic driver reservation set guarantees zero double-booking under concurrent requests
  const reservedDriverIds = new Set<string>();
  const rides = new Map<string, ServerRideRecord>();
  const idempotencyIndex = new Map<string, string>();
  const socketSubscriptions = new Map<WebSocket, Set<string>>();

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024,
  });

  const toPublicVehiclePin = (cap: ServerFleetCaptain): FleetVehiclePin => {
    const pct = projectCairoCoordsToPct({ lat: cap.lat, lng: cap.lng });
    const ageSec = Math.max(0, Math.round((Date.now() - cap.lastPingAt) / 1000));
    return {
      id: cap.id,
      driverId: cap.driverId,
      driverName: cap.driverName,
      vehicleModel: cap.vehicleModel,
      plate: cap.plate,
      zone: cap.zone,
      status: cap.status,
      xPct: pct.xPct,
      yPct: pct.yPct,
      lat: Number(cap.lat.toFixed(6)),
      lng: Number(cap.lng.toFixed(6)),
      headingDeg: cap.headingDeg,
      speedKmh: cap.speedKmh,
      rating: cap.rating,
      activeRideCode: cap.activeRideCode,
      lastPingLabel:
        cap.status === FleetVehicleStatus.OFFLINE
          ? 'غير متصل'
          : ageSec <= 5
          ? 'الآن · بث حي'
          : `منذ ${ageSec} ثوانٍ`,
    };
  };

  const broadcastFleetEvent = (payload: unknown): void => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        sendJson(client, payload);
      }
    });
  };

  const broadcastRideUpdate = (ride: ServerRideRecord): void => {
    const payload = {
      type: 'ride:update',
      ride,
      location: {
        rideId: ride.id,
        driverId: ride.driverId,
        lat: ride.driverLat,
        lng: ride.driverLng,
        bearing: ride.driverBearing,
        stage: ride.stage,
      },
      timestamp: Date.now(),
    };
    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      const subs = socketSubscriptions.get(client);
      if (!subs || subs.size === 0 || subs.has(ride.id)) {
        sendJson(client, payload);
      }
    });
  };

  /**
   * Race-condition-safe atomic captain matching:
   * Synchronously selects the nearest unreserved available captain within the region and reserves them immediately.
   */
  const reserveNearestCaptain = (
    pickupCoords: GeoPoint,
    countryCode: string
  ): ServerFleetCaptain | null => {
    ensureRegionalFleetNear(pickupCoords, countryCode);
    const candidates: Array<{ captain: ServerFleetCaptain; distanceKm: number }> = [];
    for (const cap of fleet.values()) {
      if (reservedDriverIds.has(cap.driverId)) continue;
      if (
        cap.status !== FleetVehicleStatus.AVAILABLE &&
        cap.status !== FleetVehicleStatus.SURGE_ZONE
      ) {
        continue;
      }
      const distKm = haversineKm({ lat: cap.lat, lng: cap.lng }, pickupCoords);
      if (distKm > 120) continue;
      candidates.push({
        captain: cap,
        distanceKm: distKm,
      });
    }

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => {
      if (Math.abs(a.distanceKm - b.distanceKm) > 0.05) {
        return a.distanceKm - b.distanceKm;
      }
      return b.captain.rating - a.captain.rating;
    });

    const chosen = candidates[0].captain;
    // Atomic lock before returning
    reservedDriverIds.add(chosen.driverId);
    chosen.status = FleetVehicleStatus.EN_ROUTE_PICKUP;
    chosen.lastPingAt = Date.now();
    return chosen;
  };

  const releaseCaptain = (driverId: string): void => {
    reservedDriverIds.delete(driverId);
    const cap = fleet.get(driverId);
    if (cap && cap.status !== FleetVehicleStatus.OFFLINE) {
      cap.status = FleetVehicleStatus.AVAILABLE;
      cap.activeRideId = undefined;
      cap.activeRideCode = undefined;
      cap.lastPingAt = Date.now();
    }
  };

  // --- REST API Endpoints ---

  app.get('/api/pricing', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ pricing, surgeMultiplier, promos });
  });

  app.put('/api/admin/pricing', (req, res) => {
    const body = (req.body ?? {}) as {
      pricing?: Partial<PricingConfig>;
      surgeMultiplier?: unknown;
    };
    const nextPricing: PricingConfig = {
      baseFare: Math.max(5, Math.min(500, Number(body.pricing?.baseFare ?? pricing.baseFare) || pricing.baseFare)),
      perKmRate: Math.max(1, Math.min(200, Number(body.pricing?.perKmRate ?? pricing.perKmRate) || pricing.perKmRate)),
      standardMultiplier: Math.max(
        0.5,
        Math.min(5, Number(body.pricing?.standardMultiplier ?? pricing.standardMultiplier) || pricing.standardMultiplier)
      ),
      comfortMultiplier: Math.max(
        0.5,
        Math.min(5, Number(body.pricing?.comfortMultiplier ?? pricing.comfortMultiplier) || pricing.comfortMultiplier)
      ),
      flashMultiplier: Math.max(
        0.5,
        Math.min(5, Number(body.pricing?.flashMultiplier ?? pricing.flashMultiplier) || pricing.flashMultiplier)
      ),
    };
    const nextSurge = Math.max(
      1,
      Math.min(5, Number(body.surgeMultiplier ?? surgeMultiplier) || surgeMultiplier)
    );
    pricing = nextPricing;
    surgeMultiplier = Number(nextSurge.toFixed(2));
    broadcastFleetEvent({ type: 'pricing:updated', pricing, surgeMultiplier });
    res.json({ pricing, surgeMultiplier });
  });

  app.get('/api/fleet/live', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(Array.from(fleet.values()).map(toPublicVehiclePin));
  });

  app.post('/api/rides/estimate', (req, res) => {
    const body = (req.body ?? {}) as {
      countryCode?: unknown;
      pickupCoords?: unknown;
      destCoords?: unknown;
      distanceKm?: unknown;
      durationMinutes?: unknown;
      tier?: unknown;
      lang?: unknown;
      promoCode?: unknown;
    };
    const tier: RideTier =
      body.tier === 'comfort' || body.tier === 'flash' ? body.tier : 'standard';
    const lang: StudioLanguage = body.lang === 'en' ? 'en' : 'ar';

    let distanceKm = Number(body.distanceKm);
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
      if (isValidGeoPoint(body.pickupCoords) && isValidGeoPoint(body.destCoords)) {
        distanceKm = Math.max(1.2, haversineKm(body.pickupCoords, body.destCoords) * 1.25);
      } else {
        distanceKm = 9.5;
      }
    }

    const explicitCountry =
      typeof body.countryCode === 'string' && body.countryCode.trim().length > 0
        ? body.countryCode.trim().toUpperCase()
        : isValidGeoPoint(body.pickupCoords)
        ? inferCountryCodeFromCoords(body.pickupCoords)
        : undefined;

    const countryConfig = explicitCountry
      ? countryHub.resolveConfig(explicitCountry)
      : undefined;

    const estimate = calculateServerFare({
      distanceKm,
      durationMinutes: Number(body.durationMinutes) || undefined,
      tier,
      lang,
      pricing,
      countryConfig,
      surgeMultiplier,
      promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
      promos,
    });

    res.json(estimate);
  });

  app.post('/api/rides', (req, res) => {
    const body = (req.body ?? {}) as {
      idempotencyKey?: unknown;
      countryCode?: unknown;
      riderId?: unknown;
      riderName?: unknown;
      pickup?: unknown;
      destination?: unknown;
      pickupCoords?: unknown;
      destCoords?: unknown;
      distanceKm?: unknown;
      durationMinutes?: unknown;
      tier?: unknown;
      paymentMethod?: unknown;
      lang?: unknown;
      promoCode?: unknown;
    };

    const pickup = safeStr(body.pickup, 160);
    const destination = safeStr(body.destination, 160);
    if (pickup.length < 2 || destination.length < 2) {
      res.status(400).json({ error: 'Valid pickup and destination are required.' });
      return;
    }

    const idempotencyKey = safeStr(body.idempotencyKey, 128);
    if (idempotencyKey && idempotencyIndex.has(idempotencyKey)) {
      const existingId = idempotencyIndex.get(idempotencyKey)!;
      const existingRide = rides.get(existingId);
      if (existingRide) {
        res.status(200).json({ ride: existingRide, deduplicated: true });
        return;
      }
    }

    const pickupCoords = isValidGeoPoint(body.pickupCoords)
      ? body.pickupCoords
      : CAIRO_DEFAULT_PICKUP;
    const destCoords = isValidGeoPoint(body.destCoords)
      ? body.destCoords
      : CAIRO_DEFAULT_DEST;

    const resolvedCountryCode =
      typeof body.countryCode === 'string' && body.countryCode.trim().length > 0
        ? body.countryCode.trim().toUpperCase()
        : inferCountryCodeFromCoords(pickupCoords);

    const captain = reserveNearestCaptain(pickupCoords, resolvedCountryCode);
    if (!captain) {
      res.status(409).json({
        error: 'No available captains nearby right now. Please retry shortly.',
        code: 'NO_CAPTAINS_AVAILABLE',
      });
      return;
    }

    const tier: RideTier =
      body.tier === 'comfort' || body.tier === 'flash' ? body.tier : 'standard';
    const paymentMethod: PaymentMethodId =
      body.paymentMethod === 'wallet' || body.paymentMethod === 'cash'
        ? body.paymentMethod
        : 'card';
    const lang: StudioLanguage = body.lang === 'en' ? 'en' : 'ar';

    let distanceKm = Number(body.distanceKm);
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
      distanceKm = Math.max(1.2, haversineKm(pickupCoords, destCoords) * 1.25);
    }

    const countryConfig = countryHub.resolveConfig(resolvedCountryCode);

    const fare = calculateServerFare({
      distanceKm,
      durationMinutes: Number(body.durationMinutes) || undefined,
      tier,
      lang,
      pricing,
      countryConfig,
      surgeMultiplier,
      promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
      promos,
    });

    const rideId = `ride-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const code = `TW-${crypto.randomInt(1000, 9999)}`;
    const pinCode = String(crypto.randomInt(1000, 10000));
    const nowIso = new Date().toISOString();
    const initialBearing = computeGeographicBearing(
      { lat: captain.lat, lng: captain.lng },
      pickupCoords
    );

    const ride: ServerRideRecord = {
      id: rideId,
      code,
      riderId: safeStr(body.riderId, 128) || 'rider-1',
      riderName: safeStr(body.riderName, 80) || 'Tawseela Rider',
      pickup,
      destination,
      pickupCoords,
      destCoords,
      tier,
      paymentMethod,
      driverId: captain.driverId,
      driverName: lang === 'en' ? captain.driverNameEn : captain.driverName,
      driverNameEn: captain.driverNameEn,
      driverRating: captain.rating,
      vehicleModel: lang === 'en' ? captain.vehicleModelEn : captain.vehicleModel,
      vehicleModelEn: captain.vehicleModelEn,
      vehiclePlate: captain.plate,
      distanceKm: fare.distanceKm,
      distanceUnit: fare.distanceUnit,
      countryCode: fare.countryCode,
      durationMinutes: fare.durationMinutes,
      etaMinutes: fare.etaMinutes,
      baseFareAmount: fare.baseFareAmount,
      subtotalAmount: fare.subtotalAmount,
      taxAmount: fare.taxAmount,
      commissionAmount: fare.commissionAmount,
      promoCode: fare.appliedPromoCode,
      promoDiscountAmount: fare.promoDiscountAmount,
      surgeMultiplier: fare.surgeMultiplier,
      fareAmount: fare.fareAmount,
      currency: fare.currency,
      stage: 'matching',
      pinCode,
      pinVerified: false,
      driverLat: captain.lat,
      driverLng: captain.lng,
      driverBearing: initialBearing,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    captain.activeRideId = rideId;
    captain.activeRideCode = code;
    captain.headingDeg = initialBearing;

    rides.set(rideId, ride);
    if (idempotencyKey) {
      idempotencyIndex.set(idempotencyKey, rideId);
    }

    broadcastRideUpdate(ride);
    broadcastFleetEvent({
      type: 'fleet:update',
      vehicle: toPublicVehiclePin(captain),
      timestamp: Date.now(),
    });

    res.status(201).json({ ride });
  });

  app.get('/api/rides', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const list = Array.from(rides.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ rides: list });
  });

  app.get('/api/rides/:rideId', (req, res) => {
    const ride = rides.get(req.params.rideId);
    if (!ride) {
      res.status(404).json({ error: 'Ride not found.' });
      return;
    }
    res.json({ ride });
  });

  app.post('/api/rides/:rideId/verify-pin', (req, res) => {
    const ride = rides.get(req.params.rideId);
    if (!ride) {
      res.status(404).json({ error: 'Ride not found.' });
      return;
    }
    if (ride.stage === 'completed' || ride.stage === 'cancelled') {
      res.status(409).json({ error: 'Ride is already closed.' });
      return;
    }
    const providedPin = safeStr((req.body as { pin?: unknown })?.pin, 12);
    if (!timingSafePinMatch(ride.pinCode, providedPin)) {
      res.status(400).json({ error: 'Invalid verification PIN.', code: 'INVALID_PIN' });
      return;
    }

    ride.pinVerified = true;
    ride.stage = 'in-progress';
    ride.updatedAt = new Date().toISOString();

    const cap = fleet.get(ride.driverId);
    if (cap) {
      cap.status = FleetVehicleStatus.ON_TRIP;
      cap.lat = ride.pickupCoords.lat;
      cap.lng = ride.pickupCoords.lng;
      cap.headingDeg = computeGeographicBearing(ride.pickupCoords, ride.destCoords);
      ride.driverLat = cap.lat;
      ride.driverLng = cap.lng;
      ride.driverBearing = cap.headingDeg;
    }

    broadcastRideUpdate(ride);
    res.json({ ride, verified: true });
  });

  app.post('/api/rides/:rideId/stage', (req, res) => {
    const ride = rides.get(req.params.rideId);
    if (!ride) {
      res.status(404).json({ error: 'Ride not found.' });
      return;
    }
    if (ride.stage === 'completed' || ride.stage === 'cancelled') {
      res.status(409).json({ error: 'Ride is already closed.' });
      return;
    }
    const body = (req.body ?? {}) as { stage?: unknown; pin?: unknown };
    const nextStage = body.stage as ActiveRideStage | 'cancelled';
    const allowed = VALID_TRANSITIONS[ride.stage] ?? [];
    if (!allowed.includes(nextStage)) {
      res.status(400).json({
        error: `Invalid ride stage transition from ${ride.stage} to ${String(nextStage)}.`,
      });
      return;
    }

    // Enforce PIN check before starting in-progress trip
    if (nextStage === 'in-progress' && !ride.pinVerified) {
      const providedPin = safeStr(body.pin, 12);
      if (!timingSafePinMatch(ride.pinCode, providedPin)) {
        res.status(400).json({
          error: 'Valid 4-digit PIN is required to start the trip.',
          code: 'PIN_REQUIRED',
        });
        return;
      }
      ride.pinVerified = true;
    }

    ride.stage = nextStage;
    ride.updatedAt = new Date().toISOString();

    const cap = fleet.get(ride.driverId);
    if (nextStage === 'arriving' && cap) {
      cap.status = FleetVehicleStatus.EN_ROUTE_PICKUP;
    } else if (nextStage === 'arrived' && cap) {
      cap.lat = ride.pickupCoords.lat;
      cap.lng = ride.pickupCoords.lng;
      cap.speedKmh = 0;
      ride.driverLat = cap.lat;
      ride.driverLng = cap.lng;
    } else if (nextStage === 'in-progress' && cap) {
      cap.status = FleetVehicleStatus.ON_TRIP;
    } else if (nextStage === 'completed' || nextStage === 'cancelled') {
      if (nextStage === 'completed' && cap) {
        cap.lat = ride.destCoords.lat;
        cap.lng = ride.destCoords.lng;
        ride.driverLat = cap.lat;
        ride.driverLng = cap.lng;
      }
      releaseCaptain(ride.driverId);
    }

    broadcastRideUpdate(ride);
    if (cap) {
      broadcastFleetEvent({
        type: 'fleet:update',
        vehicle: toPublicVehiclePin(cap),
        timestamp: Date.now(),
      });
    }

    res.json({ ride });
  });

  app.post('/api/rides/:rideId/rate', (req, res) => {
    const ride = rides.get(req.params.rideId);
    if (!ride) {
      res.status(404).json({ error: 'Ride not found.' });
      return;
    }
    if (ride.stage !== 'completed') {
      res.status(400).json({ error: 'Only completed rides can be rated.' });
      return;
    }
    const rating = Math.round(Number((req.body as { rating?: unknown })?.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    ride.userRating = rating;
    ride.updatedAt = new Date().toISOString();
    res.json({ ride });
  });

  app.post('/api/rides/:rideId/cancel', (req, res) => {
    const ride = rides.get(req.params.rideId);
    if (!ride) {
      res.status(404).json({ error: 'Ride not found.' });
      return;
    }
    if (ride.stage === 'completed' || ride.stage === 'cancelled') {
      res.status(409).json({ error: 'Ride is already closed.' });
      return;
    }
    ride.stage = 'cancelled';
    ride.updatedAt = new Date().toISOString();
    releaseCaptain(ride.driverId);
    broadcastRideUpdate(ride);
    res.json({ ride });
  });

  // --- WebSocket Handlers (/ws/fleet) ---

  wss.on('connection', (ws) => {
    socketSubscriptions.set(ws, new Set());
    sendJson(ws, {
      type: 'fleet:snapshot',
      vehicles: Array.from(fleet.values()).map(toPublicVehiclePin),
      activeRides: Array.from(rides.values()).filter(
        (r) => r.stage !== 'completed' && r.stage !== 'cancelled'
      ),
      pricing,
      surgeMultiplier,
      timestamp: Date.now(),
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      const subs = socketSubscriptions.get(ws);

      if (type === 'ride:subscribe') {
        const rideId = safeStr(msg.rideId, 128);
        if (rideId && subs) {
          subs.add(rideId);
          const ride = rides.get(rideId);
          if (ride) {
            sendJson(ws, {
              type: 'ride:update',
              ride,
              location: {
                rideId: ride.id,
                driverId: ride.driverId,
                lat: ride.driverLat,
                lng: ride.driverLng,
                bearing: ride.driverBearing,
                stage: ride.stage,
              },
              timestamp: Date.now(),
            });
          }
        }
        return;
      }

      if (type === 'driver:location') {
        const driverId = safeStr(msg.driverId, 128);
        const cap = fleet.get(driverId);
        const lat = Number(msg.lat);
        const lng = Number(msg.lng);
        if (!cap || !Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const prevPoint = { lat: cap.lat, lng: cap.lng };
        const nextPoint = { lat, lng };
        const computedBearing =
          typeof msg.bearing === 'number' && Number.isFinite(msg.bearing)
            ? Math.round(((msg.bearing % 360) + 360) % 360)
            : computeGeographicBearing(prevPoint, nextPoint);

        cap.lat = lat;
        cap.lng = lng;
        cap.headingDeg = computedBearing;
        cap.speedKmh = Math.max(0, Math.min(160, Math.round(Number(msg.speedKmh) || cap.speedKmh)));
        cap.lastPingAt = Date.now();

        const pin = toPublicVehiclePin(cap);
        broadcastFleetEvent({
          type: 'fleet:update',
          vehicle: pin,
          timestamp: Date.now(),
        });

        if (cap.activeRideId) {
          const ride = rides.get(cap.activeRideId);
          if (ride && ride.stage !== 'completed' && ride.stage !== 'cancelled') {
            ride.driverLat = cap.lat;
            ride.driverLng = cap.lng;
            ride.driverBearing = cap.headingDeg;
            ride.updatedAt = new Date().toISOString();
            broadcastRideUpdate(ride);
          }
        }
      }
    });

    ws.on('close', () => {
      socketSubscriptions.delete(ws);
    });
  });

  // Periodic live telemetry tick advancing active & cruising Cairo vehicles smoothly
  const stepMs = deps.tickIntervalMs ?? 2000;
  const tickTimer = setInterval(() => {
    if (wss.clients.size === 0) return;

    for (const cap of fleet.values()) {
      if (cap.status === FleetVehicleStatus.OFFLINE) continue;

      let target: GeoPoint | null = null;
      const activeRide = cap.activeRideId ? rides.get(cap.activeRideId) : undefined;
      if (activeRide && activeRide.stage === 'arriving') {
        target = activeRide.pickupCoords;
      } else if (activeRide && activeRide.stage === 'in-progress') {
        target = activeRide.destCoords;
      } else if (cap.waypoints.length > 1 && (!activeRide || activeRide.stage === 'matching')) {
        target = cap.waypoints[cap.waypointIndex % cap.waypoints.length];
        if (haversineKm({ lat: cap.lat, lng: cap.lng }, target) < 0.15) {
          cap.waypointIndex = (cap.waypointIndex + 1) % cap.waypoints.length;
          target = cap.waypoints[cap.waypointIndex];
        }
      }

      if (target) {
        const dLat = target.lat - cap.lat;
        const dLng = target.lng - cap.lng;
        const dist = Math.hypot(dLat, dLng);
        if (dist > 0.0002) {
          const step = Math.min(dist, activeRide ? 0.0022 : 0.0009);
          const nextLat = cap.lat + (dLat / dist) * step;
          const nextLng = cap.lng + (dLng / dist) * step;
          cap.headingDeg = computeGeographicBearing(
            { lat: cap.lat, lng: cap.lng },
            { lat: nextLat, lng: nextLng }
          );
          cap.lat = nextLat;
          cap.lng = nextLng;
          cap.speedKmh = activeRide ? 44 : 26;
          cap.lastPingAt = Date.now();

          if (activeRide) {
            activeRide.driverLat = cap.lat;
            activeRide.driverLng = cap.lng;
            activeRide.driverBearing = cap.headingDeg;
            broadcastRideUpdate(activeRide);
          }
        }
      }
    }

    broadcastFleetEvent({
      type: 'fleet:tick',
      vehicles: Array.from(fleet.values()).map(toPublicVehiclePin),
      timestamp: Date.now(),
    });
  }, stepMs);
  tickTimer.unref();

  return {
    wss,
    canAcceptUpgrade: () => wss.clients.size < 500,
    getPricing: () => ({ pricing, surgeMultiplier }),
    getFleetCount: () => fleet.size,
    close: () => {
      clearInterval(tickTimer);
      wss.close();
    },
  };
}
