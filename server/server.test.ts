import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { WebSocket } from 'ws';
import {
  CAIRO_DEFAULT_DEST,
  CAIRO_DEFAULT_PICKUP,
  calculateServerFare,
  computeGeographicBearing,
  createRideDispatchHub,
  haversineKm,
} from './rideDispatchHub.ts';
import { createAiAssistantHub } from './aiAssistant.ts';
import { createAdminOpsHub } from './adminOpsHub.ts';
import { createSupportChatHub } from './supportChatHub.ts';
import { buildRideInvoiceFilename, rideToInvoiceInput } from '../src/utils/rideInvoicePdf.ts';

function createTestServer() {
  const app = express();
  app.use(express.json());

  const adminToken = 'test-admin-hmac-token';
  const verifyAdminToken = (t: unknown) => t === adminToken;
  const issueAdminToken = () => ({ token: adminToken, expiresAt: Date.now() + 60_000 });
  const extractBearerToken = (h: string | undefined) =>
    h && h.startsWith('Bearer ') ? h.slice(7).trim() : '';

  const rideHub = createRideDispatchHub(app, {
    verifyAdminToken,
    extractBearerToken,
    tickIntervalMs: 60_000,
  });
  const supportHub = createSupportChatHub(app, {
    isAllowedOrigin: () => true,
    issueAdminToken,
    verifyAdminToken,
    extractBearerToken,
  });
  createAiAssistantHub(app);
  createAdminOpsHub(app, { verifyAdminToken, extractBearerToken });

  const server = http.createServer(app);
  server.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath === '/ws/fleet') {
      rideHub.wss.handleUpgrade(req, socket, head, (ws) => {
        rideHub.wss.emit('connection', ws, req);
      });
    } else if (urlPath === '/ws/support-chat') {
      supportHub.wss.handleUpgrade(req, socket, head, (ws) => {
        supportHub.wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  return {
    server,
    adminToken,
    close: async () => {
      rideHub.close();
      supportHub.wss.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

function listenEphemeral(server: http.Server): Promise<{ baseUrl: string; wsBase: string }> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        wsBase: `ws://127.0.0.1:${addr.port}`,
      });
    });
  });
}

function waitForWsMessage(
  ws: WebSocket,
  predicate: (msg: Record<string, unknown>) => boolean,
  timeoutMs = 3000
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);
    const onMessage = (raw: Buffer | string) => {
      try {
        const parsed = JSON.parse(raw.toString()) as Record<string, unknown>;
        if (predicate(parsed)) {
          clearTimeout(timer);
          ws.off('message', onMessage);
          resolve(parsed);
        }
      } catch {
        // Ignore non-JSON
      }
    };
    ws.on('message', onMessage);
  });
}

test('calculateServerFare computes accurate tier, surge, and promo fares', () => {
  const pricing = {
    baseFare: 20,
    perKmRate: 6,
    standardMultiplier: 1.0,
    comfortMultiplier: 1.3,
    flashMultiplier: 1.5,
  };

  const std = calculateServerFare({
    distanceKm: 10,
    tier: 'standard',
    pricing,
    surgeMultiplier: 1,
    lang: 'en',
  });
  assert.equal(std.fareAmount, 80); // 20 + 10*6
  assert.equal(std.currency, 'EGP');

  const surgedPromo = calculateServerFare({
    distanceKm: 10,
    tier: 'flash',
    pricing,
    surgeMultiplier: 1.5,
    promoCode: 'TAWSEELA20',
    lang: 'ar',
  });
  // base=80 * 1.5 (flash) * 1.5 (surge) = 180; 20% discount = 36 (<= 50 cap) -> 144
  assert.equal(surgedPromo.baseFareAmount, 180);
  assert.equal(surgedPromo.promoDiscountAmount, 36);
  assert.equal(surgedPromo.fareAmount, 144);
  assert.equal(surgedPromo.appliedPromoCode, 'TAWSEELA20');
  assert.equal(surgedPromo.currency, 'ج.م');
});

test('haversineKm and computeGeographicBearing compute accurate Cairo geometry', () => {
  const km = haversineKm(CAIRO_DEFAULT_PICKUP, CAIRO_DEFAULT_DEST);
  assert.ok(km > 15 && km < 25, `Expected Tahrir->Airport ~18.5km, got ${km}`);

  assert.equal(computeGeographicBearing({ lat: 30.0, lng: 31.0 }, { lat: 30.1, lng: 31.0 }), 0);
  assert.equal(computeGeographicBearing({ lat: 30.0, lng: 31.0 }, { lat: 30.0, lng: 31.1 }), 90);
  assert.equal(computeGeographicBearing({ lat: 30.1, lng: 31.0 }, { lat: 30.0, lng: 31.0 }), 180);
  assert.equal(computeGeographicBearing({ lat: 30.0, lng: 31.1 }, { lat: 30.0, lng: 31.0 }), 270);
});

test('Atomic nearest-driver matching prevents double-booking under concurrent requests and enforces PIN', async () => {
  const ctx = createTestServer();
  const { baseUrl } = await listenEphemeral(ctx.server);

  try {
    // 1. Fire 6 simultaneous ride requests while 5 Cairo captains are online
    const concurrentRequests = Array.from({ length: 6 }, (_, i) =>
      fetch(`${baseUrl}/api/rides`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `race-key-${i}`,
          riderName: `Rider ${i}`,
          pickup: 'ميدان التحرير، القاهرة',
          destination: 'مطار القاهرة الدولي',
          pickupCoords: { lat: 30.0444 + i * 0.001, lng: 31.2357 },
          destCoords: CAIRO_DEFAULT_DEST,
          tier: 'flash',
          paymentMethod: 'card',
          lang: 'ar',
        }),
      }).then(async (r) => ({ status: r.status, body: (await r.json()) as Record<string, unknown> }))
    );

    const results = await Promise.all(concurrentRequests);
    const created = results.filter((r) => r.status === 201);
    const rejected = results.filter((r) => r.status === 409);

    assert.equal(created.length, 5, 'Exactly 5 available captains should be matched');
    assert.equal(rejected.length, 1, '6th concurrent request must get 409 NO_CAPTAINS_AVAILABLE');

    const driverIds = new Set(created.map((r) => (r.body.ride as { driverId: string }).driverId));
    assert.equal(driverIds.size, 5, 'No two concurrent rides may share the same captain');

    // 2. Idempotency replay returns same ride without double-booking
    const replayRes = await fetch(`${baseUrl}/api/rides`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: 'race-key-0',
        riderName: 'Rider 0',
        pickup: 'ميدان التحرير، القاهرة',
        destination: 'مطار القاهرة الدولي',
      }),
    });
    assert.equal(replayRes.status, 200);
    const replayBody = (await replayRes.json()) as { ride: { id: string }; deduplicated: boolean };
    assert.equal(replayBody.deduplicated, true);
    assert.equal(replayBody.ride.id, (created[0].body.ride as { id: string }).id);

    // 3. Enforce PIN verification before starting trip
    const firstRide = created[0].body.ride as { id: string; pinCode: string };
    assert.match(firstRide.pinCode, /^\d{4}$/);

    // Advance matching -> arriving -> arrived
    let stageRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/stage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'arriving' }),
    });
    assert.equal(stageRes.status, 200);

    stageRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/stage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'arrived' }),
    });
    assert.equal(stageRes.status, 200);

    // Starting in-progress without PIN must fail
    const noPinRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/stage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'in-progress' }),
    });
    assert.equal(noPinRes.status, 400);

    // Wrong PIN must fail
    const badPinRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '0000' === firstRide.pinCode ? '1111' : '0000' }),
    });
    assert.equal(badPinRes.status, 400);

    // Correct PIN succeeds and transitions to in-progress
    const okPinRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: firstRide.pinCode }),
    });
    assert.equal(okPinRes.status, 200);
    const okPinBody = (await okPinRes.json()) as { verified: boolean; ride: { stage: string; pinVerified: boolean } };
    assert.equal(okPinBody.verified, true);
    assert.equal(okPinBody.ride.stage, 'in-progress');
    assert.equal(okPinBody.ride.pinVerified, true);

    // Complete ride, rate it, and verify captain is released for a new booking
    const doneRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/stage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'completed' }),
    });
    assert.equal(doneRes.status, 200);

    const rateRes = await fetch(`${baseUrl}/api/rides/${firstRide.id}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: 5 }),
    });
    assert.equal(rateRes.status, 200);

    const nextBookingRes = await fetch(`${baseUrl}/api/rides`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pickup: 'المعادي',
        destination: 'التجمع الخامس',
      }),
    });
    assert.equal(nextBookingRes.status, 201, 'Released captain must be available for next booking');
  } finally {
    await ctx.close();
  }
});

test('WebSocket /ws/fleet broadcasts live driver coordinates & bearing, and /ws/support-chat relays messages', async () => {
  const ctx = createTestServer();
  const { wsBase } = await listenEphemeral(ctx.server);

  try {
    // 1. Fleet WebSocket test
    const ws1 = new WebSocket(`${wsBase}/ws/fleet`);
    const snapshotPromise = waitForWsMessage(ws1, (m) => m.type === 'fleet:snapshot');
    const snapshot = await snapshotPromise;
    assert.ok(Array.isArray(snapshot.vehicles) && snapshot.vehicles.length >= 5);

    const ws2 = new WebSocket(`${wsBase}/ws/fleet`);
    await waitForWsMessage(ws2, (m) => m.type === 'fleet:snapshot');

    const updatePromise = waitForWsMessage(
      ws2,
      (m) =>
        m.type === 'fleet:update' &&
        (m.vehicle as { driverId?: string })?.driverId === 'cap-1'
    );

    ws1.send(
      JSON.stringify({
        type: 'driver:location',
        driverId: 'cap-1',
        lat: 30.0555,
        lng: 31.2444,
        bearing: 135,
        speedKmh: 52,
      })
    );

    const updateMsg = await updatePromise;
    const veh = updateMsg.vehicle as { lat: number; lng: number; headingDeg: number; speedKmh: number };
    assert.equal(veh.lat, 30.0555);
    assert.equal(veh.lng, 31.2444);
    assert.equal(veh.headingDeg, 135);
    assert.equal(veh.speedKmh, 52);

    ws1.close();
    ws2.close();

    // 2. Support Chat WebSocket test
    const customerWs = new WebSocket(`${wsBase}/ws/support-chat`);
    await new Promise<void>((resolve) => customerWs.once('open', () => resolve()));
    const initPromise = waitForWsMessage(customerWs, (m) => m.type === 'customer:init');
    customerWs.send(
      JSON.stringify({
        type: 'customer:join',
        threadId: 'chat_test_001',
        clientSecret: 'secret_1234567890',
        customerName: 'أحمد اختبار',
        customerRole: 'rider',
      })
    );
    await initPromise;

    const msgPromise = waitForWsMessage(customerWs, (m) => m.type === 'message:new');
    customerWs.send(
      JSON.stringify({
        type: 'message:send',
        threadId: 'chat_test_001',
        messageId: 'msg_test_01',
        text: 'مرحباً أحتاج مساعدة في فاتورة الرحلة',
      })
    );
    const relayed = await msgPromise;
    assert.equal(
      (relayed.message as { text: string }).text,
      'مرحباً أحتاج مساعدة في فاتورة الرحلة'
    );
    customerWs.close();
  } finally {
    await ctx.close();
  }
});

test('Server-only AI Assistant, Driver KYC review, Emergency SOS, and PDF invoice helpers work securely', async () => {
  const ctx = createTestServer();
  const { baseUrl, } = await listenEphemeral(ctx.server);

  try {
    // 1. AI Assistant rejects empty message and returns safe bilingual reply
    const badAi = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ', lang: 'ar' }),
    });
    assert.equal(badAi.status, 400);

    const okAi = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'كيف يعمل رمز التحقق PIN؟', lang: 'ar' }),
    });
    assert.equal(okAi.status, 200);
    const aiBody = (await okAi.json()) as { reply: string; source: string };
    assert.ok(aiBody.reply.includes('PIN'));

    // 2. KYC submission cannot self-approve; Admin can approve
    const kycSubmit = await fetch(`${baseUrl}/api/kyc/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        captainUid: 'cap-new-99',
        captainName: 'سعيد محمود',
        phone: '+201001112233',
        nationalIdNumber: '29501010101234',
        driverLicenseNumber: 'DL-EG-991100',
        vehicleRegistrationNumber: 'VR-CAIRO-9911',
        vehicleModel: 'تويوتا كورولا 2024',
        vehiclePlate: 'م ص ر 9911',
        status: 'approved', // Attempted self-approval must be ignored
      }),
    });
    assert.equal(kycSubmit.status, 201);
    const submittedKyc = (await kycSubmit.json()) as { kyc: { id: string; status: string } };
    assert.equal(submittedKyc.kyc.status, 'pending');

    const kycApprove = await fetch(`${baseUrl}/api/admin/kyc/${submittedKyc.kyc.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ctx.adminToken}`,
      },
      body: JSON.stringify({ status: 'approved', reviewNote: 'Verified' }),
    });
    assert.equal(kycApprove.status, 200);
    const approvedBody = (await kycApprove.json()) as { kyc: { status: string } };
    assert.equal(approvedBody.kyc.status, 'approved');

    // 3. SOS create & admin resolve
    const sosRes = await fetch(`${baseUrl}/api/sos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rideId: 'ride-sos-test',
        reporterName: 'سارة',
        driverName: 'كريم',
        reason: 'اختبار بلاغ طوارئ',
        lat: 30.0444,
        lng: 31.2357,
      }),
    });
    assert.equal(sosRes.status, 201);
    const sosCreated = (await sosRes.json()) as { alert: { id: string; status: string } };
    assert.equal(sosCreated.alert.status, 'open');

    const sosResolve = await fetch(`${baseUrl}/api/admin/sos/${sosCreated.alert.id}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNote: 'Safe' }),
    });
    assert.equal(sosResolve.status, 200);
    const sosResolved = (await sosResolve.json()) as { alert: { status: string } };
    assert.equal(sosResolved.alert.status, 'resolved');

    // 4. PDF Invoice filename & data normalization
    assert.equal(buildRideInvoiceFilename('TW-9041/bad'), 'tawseela-invoice-TW-9041bad.pdf');
    const invoiceData = rideToInvoiceInput(
      {
        id: 'ride-1',
        code: 'TW-1001',
        pickup: 'المعادي',
        destination: 'التجمع الخامس',
        fareAmount: 120,
        currency: 'ج.م',
        distanceKm: 14.2,
        tier: 'comfort',
        paymentMethod: 'card',
        driverName: 'كريم المنصوري',
        timestamp: 'الآن',
        status: 'completed',
        rating: 5,
      },
      'أحمد سامي'
    );
    assert.equal(invoiceData.currency, 'EGP');
    assert.equal(invoiceData.fareAmount, 120);
  } finally {
    await ctx.close();
  }
});
