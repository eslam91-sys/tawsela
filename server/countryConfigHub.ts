import type express from 'express';
import {
  GLOBAL_DEFAULT_MAP_CENTER,
  GLOBAL_DEFAULT_MAP_ZOOM,
  findCountryByCode,
  type DistanceUnit,
} from '../src/utils/countries.ts';

export interface CountryServiceConfig {
  /** ISO 3166-1 alpha-2 country code or 'GLOBAL' */
  countryCode: string;
  zoneName: string;
  /** ISO 4217 currency code (e.g. USD, EUR, SAR, EGP, KWD, GBP) */
  currency: string;
  distanceUnit: DistanceUnit;
  baseFare: number;
  /** Rate per distanceUnit (km or mi depending on distanceUnit) */
  perDistanceUnitRate: number;
  perMinuteRate: number;
  minimumFare: number;
  standardMultiplier: number;
  comfortMultiplier: number;
  flashMultiplier: number;
  /** Fractional tax rate (e.g. 0.15 = 15% VAT) */
  taxRate: number;
  /** Fractional platform commission rate (e.g. 0.15 = 15%) */
  commissionRate: number;
  surgeMultiplier: number;
  isFallback?: boolean;
  updatedAtUtc: string;
}

export const GLOBAL_FALLBACK_CONFIG: CountryServiceConfig = {
  countryCode: 'GLOBAL',
  zoneName: 'Global Standard Zone',
  currency: 'USD',
  distanceUnit: 'km',
  baseFare: 3.0,
  perDistanceUnitRate: 1.25,
  perMinuteRate: 0.25,
  minimumFare: 5.0,
  standardMultiplier: 1.0,
  comfortMultiplier: 1.3,
  flashMultiplier: 1.55,
  taxRate: 0.08,
  commissionRate: 0.15,
  surgeMultiplier: 1.0,
  isFallback: true,
  updatedAtUtc: '2026-01-01T00:00:00.000Z',
};

function buildInitialCountryConfigs(): Map<string, CountryServiceConfig> {
  const nowUtc = new Date().toISOString();
  const seeds: CountryServiceConfig[] = [
    { ...GLOBAL_FALLBACK_CONFIG, updatedAtUtc: nowUtc },
    {
      countryCode: 'US',
      zoneName: 'United States',
      currency: 'USD',
      distanceUnit: 'mi',
      baseFare: 3.5,
      perDistanceUnitRate: 1.85,
      perMinuteRate: 0.35,
      minimumFare: 7.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.35,
      flashMultiplier: 1.6,
      taxRate: 0.085,
      commissionRate: 0.18,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'GB',
      zoneName: 'United Kingdom',
      currency: 'GBP',
      distanceUnit: 'mi',
      baseFare: 3.0,
      perDistanceUnitRate: 1.75,
      perMinuteRate: 0.3,
      minimumFare: 6.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.32,
      flashMultiplier: 1.55,
      taxRate: 0.2,
      commissionRate: 0.18,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'DE',
      zoneName: 'Germany (EU)',
      currency: 'EUR',
      distanceUnit: 'km',
      baseFare: 3.2,
      perDistanceUnitRate: 1.45,
      perMinuteRate: 0.28,
      minimumFare: 6.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.3,
      flashMultiplier: 1.5,
      taxRate: 0.19,
      commissionRate: 0.16,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'FR',
      zoneName: 'France (EU)',
      currency: 'EUR',
      distanceUnit: 'km',
      baseFare: 3.0,
      perDistanceUnitRate: 1.4,
      perMinuteRate: 0.3,
      minimumFare: 6.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.3,
      flashMultiplier: 1.5,
      taxRate: 0.2,
      commissionRate: 0.16,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'SA',
      zoneName: 'Saudi Arabia',
      currency: 'SAR',
      distanceUnit: 'km',
      baseFare: 8.0,
      perDistanceUnitRate: 2.1,
      perMinuteRate: 0.45,
      minimumFare: 14.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.35,
      flashMultiplier: 1.55,
      taxRate: 0.15,
      commissionRate: 0.15,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'AE',
      zoneName: 'United Arab Emirates',
      currency: 'AED',
      distanceUnit: 'km',
      baseFare: 10.0,
      perDistanceUnitRate: 2.3,
      perMinuteRate: 0.5,
      minimumFare: 15.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.35,
      flashMultiplier: 1.6,
      taxRate: 0.05,
      commissionRate: 0.15,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'KW',
      zoneName: 'Kuwait',
      currency: 'KWD',
      distanceUnit: 'km',
      baseFare: 1.0,
      perDistanceUnitRate: 0.28,
      perMinuteRate: 0.06,
      minimumFare: 1.5,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.3,
      flashMultiplier: 1.55,
      taxRate: 0.0,
      commissionRate: 0.14,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
    {
      countryCode: 'EG',
      zoneName: 'Egypt',
      currency: 'EGP',
      distanceUnit: 'km',
      baseFare: 18.0,
      perDistanceUnitRate: 6.2,
      perMinuteRate: 0.95,
      minimumFare: 25.0,
      standardMultiplier: 1.0,
      comfortMultiplier: 1.32,
      flashMultiplier: 1.55,
      taxRate: 0.14,
      commissionRate: 0.15,
      surgeMultiplier: 1.0,
      updatedAtUtc: nowUtc,
    },
  ];

  const map = new Map<string, CountryServiceConfig>();
  for (const cfg of seeds) {
    map.set(cfg.countryCode, cfg);
  }
  return map;
}

export interface CountryConfigHub {
  resolveConfig: (countryCode?: string) => CountryServiceConfig;
  listConfigs: () => CountryServiceConfig[];
  upsertConfig: (countryCode: string, patch: Partial<CountryServiceConfig>) => CountryServiceConfig;
}

export function createCountryConfigHub(app?: express.Express): CountryConfigHub {
  const configs = buildInitialCountryConfigs();

  const resolveConfig = (countryCode?: string): CountryServiceConfig => {
    const code = (countryCode ?? '').trim().toUpperCase();
    if (code && configs.has(code)) {
      return { ...configs.get(code)!, isFallback: code === 'GLOBAL' };
    }
    const base = configs.get('GLOBAL') ?? GLOBAL_FALLBACK_CONFIG;
    return {
      ...base,
      countryCode: /^[A-Z]{2}$/.test(code) ? code : 'GLOBAL',
      zoneName: /^[A-Z]{2}$/.test(code)
        ? `${findCountryByCode(code)?.nameEn ?? code} (Global Tariff)`
        : base.zoneName,
      isFallback: true,
    };
  };

  const listConfigs = (): CountryServiceConfig[] => Array.from(configs.values());

  const upsertConfig = (
    rawCode: string,
    patch: Partial<CountryServiceConfig>
  ): CountryServiceConfig => {
    const code = rawCode.trim().toUpperCase();
    const safeCode = code === 'GLOBAL' || /^[A-Z]{2}$/.test(code) ? code : 'GLOBAL';
    const current = configs.get(safeCode) ?? {
      ...GLOBAL_FALLBACK_CONFIG,
      countryCode: safeCode,
      zoneName: findCountryByCode(safeCode)?.nameEn ?? safeCode,
      isFallback: safeCode === 'GLOBAL',
    };

    const currency =
      typeof patch.currency === 'string' && /^[A-Z]{3}$/.test(patch.currency.trim().toUpperCase())
        ? patch.currency.trim().toUpperCase()
        : current.currency;
    const distanceUnit: DistanceUnit =
      patch.distanceUnit === 'mi' || patch.distanceUnit === 'km'
        ? patch.distanceUnit
        : current.distanceUnit;

    const updated: CountryServiceConfig = {
      ...current,
      countryCode: safeCode,
      zoneName:
        typeof patch.zoneName === 'string' && patch.zoneName.trim().length >= 2
          ? patch.zoneName.trim().slice(0, 80)
          : current.zoneName,
      currency,
      distanceUnit,
      baseFare: Math.max(0.5, Math.min(5000, Number(patch.baseFare ?? current.baseFare) || current.baseFare)),
      perDistanceUnitRate: Math.max(
        0.05,
        Math.min(1000, Number(patch.perDistanceUnitRate ?? current.perDistanceUnitRate) || current.perDistanceUnitRate)
      ),
      perMinuteRate: Math.max(
        0,
        Math.min(500, Number(patch.perMinuteRate ?? current.perMinuteRate) || current.perMinuteRate)
      ),
      minimumFare: Math.max(
        1,
        Math.min(5000, Number(patch.minimumFare ?? current.minimumFare) || current.minimumFare)
      ),
      standardMultiplier: Math.max(
        0.5,
        Math.min(5, Number(patch.standardMultiplier ?? current.standardMultiplier) || current.standardMultiplier)
      ),
      comfortMultiplier: Math.max(
        0.5,
        Math.min(5, Number(patch.comfortMultiplier ?? current.comfortMultiplier) || current.comfortMultiplier)
      ),
      flashMultiplier: Math.max(
        0.5,
        Math.min(5, Number(patch.flashMultiplier ?? current.flashMultiplier) || current.flashMultiplier)
      ),
      taxRate: Math.max(0, Math.min(0.4, Number(patch.taxRate ?? current.taxRate) ?? current.taxRate)),
      commissionRate: Math.max(
        0,
        Math.min(0.5, Number(patch.commissionRate ?? current.commissionRate) ?? current.commissionRate)
      ),
      surgeMultiplier: Math.max(
        1,
        Math.min(5, Number(patch.surgeMultiplier ?? current.surgeMultiplier) || current.surgeMultiplier)
      ),
      isFallback: safeCode === 'GLOBAL',
      updatedAtUtc: new Date().toISOString(),
    };

    configs.set(safeCode, updated);
    return updated;
  };

  if (app) {
    app.get('/api/geo/configs', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ configs: listConfigs() });
    });

    app.get('/api/geo/config/:countryCode', (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const config = resolveConfig(req.params.countryCode);
      res.json({ config });
    });

    app.put('/api/admin/country-configs/:countryCode', (req, res) => {
      const code = req.params.countryCode.trim().toUpperCase();
      if (code !== 'GLOBAL' && !/^[A-Z]{2}$/.test(code)) {
        res.status(400).json({ error: 'Country code must be ISO 3166-1 alpha-2 or GLOBAL.' });
        return;
      }
      const updated = upsertConfig(code, (req.body ?? {}) as Partial<CountryServiceConfig>);
      res.json({ config: updated });
    });

    // Edge/Proxy IP country lookup with neutral global fallback (never single-country locked)
    app.get('/api/geo/ip', (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const headerCountry = (
        req.headers['cf-ipcountry'] ||
        req.headers['x-vercel-ip-country'] ||
        req.headers['x-appengine-country'] ||
        req.headers['x-country-code'] ||
        ''
      )
        .toString()
        .trim()
        .toUpperCase();

      const matched = /^[A-Z]{2}$/.test(headerCountry)
        ? findCountryByCode(headerCountry)
        : undefined;

      if (matched) {
        res.json({
          countryCode: matched.code,
          lat: matched.defaultCenter.lat,
          lng: matched.defaultCenter.lng,
          zoom: 11,
          source: 'ip',
          timestampUtc: new Date().toISOString(),
        });
        return;
      }

      res.json({
        countryCode: 'GLOBAL',
        lat: GLOBAL_DEFAULT_MAP_CENTER.lat,
        lng: GLOBAL_DEFAULT_MAP_CENTER.lng,
        zoom: GLOBAL_DEFAULT_MAP_ZOOM,
        source: 'global-fallback',
        timestampUtc: new Date().toISOString(),
      });
    });
  }

  return { resolveConfig, listConfigs, upsertConfig };
}
