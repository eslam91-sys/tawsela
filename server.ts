import 'dotenv/config';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createTtlCache } from './src/utils/performance.ts';
import { createSupportChatHub } from './server/supportChatHub.ts';
import { createRideDispatchHub } from './server/rideDispatchHub.ts';
import { createCountryConfigHub } from './server/countryConfigHub.ts';
import { createPaymentGatewayHub } from './server/payments/paymentAdapters.ts';
import { createAiAssistantHub } from './server/aiAssistant.ts';
import { createAdminOpsHub } from './server/adminOpsHub.ts';

interface SafetySessionRecord {
  rideId: string;
  riderName: string;
  driverName: string;
  vehicleModel: string;
  vehiclePlate: string;
  pickup: string;
  destination: string;
  startedAt: number;
  hasMicrophone: boolean;
  muted: boolean;
  audioLevel: number;
  chunkCount: number;
  listenerCount: number;
  alertLevel: 'normal' | 'monitoring' | 'sos';
  mimeType: string;
  lastPacketAt: number;
}

interface SafetyLogRecord {
  id: string;
  rideId: string;
  driverName: string;
  riderName: string;
  event: 'started' | 'sos' | 'admin-listen' | 'admin-checkin' | 'sos-resolved' | 'ended';
  messageAr: string;
  messageEn: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'error' | 'success';
}

interface ClientMeta {
  role: 'unknown' | 'broadcaster' | 'admin';
  broadcastingRideId?: string;
  listeningRideIds: Set<string>;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD =
  process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Per-process ephemeral HMAC key fallback if SAFETY_AUDIO_SECRET is not set in env
const SAFETY_TOKEN_SECRET =
  process.env.SAFETY_AUDIO_SECRET && process.env.SAFETY_AUDIO_SECRET.length >= 16
    ? process.env.SAFETY_AUDIO_SECRET
    : crypto.randomBytes(32).toString('hex');
const SAFETY_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_WS_CLIENTS = 500;
const MAX_ACTIVE_SESSIONS = 200;

function issueSafetyAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SAFETY_TOKEN_TTL_MS;
  const nonce = crypto.randomBytes(12).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: expiresAt, n: nonce }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SAFETY_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySafetyAdminToken(token: unknown): boolean {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SAFETY_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function getExpectedHosts(headers: http.IncomingHttpHeaders): Set<string> {
  const hosts = new Set<string>();
  const rawHost = headers['x-forwarded-host'] || headers.host;
  if (typeof rawHost === 'string') {
    rawHost
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
      .forEach((h) => hosts.add(h));
  }
  hosts.add(`localhost:${PORT}`);
  hosts.add(`127.0.0.1:${PORT}`);
  if (!IS_PROD) {
    hosts.add('localhost:5173');
    hosts.add('127.0.0.1:5173');
  }
  return hosts;
}

function isAllowedOrigin(
  originHeader: string | undefined,
  headers: http.IncomingHttpHeaders
): boolean {
  if (!originHeader) return true;
  try {
    const parsed = new URL(originHeader);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const expectedHosts = getExpectedHosts(headers);
    return expectedHosts.has(parsed.host.toLowerCase());
  } catch {
    return false;
  }
}

function extractBearerToken(authHeader: string | undefined): string {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

function formatClock(): string {
  // Store all server event timestamps strictly in UTC ISO-8601; clients localize via Intl.DateTimeFormat
  return new Date().toISOString();
}

function safeString(val: unknown, maxLen = 160): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(self), microphone=(self)');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      service: 'tawseela',
      appId: 'eg.tawseela.app',
      aiEnabled: Boolean((process.env.GEMINI_API_KEY ?? '').trim()),
      timestamp: new Date().toISOString(),
    });
  });

  const sessions = new Map<string, SafetySessionRecord>();
  const broadcasters = new Map<string, WebSocket>();
  const recentLogs: SafetyLogRecord[] = [];
  const clientMeta = new Map<WebSocket, ClientMeta>();

  const pushLog = (entry: Omit<SafetyLogRecord, 'id' | 'timestamp'>): SafetyLogRecord => {
    const record: SafetyLogRecord = {
      ...entry,
      id: `slog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatClock(),
    };
    recentLogs.unshift(record);
    if (recentLogs.length > 40) {
      recentLogs.length = 40;
    }
    return record;
  };

  const recomputeListenerCount = (rideId: string): number => {
    let count = 0;
    clientMeta.forEach((meta, sock) => {
      if (
        meta.role === 'admin' &&
        sock.readyState === WebSocket.OPEN &&
        meta.listeningRideIds.has(rideId)
      ) {
        count += 1;
      }
    });
    const session = sessions.get(rideId);
    if (session) {
      session.listenerCount = count;
    }
    return count;
  };

  const broadcastToAdmins = (payload: unknown): void => {
    clientMeta.forEach((meta, sock) => {
      if (meta.role === 'admin' && sock.readyState === WebSocket.OPEN) {
        sendJson(sock, payload);
      }
    });
  };

  const broadcastSync = (): void => {
    const payload = {
      type: 'sessions:sync',
      sessions: Array.from(sessions.values()),
      logs: recentLogs,
    };
    broadcastToAdmins(payload);
  };

  const notifyBroadcasterListeners = (rideId: string): void => {
    const sock = broadcasters.get(rideId);
    const session = sessions.get(rideId);
    if (sock && session) {
      sendJson(sock, {
        type: 'session:listeners',
        rideId,
        listenerCount: session.listenerCount,
        alertLevel: session.alertLevel,
      });
    }
  };

  // Issue short-lived HMAC-signed session token for same-origin Admin Safety Audio monitoring
  app.get('/api/safety-audio/token', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (
      !isAllowedOrigin(req.headers.origin, req.headers) ||
      (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none')
    ) {
      res.status(403).json({ error: 'Cross-origin token requests are not allowed.' });
      return;
    }
    const { token, expiresAt } = issueSafetyAdminToken();
    res.json({ token, expiresAt });
  });

  // REST status endpoint for admin/health inspection (requires Bearer token; NEVER cached)
  app.get('/api/safety-audio/sessions', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const token = extractBearerToken(req.headers.authorization);
    if (!verifySafetyAdminToken(token)) {
      res.status(401).json({ error: 'Authentication required to inspect active safety sessions.' });
      return;
    }
    res.json({
      sessions: Array.from(sessions.values()),
      logs: recentLogs,
    });
  });

  const countFilesRecursive = (dirPath: string): number => {
    if (!fs.existsSync(dirPath)) return 0;
    let total = 0;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        total += countFilesRecursive(full);
      } else {
        total += 1;
      }
    }
    return total;
  };

  const getAndroidPackageStatus = () => {
    const androidDir = path.resolve(__dirname, 'android');
    const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
    const assetsDir = path.join(androidDir, 'app/src/main/assets/public');
    const capConfigPath = path.resolve(__dirname, 'capacitor.config.json');
    const workflowPath = path.resolve(__dirname, '.github/workflows/build-android-apk.yml');

    let appId = 'eg.tawseela.app';
    let appName = 'توصيلة — Tawseela';
    if (fs.existsSync(capConfigPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(capConfigPath, 'utf8')) as {
          appId?: string;
          appName?: string;
        };
        if (parsed.appId) appId = parsed.appId;
        if (parsed.appName) appName = `توصيلة — ${parsed.appName}`;
      } catch {
        // Use defaults
      }
    }

    const permissions: string[] = [];
    if (fs.existsSync(manifestPath)) {
      const manifestXml = fs.readFileSync(manifestPath, 'utf8');
      const matches = manifestXml.matchAll(/android:name="(android\.permission\.[^"]+)"/g);
      for (const m of matches) {
        if (m[1]) permissions.push(m[1]);
      }
    }

    const hasAndroidProject = fs.existsSync(path.join(androidDir, 'app/build.gradle'));
    const hasGithubWorkflow = fs.existsSync(workflowPath);
    const syncedAssetsCount = countFilesRecursive(assetsDir);
    const versionName = '1.0.0';

    return {
      appId,
      appName,
      versionName,
      versionCode: 1,
      minSdk: 23,
      targetSdk: 35,
      permissions,
      hasAndroidProject,
      hasGithubWorkflow,
      syncedAssetsCount,
      bundleReady: hasAndroidProject,
      bundleFilename: `tawseela-android-apk-project-v${versionName}.zip`,
      bundleDownloadUrl: '/api/android/apk-project.zip',
    };
  };

  // Short-TTL (30s) cache for filesystem-backed Android build status (Rule 4)
  const androidStatusCache = createTtlCache<ReturnType<typeof getAndroidPackageStatus>>(30_000);

  const getCachedAndroidStatus = (forceRefresh = false) => {
    if (forceRefresh) {
      androidStatusCache.invalidate();
    }
    const cached = androidStatusCache.get();
    if (cached) return cached;
    const fresh = getAndroidPackageStatus();
    androidStatusCache.set(fresh);
    return fresh;
  };

  app.get('/api/android/status', (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.json(getCachedAndroidStatus(forceRefresh));
  });

  app.get('/api/android/apk-project.zip', (_req, res) => {
    const status = getAndroidPackageStatus();
    if (!status.hasAndroidProject) {
      res.status(404).json({ error: 'Android Capacitor project has not been generated yet.' });
      return;
    }

    const scriptPath = path.resolve(__dirname, 'scripts/package-android-zip.py');
    const uniqueName = `tawseela-apk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.zip`;
    const outPath = path.join(os.tmpdir(), uniqueName);

    execFile('python3', [scriptPath, __dirname, outPath], { timeout: 30000 }, (err) => {
      if (err || !fs.existsSync(outPath)) {
        res.status(500).json({ error: 'Failed to package Android APK project bundle.' });
        return;
      }
      try {
        const zipBuffer = fs.readFileSync(outPath);
        if (
          zipBuffer.length < 22 ||
          zipBuffer[0] !== 0x50 ||
          zipBuffer[1] !== 0x4b ||
          zipBuffer[2] !== 0x03 ||
          zipBuffer[3] !== 0x04
        ) {
          res.status(500).json({ error: 'Generated Android ZIP archive failed integrity check.' });
          return;
        }
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${status.bundleFilename}"`);
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(zipBuffer);
      } catch {
        res.status(500).json({ error: 'Failed to read packaged Android ZIP archive.' });
      } finally {
        fs.unlink(outPath, () => {});
      }
    });
  });

  const server = http.createServer(app);

  // Real-time WebSocket relay for Safety Audio Streaming
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 512 * 1024, // 512 KB max audio chunk
  });

  // Real-time WebSocket + REST hub for Live Customer Support Chat
  const supportChatHub = createSupportChatHub(app, {
    isAllowedOrigin,
    issueAdminToken: issueSafetyAdminToken,
    verifyAdminToken: verifySafetyAdminToken,
    extractBearerToken,
  });

  // Global Country & Service Zone Configuration Hub (Multi-Country / Multi-Currency + Global Fallback)
  const countryConfigHub = createCountryConfigHub(app);

  // Global Payment Adapter Registry (Stripe default + automatic local country gateways)
  createPaymentGatewayHub(app);

  // Real-time Ride Dispatch, Dynamic Country Pricing, PIN & Live Global Fleet WebSocket hub
  const rideDispatchHub = createRideDispatchHub(app, {
    verifyAdminToken: verifySafetyAdminToken,
    extractBearerToken,
    countryConfigHub,
  });

  // Server-only Gemini AI Assistant (/api/ai/assistant via @google/genai)
  createAiAssistantHub(app);

  // Admin KYC Review & Emergency SOS Management hub
  createAdminOpsHub(app, {
    verifyAdminToken: verifySafetyAdminToken,
    extractBearerToken,
  });

  server.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (
      urlPath !== '/ws/safety-audio' &&
      urlPath !== '/ws/support-chat' &&
      urlPath !== '/ws/fleet' &&
      urlPath !== '/fleet'
    ) {
      socket.destroy();
      return;
    }
    // Block Cross-Site WebSocket Hijacking (CSWSH) from foreign origins
    if (!isAllowedOrigin(request.headers.origin, request.headers)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    if (urlPath === '/ws/fleet' || urlPath === '/fleet') {
      if (!rideDispatchHub.canAcceptUpgrade()) {
        socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      rideDispatchHub.wss.handleUpgrade(request, socket, head, (ws) => {
        rideDispatchHub.wss.emit('connection', ws, request);
      });
      return;
    }

    if (urlPath === '/ws/support-chat') {
      if (!supportChatHub.canAcceptUpgrade()) {
        socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      supportChatHub.wss.handleUpgrade(request, socket, head, (ws) => {
        supportChatHub.wss.emit('connection', ws, request);
      });
      return;
    }

    if (clientMeta.size >= MAX_WS_CLIENTS) {
      socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws) => {
    clientMeta.set(ws, { role: 'unknown', listeningRideIds: new Set() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      const meta = clientMeta.get(ws);
      if (!meta) return;

      if (type === 'admin:join') {
        if (!verifySafetyAdminToken(msg.token)) {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        meta.role = 'admin';
        sendJson(ws, {
          type: 'sessions:sync',
          sessions: Array.from(sessions.values()),
          logs: recentLogs,
        });
        return;
      }

      if (type === 'broadcaster:start') {
        const rideId = safeString(msg.rideId, 80);
        if (!rideId) return;

        // Prevent hijacking another live broadcaster's active trip channel
        const currentOwner = broadcasters.get(rideId);
        if (currentOwner && currentOwner !== ws && currentOwner.readyState === WebSocket.OPEN) {
          sendJson(ws, { type: 'error', code: 'ride-channel-busy' });
          return;
        }
        if (!sessions.has(rideId) && sessions.size >= MAX_ACTIVE_SESSIONS) {
          sendJson(ws, { type: 'error', code: 'capacity-reached' });
          return;
        }

        meta.role = 'broadcaster';
        meta.broadcastingRideId = rideId;
        broadcasters.set(rideId, ws);

        const existing = sessions.get(rideId);
        const now = Date.now();
        const record: SafetySessionRecord = {
          rideId,
          riderName: safeString(msg.riderName, 80) || 'Rider',
          driverName: safeString(msg.driverName, 80) || 'Captain',
          vehicleModel: safeString(msg.vehicleModel, 80),
          vehiclePlate: safeString(msg.vehiclePlate, 40),
          pickup: safeString(msg.pickup, 140),
          destination: safeString(msg.destination, 140),
          startedAt: existing?.startedAt ?? now,
          hasMicrophone: Boolean(msg.hasMicrophone),
          muted: Boolean(msg.muted),
          audioLevel: 0,
          chunkCount: existing?.chunkCount ?? 0,
          listenerCount: recomputeListenerCount(rideId),
          alertLevel: existing?.alertLevel ?? 'normal',
          mimeType: safeString(msg.mimeType, 60) || 'audio/webm',
          lastPacketAt: now,
        };
        sessions.set(rideId, record);

        if (!existing) {
          pushLog({
            rideId,
            driverName: record.driverName,
            riderName: record.riderName,
            event: 'started',
            messageAr: record.hasMicrophone
              ? `بدأ البث الصوتي المباشر للرحلة مع الكابتن ${record.driverName}`
              : `تم تفعيل قناة متابعة الأمان للرحلة (بانتظار إذن الميكروفون)`,
            messageEn: record.hasMicrophone
              ? `Live safety audio started for trip with ${record.driverName}`
              : `Safety monitoring channel opened (awaiting microphone permission)`,
            severity: 'info',
          });
        }

        sendJson(ws, {
          type: 'broadcaster:ack',
          rideId,
          listenerCount: record.listenerCount,
          alertLevel: record.alertLevel,
        });
        broadcastSync();
        return;
      }

      if (type === 'broadcaster:audio') {
        const rideId = safeString(msg.rideId, 80);
        // Enforce strict broadcaster socket ownership
        if (
          meta.role !== 'broadcaster' ||
          meta.broadcastingRideId !== rideId ||
          broadcasters.get(rideId) !== ws
        ) {
          return;
        }
        const session = sessions.get(rideId);
        if (!session) return;

        const level = Math.max(0, Math.min(100, Math.round(Number(msg.audioLevel) || 0)));
        const muted = Boolean(msg.muted);
        const chunkBase64 = typeof msg.chunkBase64 === 'string' ? msg.chunkBase64 : '';
        const mimeType = safeString(msg.mimeType, 60) || session.mimeType;

        session.audioLevel = muted ? 0 : level;
        session.muted = muted;
        session.hasMicrophone = Boolean(msg.hasMicrophone ?? session.hasMicrophone);
        session.mimeType = mimeType;
        session.lastPacketAt = Date.now();
        if (chunkBase64.length > 0) {
          session.chunkCount += 1;
        }

        // Relay real-time audio chunk to subscribed admin listeners + level telemetry to all admins
        clientMeta.forEach((adminMeta, sock) => {
          if (adminMeta.role !== 'admin' || sock.readyState !== WebSocket.OPEN) return;
          if (chunkBase64.length > 0 && adminMeta.listeningRideIds.has(rideId)) {
            sendJson(sock, {
              type: 'audio:chunk',
              rideId,
              chunkBase64,
              mimeType,
              audioLevel: session.audioLevel,
              muted: session.muted,
              chunkCount: session.chunkCount,
            });
          } else {
            sendJson(sock, {
              type: 'session:level',
              rideId,
              audioLevel: session.audioLevel,
              muted: session.muted,
              hasMicrophone: session.hasMicrophone,
              chunkCount: session.chunkCount,
            });
          }
        });
        return;
      }

      if (type === 'broadcaster:sos') {
        const rideId = safeString(msg.rideId, 80);
        if (
          meta.role !== 'broadcaster' ||
          meta.broadcastingRideId !== rideId ||
          broadcasters.get(rideId) !== ws
        ) {
          return;
        }
        const session = sessions.get(rideId);
        if (!session) return;

        const reason = safeString(msg.reason, 200);
        session.alertLevel = 'sos';
        session.lastPacketAt = Date.now();

        const log = pushLog({
          rideId,
          driverName: session.driverName,
          riderName: session.riderName,
          event: 'sos',
          messageAr: reason
            ? `بلاغ طوارئ SOS: ${reason}`
            : `تم تفعيل بلاغ طوارئ SOS أثناء الرحلة (${session.pickup} ← ${session.destination})`,
          messageEn: reason
            ? `Emergency SOS alert: ${reason}`
            : `Emergency SOS triggered during trip (${session.pickup} → ${session.destination})`,
          severity: 'error',
        });

        broadcastToAdmins({
          type: 'session:sos',
          session,
          log,
        });
        broadcastSync();
        notifyBroadcasterListeners(rideId);
        return;
      }

      if (type === 'broadcaster:stop') {
        const rideId = safeString(msg.rideId, 80) || meta.broadcastingRideId || '';
        if (
          meta.role !== 'broadcaster' ||
          meta.broadcastingRideId !== rideId ||
          broadcasters.get(rideId) !== ws
        ) {
          return;
        }
        const session = sessions.get(rideId);
        if (session) {
          pushLog({
            rideId,
            driverName: session.driverName,
            riderName: session.riderName,
            event: 'ended',
            messageAr: `انتهى البث الصوتي المباشر للرحلة مع الكابتن ${session.driverName}`,
            messageEn: `Live safety audio ended for trip with ${session.driverName}`,
            severity: 'success',
          });
          sessions.delete(rideId);
        }
        broadcasters.delete(rideId);
        meta.broadcastingRideId = undefined;
        broadcastSync();
        return;
      }

      if (type === 'admin:listen') {
        if (meta.role !== 'admin') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        const rideId = safeString(msg.rideId, 80);
        const subscribe = Boolean(msg.subscribe);
        if (!rideId) return;

        const session = sessions.get(rideId);
        if (subscribe) {
          meta.listeningRideIds.add(rideId);
          if (session && session.alertLevel === 'normal') {
            session.alertLevel = 'monitoring';
          }
          if (session) {
            pushLog({
              rideId,
              driverName: session.driverName,
              riderName: session.riderName,
              event: 'admin-listen',
              messageAr: `انضم مشرف الأمان للاستماع المباشر لرحلة ${session.driverName}`,
              messageEn: `Safety supervisor joined live audio stream for ${session.driverName}`,
              severity: 'info',
            });
          }
        } else {
          meta.listeningRideIds.delete(rideId);
        }

        recomputeListenerCount(rideId);
        notifyBroadcasterListeners(rideId);
        broadcastSync();
        return;
      }

      if (type === 'admin:alert') {
        if (meta.role !== 'admin') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        const rideId = safeString(msg.rideId, 80);
        const message = safeString(msg.message, 220);
        const severity = msg.severity === 'warning' ? 'warning' : 'checkin';
        const session = sessions.get(rideId);
        if (!rideId || !session) return;

        const textAr =
          message ||
          (severity === 'warning'
            ? 'تنبيه فوري من غرفة المتابعة: يرجى التأكد من الالتزام بالمسار وإجراءات الأمان.'
            : 'فحص أمان من إدارة توصيلة: نتابع رحلتك الآن لضمان سلامتك وسلامة الكابتن.');
        const textEn =
          message ||
          (severity === 'warning'
            ? 'Safety center alert: Please confirm route compliance and safety status.'
            : 'Tawseela safety check-in: Operations team is monitoring your trip.');

        pushLog({
          rideId,
          driverName: session.driverName,
          riderName: session.riderName,
          event: 'admin-checkin',
          messageAr: textAr,
          messageEn: textEn,
          severity: severity === 'warning' ? 'warning' : 'info',
        });

        const broadcasterSock = broadcasters.get(rideId);
        if (broadcasterSock) {
          sendJson(broadcasterSock, {
            type: 'admin:message',
            rideId,
            severity,
            messageAr: textAr,
            messageEn: textEn,
            timestamp: formatClock(),
          });
        }
        broadcastSync();
        return;
      }

      if (type === 'admin:resolve-sos') {
        if (meta.role !== 'admin') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        const rideId = safeString(msg.rideId, 80);
        const session = sessions.get(rideId);
        if (!session) return;

        session.alertLevel = session.listenerCount > 0 ? 'monitoring' : 'normal';
        pushLog({
          rideId,
          driverName: session.driverName,
          riderName: session.riderName,
          event: 'sos-resolved',
          messageAr: `تمت مراجعة وإنهاء حالة الطوارئ SOS لرحلة ${session.driverName}`,
          messageEn: `SOS alert reviewed and cleared for ${session.driverName}'s trip`,
          severity: 'success',
        });

        notifyBroadcasterListeners(rideId);
        broadcastSync();
      }
    });

    ws.on('close', () => {
      const meta = clientMeta.get(ws);
      clientMeta.delete(ws);
      if (!meta) return;

      if (meta.role === 'broadcaster' && meta.broadcastingRideId) {
        const rideId = meta.broadcastingRideId;
        if (broadcasters.get(rideId) === ws) {
          broadcasters.delete(rideId);
          sessions.delete(rideId);
          broadcastSync();
        }
      }

      if (meta.role === 'admin' && meta.listeningRideIds.size > 0) {
        meta.listeningRideIds.forEach((rideId) => {
          recomputeListenerCount(rideId);
          notifyBroadcasterListeners(rideId);
        });
        broadcastSync();
      }
    });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        etag: true,
        setHeaders(res, filePath) {
          const rel = path.relative(distPath, filePath);
          if (rel.startsWith(`assets${path.sep}`) || /\.(webp|png|jpg|jpeg|svg|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-vite-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('/vite/dist/client/client.mjs')) {
              const startMarker = 'const transport = normalizeModuleRunnerTransport(';
              const endMarker = 'let willUnload = false;';
              const startIdx = code.indexOf(startMarker);
              const endIdx = code.indexOf(endMarker);
              if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
                const noopTransport =
                  'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });\n';
                return {
                  code: code.slice(0, startIdx) + noopTransport + code.slice(endIdx),
                  map: null,
                };
              }
            }
          },
        },
      ],
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Tawseela server + Safety Audio WebSocket listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
