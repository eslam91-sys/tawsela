export type DistanceUnit = 'km' | 'mi';

export interface CountryDialOption {
  /** ISO 3166-1 alpha-2 country code */
  code: string;
  /** International dial code with leading + */
  dialCode: string;
  nameAr: string;
  nameEn: string;
  flag: string;
  /** ISO 4217 currency code */
  currency: string;
  distanceUnit: DistanceUnit;
  defaultCenter: { lat: number; lng: number };
}

export const WORLD_COUNTRIES: readonly CountryDialOption[] = [
  { code: 'US', dialCode: '+1', nameAr: 'الولايات المتحدة', nameEn: 'United States', flag: '🇺🇸', currency: 'USD', distanceUnit: 'mi', defaultCenter: { lat: 40.7128, lng: -74.006 } },
  { code: 'CA', dialCode: '+1', nameAr: 'كندا', nameEn: 'Canada', flag: '🇨🇦', currency: 'CAD', distanceUnit: 'km', defaultCenter: { lat: 43.6532, lng: -79.3832 } },
  { code: 'GB', dialCode: '+44', nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', distanceUnit: 'mi', defaultCenter: { lat: 51.5072, lng: -0.1276 } },
  { code: 'SA', dialCode: '+966', nameAr: 'المملكة العربية السعودية', nameEn: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR', distanceUnit: 'km', defaultCenter: { lat: 24.7136, lng: 46.6753 } },
  { code: 'AE', dialCode: '+971', nameAr: 'الإمارات العربية المتحدة', nameEn: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED', distanceUnit: 'km', defaultCenter: { lat: 25.2048, lng: 55.2708 } },
  { code: 'EG', dialCode: '+20', nameAr: 'مصر', nameEn: 'Egypt', flag: '🇪🇬', currency: 'EGP', distanceUnit: 'km', defaultCenter: { lat: 30.0444, lng: 31.2357 } },
  { code: 'KW', dialCode: '+965', nameAr: 'الكويت', nameEn: 'Kuwait', flag: '🇰🇼', currency: 'KWD', distanceUnit: 'km', defaultCenter: { lat: 29.3759, lng: 47.9774 } },
  { code: 'QA', dialCode: '+974', nameAr: 'قطر', nameEn: 'Qatar', flag: '🇶🇦', currency: 'QAR', distanceUnit: 'km', defaultCenter: { lat: 25.2854, lng: 51.531 } },
  { code: 'BH', dialCode: '+973', nameAr: 'البحرين', nameEn: 'Bahrain', flag: '🇧🇭', currency: 'BHD', distanceUnit: 'km', defaultCenter: { lat: 26.2285, lng: 50.586 } },
  { code: 'OM', dialCode: '+968', nameAr: 'عُمان', nameEn: 'Oman', flag: '🇴🇲', currency: 'OMR', distanceUnit: 'km', defaultCenter: { lat: 23.588, lng: 58.3829 } },
  { code: 'JO', dialCode: '+962', nameAr: 'الأردن', nameEn: 'Jordan', flag: '🇯🇴', currency: 'JOD', distanceUnit: 'km', defaultCenter: { lat: 31.9539, lng: 35.9106 } },
  { code: 'LB', dialCode: '+961', nameAr: 'لبنان', nameEn: 'Lebanon', flag: '🇱🇧', currency: 'USD', distanceUnit: 'km', defaultCenter: { lat: 33.8938, lng: 35.5018 } },
  { code: 'MA', dialCode: '+212', nameAr: 'المغرب', nameEn: 'Morocco', flag: '🇲🇦', currency: 'MAD', distanceUnit: 'km', defaultCenter: { lat: 33.5731, lng: -7.5898 } },
  { code: 'TN', dialCode: '+216', nameAr: 'تونس', nameEn: 'Tunisia', flag: '🇹🇳', currency: 'TND', distanceUnit: 'km', defaultCenter: { lat: 36.8065, lng: 10.1815 } },
  { code: 'DZ', dialCode: '+213', nameAr: 'الجزائر', nameEn: 'Algeria', flag: '🇩🇿', currency: 'DZD', distanceUnit: 'km', defaultCenter: { lat: 36.7538, lng: 3.0588 } },
  { code: 'DE', dialCode: '+49', nameAr: 'ألمانيا', nameEn: 'Germany', flag: '🇩🇪', currency: 'EUR', distanceUnit: 'km', defaultCenter: { lat: 52.52, lng: 13.405 } },
  { code: 'FR', dialCode: '+33', nameAr: 'فرنسا', nameEn: 'France', flag: '🇫🇷', currency: 'EUR', distanceUnit: 'km', defaultCenter: { lat: 48.8566, lng: 2.3522 } },
  { code: 'ES', dialCode: '+34', nameAr: 'إسبانيا', nameEn: 'Spain', flag: '🇪🇸', currency: 'EUR', distanceUnit: 'km', defaultCenter: { lat: 40.4168, lng: -3.7038 } },
  { code: 'IT', dialCode: '+39', nameAr: 'إيطاليا', nameEn: 'Italy', flag: '🇮🇹', currency: 'EUR', distanceUnit: 'km', defaultCenter: { lat: 41.9028, lng: 12.4964 } },
  { code: 'NL', dialCode: '+31', nameAr: 'هولندا', nameEn: 'Netherlands', flag: '🇳🇱', currency: 'EUR', distanceUnit: 'km', defaultCenter: { lat: 52.3676, lng: 4.9041 } },
  { code: 'CH', dialCode: '+41', nameAr: 'سويسرا', nameEn: 'Switzerland', flag: '🇨🇭', currency: 'CHF', distanceUnit: 'km', defaultCenter: { lat: 47.3769, lng: 8.5417 } },
  { code: 'TR', dialCode: '+90', nameAr: 'تركيا', nameEn: 'Turkey', flag: '🇹🇷', currency: 'TRY', distanceUnit: 'km', defaultCenter: { lat: 41.0082, lng: 28.9784 } },
  { code: 'IN', dialCode: '+91', nameAr: 'الهند', nameEn: 'India', flag: '🇮🇳', currency: 'INR', distanceUnit: 'km', defaultCenter: { lat: 28.6139, lng: 77.209 } },
  { code: 'PK', dialCode: '+92', nameAr: 'باكستان', nameEn: 'Pakistan', flag: '🇵🇰', currency: 'PKR', distanceUnit: 'km', defaultCenter: { lat: 24.8607, lng: 67.0011 } },
  { code: 'JP', dialCode: '+81', nameAr: 'اليابان', nameEn: 'Japan', flag: '🇯🇵', currency: 'JPY', distanceUnit: 'km', defaultCenter: { lat: 35.6762, lng: 139.6503 } },
  { code: 'KR', dialCode: '+82', nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', flag: '🇰🇷', currency: 'KRW', distanceUnit: 'km', defaultCenter: { lat: 37.5665, lng: 126.978 } },
  { code: 'SG', dialCode: '+65', nameAr: 'سنغافورة', nameEn: 'Singapore', flag: '🇸🇬', currency: 'SGD', distanceUnit: 'km', defaultCenter: { lat: 1.3521, lng: 103.8198 } },
  { code: 'MY', dialCode: '+60', nameAr: 'ماليزيا', nameEn: 'Malaysia', flag: '🇲🇾', currency: 'MYR', distanceUnit: 'km', defaultCenter: { lat: 3.139, lng: 101.6869 } },
  { code: 'ID', dialCode: '+62', nameAr: 'إندونيسيا', nameEn: 'Indonesia', flag: '🇮🇩', currency: 'IDR', distanceUnit: 'km', defaultCenter: { lat: -6.2088, lng: 106.8456 } },
  { code: 'AU', dialCode: '+61', nameAr: 'أستراليا', nameEn: 'Australia', flag: '🇦🇺', currency: 'AUD', distanceUnit: 'km', defaultCenter: { lat: -33.8688, lng: 151.2093 } },
  { code: 'BR', dialCode: '+55', nameAr: 'البرازيل', nameEn: 'Brazil', flag: '🇧🇷', currency: 'BRL', distanceUnit: 'km', defaultCenter: { lat: -23.5505, lng: -46.6333 } },
  { code: 'MX', dialCode: '+52', nameAr: 'المكسيك', nameEn: 'Mexico', flag: '🇲🇽', currency: 'MXN', distanceUnit: 'km', defaultCenter: { lat: 19.4326, lng: -99.1332 } },
  { code: 'ZA', dialCode: '+27', nameAr: 'جنوب أفريقيا', nameEn: 'South Africa', flag: '🇿🇦', currency: 'ZAR', distanceUnit: 'km', defaultCenter: { lat: -26.2041, lng: 28.0473 } },
  { code: 'NG', dialCode: '+234', nameAr: 'نيجيريا', nameEn: 'Nigeria', flag: '🇳🇬', currency: 'NGN', distanceUnit: 'km', defaultCenter: { lat: 6.5244, lng: 3.3792 } },
  { code: 'KE', dialCode: '+254', nameAr: 'كينيا', nameEn: 'Kenya', flag: '🇰🇪', currency: 'KES', distanceUnit: 'km', defaultCenter: { lat: -1.2921, lng: 36.8219 } },
];

export const GLOBAL_DEFAULT_MAP_CENTER = { lat: 20.0, lng: 0.0 };
export const GLOBAL_DEFAULT_MAP_ZOOM = 2;

export function findCountryByCode(code?: string): CountryDialOption | undefined {
  if (!code) return undefined;
  const upper = code.trim().toUpperCase();
  return WORLD_COUNTRIES.find((c) => c.code === upper);
}

export function filterCountries(query: string): CountryDialOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...WORLD_COUNTRIES];
  return WORLD_COUNTRIES.filter(
    (c) =>
      c.nameEn.toLowerCase().includes(q) ||
      c.nameAr.includes(query.trim()) ||
      c.code.toLowerCase().includes(q) ||
      c.dialCode.includes(q.replace(/\s+/g, ''))
  );
}

/**
 * Formats a national number + international dial code into strict E.164 format (+[1-9][0-9]{7,14}).
 */
export function formatE164Phone(dialCode: string, rawInput: string): string {
  const cleaned = rawInput.replace(/[\s\-().]/g, '').trim();
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return `+${cleaned.slice(1).replace(/\D/g, '')}`;
  }
  if (cleaned.startsWith('00')) {
    return `+${cleaned.slice(2).replace(/\D/g, '')}`;
  }
  const dialDigits = dialCode.replace(/\D/g, '');
  let localDigits = cleaned.replace(/\D/g, '');
  if (!localDigits) return '';
  if (localDigits.startsWith('0')) {
    localDigits = localDigits.replace(/^0+/, '');
  }
  return dialDigits ? `+${dialDigits}${localDigits}` : `+${localDigits}`;
}

export function isStrictE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone.trim());
}

/**
 * Splits an existing E.164 phone number into matching country dial option + national digits.
 */
export function splitE164Phone(
  phone: string,
  fallbackCountryCode = 'US'
): { country: CountryDialOption; nationalNumber: string } {
  const fallback =
    findCountryByCode(fallbackCountryCode) ?? WORLD_COUNTRIES[0];
  const compact = phone.replace(/[\s\-().]/g, '').trim();
  if (!compact.startsWith('+')) {
    return { country: fallback, nationalNumber: compact };
  }
  // Match longest dial code first so +966 matches before +9, +20 before +2, etc.
  const sortedByDialLen = [...WORLD_COUNTRIES].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  );
  for (const country of sortedByDialLen) {
    if (compact.startsWith(country.dialCode)) {
      return {
        country,
        nationalNumber: compact.slice(country.dialCode.length),
      };
    }
  }
  return { country: fallback, nationalNumber: compact.replace(/^\+/, '') };
}

/**
 * Coarse coordinate-to-ISO-country inference used only as fallback when Google Geocoding
 * is unavailable (e.g. offline/no API key). Always returns 'GLOBAL' if outside known boxes.
 */
export function inferCountryCodeFromCoords(coords?: {
  lat: number;
  lng: number;
}): string {
  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
    return 'GLOBAL';
  }
  const { lat, lng } = coords;
  if (lat >= 24.3 && lat <= 49.5 && lng >= -125.0 && lng <= -66.9) return 'US';
  if (lat >= 49.8 && lat <= 60.9 && lng >= -8.6 && lng <= 1.8) return 'GB';
  if (lat >= 47.2 && lat <= 55.1 && lng >= 5.8 && lng <= 15.1) return 'DE';
  if (lat >= 41.3 && lat <= 51.1 && lng >= -5.2 && lng <= 9.6) return 'FR';
  if (lat >= 16.3 && lat <= 32.2 && lng >= 34.5 && lng <= 55.7) {
    if (lat >= 28.5 && lat <= 30.2 && lng >= 46.5 && lng <= 48.6) return 'KW';
    if (lat >= 22.6 && lat <= 26.2 && lng >= 51.5 && lng <= 56.4) return 'AE';
    if (lat >= 24.4 && lat <= 26.2 && lng >= 50.7 && lng <= 51.7) return 'QA';
    return 'SA';
  }
  if (lat >= 22.0 && lat <= 31.7 && lng >= 24.7 && lng <= 36.9) return 'EG';
  if (lat >= 35.8 && lat <= 42.1 && lng >= 25.6 && lng <= 44.8) return 'TR';
  if (lat >= 30.0 && lat <= 45.6 && lng >= 129.0 && lng <= 146.0) return 'JP';
  if (lat >= -33.8 && lat <= 5.3 && lng >= -74.0 && lng <= -34.7) return 'BR';
  return 'GLOBAL';
}
