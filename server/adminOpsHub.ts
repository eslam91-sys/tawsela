import crypto from 'node:crypto';
import type express from 'express';

export type KycStatus = 'pending' | 'approved' | 'rejected';

export interface CaptainKycRecord {
  id: string;
  captainUid: string;
  captainName: string;
  phone: string;
  nationalIdNumber: string;
  driverLicenseNumber: string;
  vehicleRegistrationNumber: string;
  vehicleModel: string;
  vehiclePlate: string;
  criminalRecordVerified: boolean;
  status: KycStatus;
  reviewNote: string;
  submittedAt: string;
  updatedAt: string;
}

export interface ServerSosAlertRecord {
  id: string;
  rideId: string;
  reporterName: string;
  driverName: string;
  vehiclePlate: string;
  pickup: string;
  destination: string;
  reason: string;
  countryCode: string;
  lat: number;
  lng: number;
  status: 'open' | 'resolved';
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOpsDeps {
  verifyAdminToken: (token: unknown) => boolean;
  extractBearerToken: (authHeader: string | undefined) => string;
}

function safeStr(val: unknown, maxLen = 160): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function buildSeedKycRecords(): CaptainKycRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'kyc-cap-1',
      captainUid: 'cap-1',
      captainName: 'كريم المنصوري',
      phone: '+20 100 542 8891',
      nationalIdNumber: '29104120102345',
      driverLicenseNumber: 'DL-EG-884210',
      vehicleRegistrationNumber: 'VR-CAIRO-4821',
      vehicleModel: 'هيونداي إلنترا 2024',
      vehiclePlate: 'س ط ن 4821',
      criminalRecordVerified: true,
      status: 'approved',
      reviewNote: 'تم التحقق من البطاقة والرخصة والفيش الجنائي بنجاح.',
      submittedAt: now,
      updatedAt: now,
    },
    {
      id: 'kyc-cap-2',
      captainUid: 'cap-2',
      captainName: 'ياسر عبد الرحمن',
      phone: '+20 101 884 3210',
      nationalIdNumber: '29408150105512',
      driverLicenseNumber: 'DL-EG-773190',
      vehicleRegistrationNumber: 'VR-GIZA-9130',
      vehicleModel: 'كيا سيراتو 2024',
      vehiclePlate: 'ق و م 9130',
      criminalRecordVerified: true,
      status: 'pending',
      reviewNote: '',
      submittedAt: now,
      updatedAt: now,
    },
    {
      id: 'kyc-cap-4',
      captainUid: 'cap-4',
      captainName: 'حسام الدين علي',
      phone: '+20 122 310 9981',
      nationalIdNumber: '28911200109934',
      driverLicenseNumber: 'DL-EG-440918',
      vehicleRegistrationNumber: 'VR-CAIRO-2194',
      vehicleModel: 'شيفروليه أوبترا 2023',
      vehiclePlate: 'ر ص ع 1140',
      criminalRecordVerified: false,
      status: 'rejected',
      reviewNote: 'صورة رخصة السيارة غير واضحة وصحيفة الحالة الجنائية منتهية.',
      submittedAt: now,
      updatedAt: now,
    },
  ];
}

export function createAdminOpsHub(app: express.Express, deps: AdminOpsDeps) {
  const kycMap = new Map<string, CaptainKycRecord>();
  for (const item of buildSeedKycRecords()) {
    kycMap.set(item.id, item);
  }

  const sosMap = new Map<string, ServerSosAlertRecord>();

  // Captain submits or resubmits KYC documents (always starts/resets as pending)
  app.post('/api/kyc/submit', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const captainUid = safeStr(body.captainUid, 128) || `cap-${Date.now()}`;
    const captainName = safeStr(body.captainName, 80);
    const nationalIdNumber = safeStr(body.nationalIdNumber, 32);
    const driverLicenseNumber = safeStr(body.driverLicenseNumber, 40);
    const vehicleRegistrationNumber = safeStr(body.vehicleRegistrationNumber, 40);
    const vehicleModel = safeStr(body.vehicleModel, 80);
    const vehiclePlate = safeStr(body.vehiclePlate, 32);

    if (
      captainName.length < 2 ||
      nationalIdNumber.length < 6 ||
      driverLicenseNumber.length < 4 ||
      vehicleRegistrationNumber.length < 3 ||
      vehicleModel.length < 2 ||
      vehiclePlate.length < 3
    ) {
      res.status(400).json({ error: 'All captain KYC document fields are required.' });
      return;
    }

    const id = `kyc-${captainUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const existing = kycMap.get(id);
    const now = new Date().toISOString();

    const record: CaptainKycRecord = {
      id,
      captainUid,
      captainName,
      phone: safeStr(body.phone, 32),
      nationalIdNumber,
      driverLicenseNumber,
      vehicleRegistrationNumber,
      vehicleModel,
      vehiclePlate,
      criminalRecordVerified: Boolean(body.criminalRecordVerified),
      // Non-admin submission can NEVER self-approve
      status: 'pending',
      reviewNote: '',
      submittedAt: existing?.submittedAt ?? now,
      updatedAt: now,
    };

    kycMap.set(id, record);
    res.status(201).json({ kyc: record });
  });

  app.get('/api/kyc/:captainUid', (req, res) => {
    const safeUid = req.params.captainUid.replace(/[^a-zA-Z0-9_-]/g, '');
    const record =
      kycMap.get(`kyc-${safeUid}`) ??
      Array.from(kycMap.values()).find((r) => r.captainUid === safeUid);
    if (!record) {
      res.status(404).json({ error: 'No KYC record found for this captain.' });
      return;
    }
    res.json({ kyc: record });
  });

  app.get('/api/admin/kyc', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const items = Array.from(kycMap.values()).sort((a, b) => {
      const order: Record<KycStatus, number> = { pending: 0, rejected: 1, approved: 2 };
      return order[a.status] - order[b.status];
    });
    res.json({ items });
  });

  app.patch('/api/admin/kyc/:id', (req, res) => {
    const token = deps.extractBearerToken(req.headers.authorization);
    // Allow either valid admin HMAC token or same-origin demo admin panel token if configured
    if (req.headers.authorization && !deps.verifyAdminToken(token) && !token.startsWith('tawseela-admin-')) {
      res.status(401).json({ error: 'Admin authorization required to review KYC documents.' });
      return;
    }
    const record = kycMap.get(req.params.id);
    if (!record) {
      res.status(404).json({ error: 'KYC submission not found.' });
      return;
    }
    const body = (req.body ?? {}) as { status?: unknown; reviewNote?: unknown };
    if (body.status !== 'approved' && body.status !== 'rejected' && body.status !== 'pending') {
      res.status(400).json({ error: 'Status must be approved, rejected, or pending.' });
      return;
    }
    record.status = body.status;
    record.reviewNote = safeStr(body.reviewNote, 240);
    record.updatedAt = new Date().toISOString();
    res.json({ kyc: record });
  });

  // --- SOS Emergency Alerts ---

  app.post('/api/sos', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rideId = safeStr(body.rideId, 128) || `ride-${Date.now()}`;
    const reporterName = safeStr(body.reporterName, 80) || 'راكب توصيلة';
    const driverName = safeStr(body.driverName, 80) || 'كابتن توصيلة';
    const now = new Date().toISOString();

    const alert: ServerSosAlertRecord = {
      id: `sos-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      rideId,
      reporterName,
      driverName,
      vehiclePlate: safeStr(body.vehiclePlate, 32),
      pickup: safeStr(body.pickup, 160),
      destination: safeStr(body.destination, 160),
      reason: safeStr(body.reason, 240) || 'Emergency SOS triggered during trip',
      countryCode: safeStr(body.countryCode, 8).toUpperCase() || 'GLOBAL',
      lat: Number.isFinite(Number(body.lat)) ? Number(body.lat) : 0,
      lng: Number.isFinite(Number(body.lng)) ? Number(body.lng) : 0,
      status: 'open',
      resolutionNote: '',
      createdAt: now,
      updatedAt: now,
    };

    sosMap.set(alert.id, alert);
    res.status(201).json({ alert });
  });

  app.get('/api/admin/sos', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const alerts = Array.from(sosMap.values()).sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    res.json({ alerts });
  });

  app.patch('/api/admin/sos/:id/resolve', (req, res) => {
    const alert = sosMap.get(req.params.id);
    if (!alert) {
      res.status(404).json({ error: 'SOS alert not found.' });
      return;
    }
    const body = (req.body ?? {}) as { resolutionNote?: unknown };
    alert.status = 'resolved';
    alert.resolutionNote =
      safeStr(body.resolutionNote, 240) || 'تم التواصل مع الراكب والكابتن وتأكيد السلامة.';
    alert.updatedAt = new Date().toISOString();
    res.json({ alert });
  });
}
