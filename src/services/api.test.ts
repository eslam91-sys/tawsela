import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VITE_API_URL,
  DEFAULT_VITE_WS_URL,
  apiRequest,
  buildSafeEndpointUrl,
  fleetApi,
  paymentsApi,
  resolveApiBaseUrl,
  resolveSocketEndpointUrl,
  resolveWsBaseUrl,
} from './api.ts';

test('resolveApiBaseUrl and resolveWsBaseUrl block unsafe protocols and strip trailing slashes', () => {
  assert.equal(
    resolveApiBaseUrl('https://api.tawwseela.com/v1///'),
    'https://api.tawwseela.com/v1'
  );
  assert.equal(resolveApiBaseUrl('javascript:alert(1)'), DEFAULT_VITE_API_URL);
  assert.equal(resolveApiBaseUrl('file:///etc/passwd'), DEFAULT_VITE_API_URL);
  assert.equal(resolveApiBaseUrl('not-a-url'), DEFAULT_VITE_API_URL);

  assert.equal(
    resolveWsBaseUrl('wss://ws.tawwseela.com/fleet/'),
    'wss://ws.tawwseela.com/fleet'
  );
  assert.equal(resolveWsBaseUrl('javascript:void(0)'), DEFAULT_VITE_WS_URL);
  assert.equal(resolveApiBaseUrl('/api/v2/'), '/api/v2');
  assert.equal(resolveApiBaseUrl('//evil.example/api'), DEFAULT_VITE_API_URL);
  assert.equal(resolveWsBaseUrl('/fleet/'), '/fleet');
  assert.equal(resolveWsBaseUrl('//evil.example/ws'), DEFAULT_VITE_WS_URL);
  assert.equal(
    resolveSocketEndpointUrl('/ws/support-chat', 'https://api.tawwseela.com'),
    'wss://api.tawwseela.com/ws/support-chat'
  );
  assert.equal(
    resolveSocketEndpointUrl('ws/safety-audio', 'javascript:alert(1)'),
    '/ws/safety-audio'
  );
});

test('buildSafeEndpointUrl prevents host hijacking from untrusted endpoint paths', () => {
  assert.equal(
    buildSafeEndpointUrl('https://api.tawwseela.com/api', '/fleet/live'),
    'https://api.tawwseela.com/api/fleet/live'
  );
  assert.equal(
    buildSafeEndpointUrl('https://api.tawwseela.com/api', 'https://evil.example/steal'),
    'https://api.tawwseela.com/api/steal'
  );
});

test('apiRequest returns live NestJS payload on 200 JSON and falls back cleanly on network error', async () => {
  const okRes = await apiRequest<{ ok: boolean }>('/health', {
    baseUrl: 'https://api.tawwseela.com/api',
    fallback: () => ({ ok: false }),
    fetchImpl: (async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch,
  });
  assert.equal(okRes.source, 'api');
  assert.equal(okRes.data.ok, true);

  const fallbackRes = await apiRequest<{ ok: boolean }>('/health', {
    baseUrl: 'https://api.tawwseela.com/api',
    fallback: () => ({ ok: false }),
    fetchImpl: (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch,
  });
  assert.equal(fallbackRes.source, 'fallback');
  assert.equal(fallbackRes.data.ok, false);
  assert.equal(fallbackRes.error, 'ECONNREFUSED');
});

test('domain APIs return rich deterministic fallback datasets when NestJS is offline', async () => {
  const fleet = await fleetApi.getLiveVehicles();
  assert.equal(fleet.source, 'fallback');
  assert.ok(fleet.data.length >= 5);

  const payments = await paymentsApi.listTransactions();
  assert.equal(payments.source, 'fallback');
  assert.ok(payments.data.length >= 4);
});
