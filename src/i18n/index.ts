import type { DistanceUnit } from '../utils/countries.ts';
import { arMessages } from './locales/ar.ts';
import { enMessages } from './locales/en.ts';

export type SupportedLocaleCode = 'ar' | 'en';

export interface LanguageMetadata {
  code: SupportedLocaleCode;
  bcp47: string;
  label: string;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
}

export const SUPPORTED_LANGUAGES: Record<SupportedLocaleCode, LanguageMetadata> = {
  ar: {
    code: 'ar',
    bcp47: 'ar',
    label: 'Arabic',
    nativeLabel: 'العربية',
    dir: 'rtl',
  },
  en: {
    code: 'en',
    bcp47: 'en-US',
    label: 'English',
    nativeLabel: 'English',
    dir: 'ltr',
  },
};

type MessagesSchema = typeof enMessages;

const CATALOGS: Record<SupportedLocaleCode, MessagesSchema> = {
  ar: arMessages as unknown as MessagesSchema,
  en: enMessages,
};

export function getLanguageDirection(lang: string): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

export function getLocaleMetadata(lang: string): LanguageMetadata {
  return lang === 'en' ? SUPPORTED_LANGUAGES.en : SUPPORTED_LANGUAGES.ar;
}

export function getMessages(lang: string): MessagesSchema {
  return lang === 'en' ? CATALOGS.en : CATALOGS.ar;
}

/**
 * Normalizes legacy currency symbols (e.g. 'ج.م') into ISO 4217 currency codes.
 */
export function normalizeIsoCurrency(currency?: string): string {
  const raw = (currency ?? '').trim();
  if (!raw) return 'USD';
  if (raw === 'ج.م') return 'EGP';
  if (raw === 'د.ك') return 'KWD';
  if (raw === 'ر.س') return 'SAR';
  const upper = raw.toUpperCase();
  if (/^[A-Z]{3}$/.test(upper)) return upper;
  return 'USD';
}

/**
 * Formats any monetary amount using Intl.NumberFormat based on ISO 4217 currency and user locale.
 */
export function formatCurrency(
  amount: number,
  currencyCode = 'USD',
  lang: string = 'en'
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const iso = normalizeIsoCurrency(currencyCode);
  const bcp47 = getLocaleMetadata(lang).bcp47;
  try {
    return new Intl.NumberFormat(bcp47, {
      style: 'currency',
      currency: iso,
      minimumFractionDigits: iso === 'KWD' || iso === 'BHD' || iso === 'OMR' || iso === 'JOD' ? 3 : 2,
      maximumFractionDigits: iso === 'KWD' || iso === 'BHD' || iso === 'OMR' || iso === 'JOD' ? 3 : 2,
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toFixed(2)} ${iso}`;
  }
}

/**
 * Converts km into miles when unit === 'mi' and formats cleanly for the active locale.
 */
export function convertKmToUnit(distanceKm: number, unit: DistanceUnit = 'km'): number {
  const safe = Number.isFinite(distanceKm) && distanceKm >= 0 ? distanceKm : 0;
  return unit === 'mi'
    ? Number((safe * 0.621371).toFixed(1))
    : Number(safe.toFixed(1));
}

export function formatDistance(
  distanceKm: number,
  unit: DistanceUnit = 'km',
  lang: string = 'en'
): string {
  const val = convertKmToUnit(distanceKm, unit);
  const msgs = getMessages(lang);
  const label = unit === 'mi' ? msgs.pricing.miUnit : msgs.pricing.kmUnit;
  return `${val} ${label}`;
}

/**
 * Formats a UTC ISO-8601 timestamp into the user's local device timezone (or an explicit IANA timezone).
 */
export function formatLocalDateTime(
  utcIso: string,
  lang: string = 'en',
  timeZone?: string
): string {
  const date = new Date(utcIso);
  if (Number.isNaN(date.getTime())) {
    return utcIso;
  }
  const bcp47 = getLocaleMetadata(lang).bcp47;
  try {
    return new Intl.DateTimeFormat(bcp47, {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatLocalTimeOnly(
  utcIso: string,
  lang: string = 'en',
  timeZone?: string
): string {
  const date = new Date(utcIso);
  if (Number.isNaN(date.getTime())) {
    return utcIso;
  }
  const bcp47 = getLocaleMetadata(lang).bcp47;
  try {
    return new Intl.DateTimeFormat(bcp47, {
      hour: '2-digit',
      minute: '2-digit',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}
