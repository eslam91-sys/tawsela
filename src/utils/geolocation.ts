import {
  GLOBAL_DEFAULT_MAP_CENTER,
  GLOBAL_DEFAULT_MAP_ZOOM,
  inferCountryCodeFromCoords,
} from './countries.ts';

export interface GeoLocationDetection {
  lat: number;
  lng: number;
  zoom: number;
  countryCode: string;
  source: 'gps' | 'ip' | 'global-fallback';
}

export interface AddressComponentLike {
  short_name?: string;
  shortText?: string | null;
  long_name?: string;
  longText?: string | null;
  types?: string[];
}

/**
 * Extracts ISO 3166-1 alpha-2 countryCode (e.g. 'US', 'SA', 'DE', 'EG')
 * from either Geocoder address_components or Places API (New) addressComponents.
 */
export function extractCountryCodeFromAddressComponents(
  components?: AddressComponentLike[] | null
): string | undefined {
  if (!Array.isArray(components)) return undefined;
  const countryComp = components.find(
    (c) => Array.isArray(c.types) && c.types.includes('country')
  );
  const raw = (countryComp?.shortText || countryComp?.short_name || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(raw) ? raw : undefined;
}

/**
 * Builds a soft circular locationBias (NOT locationRestriction or country restriction)
 * so Google Places Autocomplete prefers nearby results without blocking any other country.
 */
export function buildDynamicLocationBias(
  center?: { lat: number; lng: number } | null,
  radiusMeters = 50_000
): { center: { lat: number; lng: number }; radius: number } | undefined {
  if (
    !center ||
    !Number.isFinite(center.lat) ||
    !Number.isFinite(center.lng) ||
    (center.lat === GLOBAL_DEFAULT_MAP_CENTER.lat &&
      center.lng === GLOBAL_DEFAULT_MAP_CENTER.lng)
  ) {
    return undefined;
  }
  return {
    center: { lat: center.lat, lng: center.lng },
    radius: Math.max(1000, Math.min(50_000, radiusMeters)),
  };
}

/**
 * Automatically detects the user's geographic location using GPS first,
 * falling back to server IP/header geolocation (/api/geo/ip), and finally
 * to a neutral global map view (never hardcoded to a single country).
 */
export async function detectUserLocation(
  apiBaseUrl = '/api'
): Promise<GeoLocationDetection> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.geolocation &&
    typeof navigator.geolocation.getCurrentPosition === 'function'
  ) {
    const gpsResult = await new Promise<GeoLocationDetection | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          resolve({
            lat,
            lng,
            zoom: 13,
            countryCode: inferCountryCodeFromCoords({ lat, lng }),
            source: 'gps',
          });
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 4500, maximumAge: 60_000 }
      );
    });
    if (gpsResult) return gpsResult;
  }

  // Fallback to server IP/locale detection
  try {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanBase}/geo/ip`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        lat?: number;
        lng?: number;
        zoom?: number;
        countryCode?: string;
      };
      if (typeof data.lat === 'number' && typeof data.lng === 'number') {
        return {
          lat: data.lat,
          lng: data.lng,
          zoom: typeof data.zoom === 'number' ? data.zoom : 5,
          countryCode: (data.countryCode || 'GLOBAL').toUpperCase(),
          source: 'ip',
        };
      }
    }
  } catch {
    // Ignore network error and fall back to global neutral world view
  }

  return {
    lat: GLOBAL_DEFAULT_MAP_CENTER.lat,
    lng: GLOBAL_DEFAULT_MAP_CENTER.lng,
    zoom: GLOBAL_DEFAULT_MAP_ZOOM,
    countryCode: 'GLOBAL',
    source: 'global-fallback',
  };
}
