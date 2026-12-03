export interface GeoPoint {
  lat: number;
  lng: number;
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MIN_GPS_MOVE_METERS = 5;
export const MIN_GPS_INTERVAL_MS = 15_000;

/**
 * Rule 2 (Pagination): Clamp requested page sizes strictly between 1 and MAX_PAGE_SIZE (100),
 * defaulting to DEFAULT_PAGE_SIZE (20). Never allow unbounded fetches.
 */
export function clampPageSize(
  requested?: number,
  defaultSize = DEFAULT_PAGE_SIZE,
  maxSize = MAX_PAGE_SIZE
): number {
  if (typeof requested !== 'number' || !Number.isFinite(requested)) {
    return defaultSize;
  }
  const rounded = Math.floor(requested);
  if (rounded < 1) return defaultSize;
  return Math.min(maxSize, rounded);
}

export interface CursorPageResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
  pageSize: number;
}

/**
 * Rule 2 (Pagination): Keyset / cursor pagination helper for deterministic lists.
 * Uses an item's unique id as the cursor tie-breaker so insertions at the top
 * do not cause skipped or duplicated rows.
 */
export function paginateByCursor<T extends { id: string }>(
  items: readonly T[],
  options: {
    cursorId?: string | null;
    limit?: number;
  } = {}
): CursorPageResult<T> {
  const pageSize = clampPageSize(options.limit);
  let startIndex = 0;

  if (options.cursorId) {
    const cursorIdx = items.findIndex((item) => item.id === options.cursorId);
    if (cursorIdx !== -1) {
      startIndex = cursorIdx + 1;
    }
  }

  const slice = items.slice(startIndex, startIndex + pageSize);
  const hasMore = startIndex + slice.length < items.length;
  const nextCursor = hasMore && slice.length > 0 ? slice[slice.length - 1].id : null;

  return {
    items: slice,
    nextCursor,
    hasMore,
    totalCount: items.length,
    pageSize,
  };
}

/**
 * Computes great-circle distance in meters between two WGS84 coordinates (Haversine).
 */
export function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const R = 6_371_000; // Earth mean radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface DriverGpsSample extends GeoPoint {
  timestampMs: number;
}

/**
 * Rule 1 (Hot GPS Location Strategy):
 * Skip redundant driver_locations UPSERT writes when movement is negligible
 * (< 5 meters AND < 15 seconds since the last persisted sample).
 */
export function shouldPersistDriverGpsUpdate(
  previous: DriverGpsSample | null,
  next: DriverGpsSample,
  minMeters = MIN_GPS_MOVE_METERS,
  minIntervalMs = MIN_GPS_INTERVAL_MS
): boolean {
  if (!previous) return true;
  const elapsedMs = next.timestampMs - previous.timestampMs;
  if (elapsedMs >= minIntervalMs) return true;
  const movedMeters = haversineDistanceMeters(previous, next);
  return movedMeters >= minMeters;
}

function encodeSignedNumber(num: number): string {
  let sgnNum = num << 1;
  if (num < 0) {
    sgnNum = ~sgnNum;
  }
  let encoded = '';
  while (sgnNum >= 0x20) {
    encoded += String.fromCharCode((0x20 | (sgnNum & 0x1f)) + 63);
    sgnNum >>= 5;
  }
  encoded += String.fromCharCode(sgnNum + 63);
  return encoded;
}

/**
 * Rule 1 (Compressed Trip Route Storage):
 * Encodes a sequence of GPS coordinates into a compact Google Encoded Polyline string
 * so completed trips store 1 string on the rides record instead of thousands of GPS rows.
 */
export function encodeRoutePolyline(points: readonly GeoPoint[]): string {
  let lastLat = 0;
  let lastLng = 0;
  let result = '';

  for (const pt of points) {
    const lat = Math.round(pt.lat * 1e5);
    const lng = Math.round(pt.lng * 1e5);
    result += encodeSignedNumber(lat - lastLat);
    result += encodeSignedNumber(lng - lastLng);
    lastLat = lat;
    lastLng = lng;
  }

  return result;
}

/**
 * Decodes a Google Encoded Polyline string back into LatLngPoint[].
 */
export function decodeRoutePolyline(encoded: string): GeoPoint[] {
  const points: GeoPoint[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && index < encoded.length);
    const dLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && index < encoded.length);
    const dLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }

  return points;
}

/**
 * Rule 4 (Smart Caching): Lightweight short-TTL cache with explicit invalidation
 * for non-real-time reference data (e.g. tariff config, package status, service zones).
 */
export interface TtlCache<T> {
  get: (nowMs?: number) => T | null;
  set: (value: T, nowMs?: number) => void;
  invalidate: () => void;
}

export function createTtlCache<T>(ttlMs: number): TtlCache<T> {
  let entry: { value: T; expiresAt: number } | null = null;
  const safeTtl = Math.max(0, ttlMs);

  return {
    get(nowMs = Date.now()) {
      if (!entry) return null;
      if (nowMs >= entry.expiresAt) {
        entry = null;
        return null;
      }
      return entry.value;
    },
    set(value: T, nowMs = Date.now()) {
      entry = { value, expiresAt: nowMs + safeTtl };
    },
    invalidate() {
      entry = null;
    },
  };
}
