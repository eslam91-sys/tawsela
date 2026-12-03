import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPageSize,
  createTtlCache,
  decodeRoutePolyline,
  DEFAULT_PAGE_SIZE,
  encodeRoutePolyline,
  haversineDistanceMeters,
  MAX_PAGE_SIZE,
  paginateByCursor,
  shouldPersistDriverGpsUpdate,
} from './performance.ts';

test('clampPageSize enforces default (20) and hard max (100)', () => {
  assert.equal(clampPageSize(undefined), DEFAULT_PAGE_SIZE);
  assert.equal(clampPageSize(0), DEFAULT_PAGE_SIZE);
  assert.equal(clampPageSize(-10), DEFAULT_PAGE_SIZE);
  assert.equal(clampPageSize(NaN), DEFAULT_PAGE_SIZE);
  assert.equal(clampPageSize(25), 25);
  assert.equal(clampPageSize(250), MAX_PAGE_SIZE);
});

test('paginateByCursor returns deterministic slices with cursor tie-breaker and hasMore', () => {
  const items = Array.from({ length: 45 }, (_, i) => ({
    id: `ride-${i + 1}`,
    fare: 50 + i,
  }));

  const page1 = paginateByCursor(items, { limit: 20 });
  assert.equal(page1.items.length, 20);
  assert.equal(page1.items[0].id, 'ride-1');
  assert.equal(page1.items[19].id, 'ride-20');
  assert.equal(page1.nextCursor, 'ride-20');
  assert.equal(page1.hasMore, true);

  const page2 = paginateByCursor(items, { cursorId: page1.nextCursor, limit: 20 });
  assert.equal(page2.items.length, 20);
  assert.equal(page2.items[0].id, 'ride-21');
  assert.equal(page2.items[19].id, 'ride-40');
  assert.equal(page2.nextCursor, 'ride-40');
  assert.equal(page2.hasMore, true);

  const page3 = paginateByCursor(items, { cursorId: page2.nextCursor, limit: 20 });
  assert.equal(page3.items.length, 5);
  assert.equal(page3.items[0].id, 'ride-41');
  assert.equal(page3.nextCursor, null);
  assert.equal(page3.hasMore, false);
});

test('shouldPersistDriverGpsUpdate skips writes when movement < 5m and interval < 15s', () => {
  const base = { lat: 30.0444, lng: 31.2357, timestampMs: 1_000_000 };

  // First sample always writes
  assert.equal(shouldPersistDriverGpsUpdate(null, base), true);

  // Negligible jitter (~1.1m) after 4s -> skip write
  const tinyMove = { lat: 30.04441, lng: 31.2357, timestampMs: 1_004_000 };
  assert.ok(haversineDistanceMeters(base, tinyMove) < 5);
  assert.equal(shouldPersistDriverGpsUpdate(base, tinyMove), false);

  // Same tiny position after 15s -> persist heartbeat
  const afterInterval = { lat: 30.04441, lng: 31.2357, timestampMs: 1_015_000 };
  assert.equal(shouldPersistDriverGpsUpdate(base, afterInterval), true);

  // Meaningful movement (~11m) after 3s -> persist immediately
  const realMove = { lat: 30.0445, lng: 31.2357, timestampMs: 1_003_000 };
  assert.ok(haversineDistanceMeters(base, realMove) >= 5);
  assert.equal(shouldPersistDriverGpsUpdate(base, realMove), true);
});

test('encodeRoutePolyline and decodeRoutePolyline round-trip Cairo route coordinates accurately', () => {
  const route = [
    { lat: 30.04442, lng: 31.23571 },
    { lat: 30.05611, lng: 31.23944 },
    { lat: 30.12194, lng: 31.40556 },
  ];

  const encoded = encodeRoutePolyline(route);
  assert.ok(encoded.length > 0 && encoded.length < 40);

  const decoded = decodeRoutePolyline(encoded);
  assert.equal(decoded.length, route.length);
  for (let i = 0; i < route.length; i++) {
    assert.ok(Math.abs(decoded[i].lat - route[i].lat) < 1e-5);
    assert.ok(Math.abs(decoded[i].lng - route[i].lng) < 1e-5);
  }
});

test('createTtlCache respects expiration and explicit invalidation', () => {
  const cache = createTtlCache<{ version: number }>(30_000);
  assert.equal(cache.get(1_000), null);

  cache.set({ version: 1 }, 1_000);
  assert.deepEqual(cache.get(15_000), { version: 1 });
  assert.equal(cache.get(31_000), null);

  cache.set({ version: 2 }, 40_000);
  assert.deepEqual(cache.get(45_000), { version: 2 });
  cache.invalidate();
  assert.equal(cache.get(45_001), null);
});
