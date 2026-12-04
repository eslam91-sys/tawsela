import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createCountryConfigHub } from './countryConfigHub.ts';
import { createPaymentGatewayHub } from './payments/paymentAdapters.ts';
import { createRideDispatchHub } from './rideDispatchHub.ts';
import {
  filterCountries,
  formatE164Phone,
  isStrictE164,
  splitE164Phone,
} from '../src/utils/countries.ts';
import {
  buildDynamicLocationBias,
  extractCountryCodeFromAddressComponents,
} from '../src/utils/geolocation.ts';
import {
  formatCurrency,
  formatDistance,
  formatLocalDateTime,
  getLanguageDirection,
} from '../src/i18n/index.ts';
import { rideToInvoiceInput } from '../src/utils/rideInvoicePdf.ts';

function bootGlobalTestServer() {
  const app = express();
  app.use(express.json());
  const countryConfigHub = createCountryConfigHub(app);
  const paymentRegistry = createPaymentGatewayHub(app);
  const rideHub = createRideDispatchHub(app, {
    verifyAdminToken: () => true,
    extractBearerToken: () => '',
    countryConfigHub,
    tickIntervalMs: 60_000,
  });
  const server = http.createServer(app);
  return {
    server,
    paymentRegistry,
    close: async () => {
      rideHub.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

function listenOnLocalhost(server: http.Server): Promise<string> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

test('Google Maps & Places Autocomplete contain ZERO hardcoded country restrictions', () => {
  const placesFile = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/app/PlacesAutocompleteInput.tsx'),
    'utf8'
  );
  const appFile = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );

  assert.ok(!placesFile.includes('includedRegionCodes'), 'PlacesAutocompleteInput must not restrict region codes');
  assert.ok(!placesFile.includes('componentRestrictions'), 'PlacesAutocompleteInput must not use componentRestrictions');
  assert.ok(!appFile.includes('region="EG"'), 'App.tsx APIProvider must not hardcode region="EG"');

  // Verify soft locationBias works around any coordinates and disables for global center
  const nyBias = buildDynamicLocationBias({ lat: 40.7128, lng: -74.006 });
  assert.deepEqual(nyBias, { center: { lat: 40.7128, lng: -74.006 }, radius: 50_000 });
  assert.equal(buildDynamicLocationBias({ lat: 20, lng: 0 }), undefined);

  // Verify ISO country extraction from both Geocoder and Places New schemas
  assert.equal(
    extractCountryCodeFromAddressComponents([
      { long_name: 'United States', short_name: 'US', types: ['country', 'political'] },
    ]),
    'US'
  );
  assert.equal(
    extractCountryCodeFromAddressComponents([
      { longText: 'Germany', shortText: 'de', types: ['country'] },
    ]),
    'DE'
  );
});

test('International E.164 phone picker, country search, and i18n RTL/LTR utilities work globally', () => {
  assert.equal(formatE164Phone('+1', '(415) 555-2671'), '+14155552671');
  assert.equal(formatE164Phone('+966', '050 123 4567'), '+966501234567');
  assert.equal(formatE164Phone('+49', '0151 2345 6789'), '+4915123456789');
  assert.equal(formatE164Phone('+55', '11 99999-8888'), '+5511999998888');

  assert.equal(isStrictE164('+14155552671'), true);
  assert.equal(isStrictE164('+966501234567'), true);
  assert.equal(isStrictE164('0501234567'), false);

  const splitSa = splitE164Phone('+966501234567');
  assert.equal(splitSa.country.code, 'SA');
  assert.equal(splitSa.nationalNumber, '501234567');

  assert.ok(filterCountries('Germany').some((c) => c.code === 'DE'));
  assert.ok(filterCountries('+966').some((c) => c.code === 'SA'));
  assert.ok(filterCountries('الولايات').some((c) => c.code === 'US'));

  assert.equal(getLanguageDirection('ar'), 'rtl');
  assert.equal(getLanguageDirection('en'), 'ltr');
});

test('Multi-country ride lifecycle across 3 countries (US, SA, DE) + unconfigured Global Fallback (BR)', async () => {
  const ctx = bootGlobalTestServer();
  const baseUrl = await listenOnLocalhost(ctx.server);

  try {
    const scenarios = [
      {
        name: 'United States (USD / miles / America/New_York / Stripe)',
        countryCode: 'US',
        expectedCurrency: 'USD',
        expectedUnit: 'mi' as const,
        expectedGateway: 'stripe',
        phoneE164: '+14155552671',
        timeZone: 'America/New_York',
        lang: 'en' as const,
        pickup: 'Times Square, New York, NY',
        destination: 'JFK International Airport, NY',
        pickupCoords: { lat: 40.758, lng: -73.9855 },
        destCoords: { lat: 40.6413, lng: -73.7781 },
      },
      {
        name: 'Saudi Arabia (SAR / km / Asia/Riyadh / Stripe + GCC Local)',
        countryCode: 'SA',
        expectedCurrency: 'SAR',
        expectedUnit: 'km' as const,
        expectedGateway: 'gcc_local',
        phoneE164: '+966501234567',
        timeZone: 'Asia/Riyadh',
        lang: 'ar' as const,
        pickup: 'برج المملكة، الرياض',
        destination: 'مطار الملك خالد الدولي، الرياض',
        pickupCoords: { lat: 24.7114, lng: 46.6744 },
        destCoords: { lat: 24.9576, lng: 46.6988 },
      },
      {
        name: 'Germany (EUR / km / Europe/Berlin / Stripe + EU SEPA)',
        countryCode: 'DE',
        expectedCurrency: 'EUR',
        expectedUnit: 'km' as const,
        expectedGateway: 'eu_sepa',
        phoneE164: '+4915123456789',
        timeZone: 'Europe/Berlin',
        lang: 'en' as const,
        pickup: 'Brandenburg Gate, Berlin',
        destination: 'Berlin Brandenburg Airport (BER)',
        pickupCoords: { lat: 52.5163, lng: 13.3777 },
        destCoords: { lat: 52.3667, lng: 13.5033 },
      },
      {
        name: 'Brazil unconfigured country (Global Fallback USD / km / America/Sao_Paulo / Stripe)',
        countryCode: 'BR',
        expectedCurrency: 'USD',
        expectedUnit: 'km' as const,
        expectedGateway: 'stripe',
        phoneE164: '+5511999998888',
        timeZone: 'America/Sao_Paulo',
        lang: 'en' as const,
        pickup: 'Avenida Paulista, Sao Paulo',
        destination: 'GRU Airport, Sao Paulo',
        pickupCoords: { lat: -23.5614, lng: -46.6559 },
        destCoords: { lat: -23.4356, lng: -46.4731 },
      },
    ];

    for (const s of scenarios) {
      assert.equal(isStrictE164(s.phoneE164), true, `${s.name} phone must be valid E.164`);

      // 1. Verify dynamic country config (or Global Fallback for BR)
      const cfgRes = await fetch(`${baseUrl}/api/geo/config/${s.countryCode}`);
      assert.equal(cfgRes.status, 200);
      const { config } = (await cfgRes.json()) as {
        config: {
          countryCode: string;
          currency: string;
          distanceUnit: 'km' | 'mi';
          taxRate: number;
          isFallback?: boolean;
        };
      };
      assert.equal(config.currency, s.expectedCurrency);
      assert.equal(config.distanceUnit, s.expectedUnit);
      if (s.countryCode === 'BR') {
        assert.equal(config.isFallback, true, 'Unconfigured country BR must use Global Fallback');
      }

      // 2. Verify Payment Adapter Registry always includes Stripe + expected local gateway
      const payRes = await fetch(
        `${baseUrl}/api/payments/methods?countryCode=${s.countryCode}&currency=${s.expectedCurrency}`
      );
      assert.equal(payRes.status, 200);
      const payBody = (await payRes.json()) as {
        defaultGateway: string;
        gateways: Array<{ id: string }>;
      };
      assert.equal(payBody.defaultGateway, 'stripe');
      assert.ok(
        payBody.gateways.some((g) => g.id === 'stripe'),
        `${s.name} must always include Stripe global gateway`
      );
      assert.ok(
        payBody.gateways.some((g) => g.id === s.expectedGateway),
        `${s.name} must include gateway ${s.expectedGateway}`
      );

      // 3. Create ride in that country and verify dynamic fare, tax, UTC timestamp, and regional matching
      const rideRes = await fetch(`${baseUrl}/api/rides`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `global-${s.countryCode}-${Date.now()}`,
          countryCode: s.countryCode,
          riderName: `Rider ${s.countryCode}`,
          pickup: s.pickup,
          destination: s.destination,
          pickupCoords: s.pickupCoords,
          destCoords: s.destCoords,
          tier: 'comfort',
          paymentMethod: 'card',
          lang: s.lang,
        }),
      });
      assert.equal(rideRes.status, 201, `${s.name} ride creation failed`);
      const { ride } = (await rideRes.json()) as {
        ride: {
          id: string;
          countryCode: string;
          currency: string;
          distanceKm: number;
          distanceUnit: 'km' | 'mi';
          subtotalAmount: number;
          taxAmount: number;
          commissionAmount: number;
          fareAmount: number;
          pinCode: string;
          createdAt: string;
          driverName: string;
          pickup: string;
          destination: string;
          tier: 'comfort';
          paymentMethod: 'card';
        };
      };

      assert.equal(ride.countryCode, s.countryCode);
      assert.equal(ride.currency, s.expectedCurrency);
      assert.equal(ride.distanceUnit, s.expectedUnit);
      assert.ok(ride.fareAmount >= ride.subtotalAmount, 'Total fare must include tax');
      assert.ok(ride.taxAmount >= 0 && ride.commissionAmount > 0);
      assert.ok(ride.createdAt.endsWith('Z'), 'Server timestamp must be stored in UTC ISO-8601');

      // 4. Verify Intl.NumberFormat currency, distance unit, timezone localization, and PDF invoice payload
      const formattedPrice = formatCurrency(ride.fareAmount, ride.currency, s.lang);
      assert.ok(formattedPrice.length > 0);
      const formattedDist = formatDistance(ride.distanceKm, ride.distanceUnit, s.lang);
      assert.ok(
        s.expectedUnit === 'mi'
          ? formattedDist.includes('mi') || formattedDist.includes('ميل')
          : formattedDist.includes('km') || formattedDist.includes('كم')
      );
      const localTime = formatLocalDateTime(ride.createdAt, s.lang, s.timeZone);
      assert.ok(localTime.length > 4);

      const invoiceData = rideToInvoiceInput(
        {
          id: ride.id,
          countryCode: ride.countryCode,
          pickup: ride.pickup,
          destination: ride.destination,
          fareAmount: ride.fareAmount,
          taxAmount: ride.taxAmount,
          currency: ride.currency,
          distanceKm: ride.distanceKm,
          distanceUnit: ride.distanceUnit,
          tier: ride.tier,
          paymentMethod: ride.paymentMethod,
          driverName: ride.driverName,
          timestamp: ride.createdAt,
          createdAtUtc: ride.createdAt,
          status: 'completed',
          rating: 5,
        },
        `Rider ${s.countryCode}`
      );
      assert.equal(invoiceData.currency, s.expectedCurrency);
      assert.equal(invoiceData.distanceUnit, s.expectedUnit);

      // 5. Execute payment intent & confirmation via country adapter
      const intentRes = await fetch(`${baseUrl}/api/payments/intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rideId: ride.id,
          amount: ride.fareAmount,
          currency: ride.currency,
          countryCode: ride.countryCode,
          gatewayId: s.expectedGateway,
          methodId: s.expectedGateway === 'stripe' ? 'stripe_card' : 'local',
        }),
      });
      assert.equal(intentRes.status, 201);
      const { intent } = (await intentRes.json()) as {
        intent: { intentId: string; gatewayId: string; currency: string; createdAtUtc: string };
      };
      assert.equal(intent.gatewayId, s.expectedGateway);
      assert.equal(intent.currency, s.expectedCurrency);
      assert.ok(intent.createdAtUtc.endsWith('Z'));

      const confirmRes = await fetch(`${baseUrl}/api/payments/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intentId: intent.intentId }),
      });
      assert.equal(confirmRes.status, 200);
      const confirmBody = (await confirmRes.json()) as { intent: { status: string } };
      assert.equal(confirmBody.intent.status, 'succeeded');
    }
  } finally {
    await ctx.close();
  }
});
