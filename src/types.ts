/**
 * Tawwseela Unified Domain Types, Enums & NestJS/PostgreSQL DTO Contracts
 * ------------------------------------------------------------------------
 * Re-exports all core Rider/Driver/Admin types from `./types/tawseela` and
 * defines enterprise backend-ready interfaces & enums for external NestJS +
 * PostgreSQL integration.
 */

export * from './types/tawseela.ts';

// ---------------------------------------------------------------------------
// Standard Enums (NestJS / PostgreSQL / RBAC)
// ---------------------------------------------------------------------------

export enum AdminUserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OPS_MANAGER = 'OPS_MANAGER',
  FINANCE_ADMIN = 'FINANCE_ADMIN',
  SUPPORT_AGENT = 'SUPPORT_AGENT',
  FLEET_DISPATCHER = 'FLEET_DISPATCHER',
  VIEWER = 'VIEWER',
}

export enum FleetVehicleStatus {
  AVAILABLE = 'AVAILABLE',
  ON_TRIP = 'ON_TRIP',
  EN_ROUTE_PICKUP = 'EN_ROUTE_PICKUP',
  SURGE_ZONE = 'SURGE_ZONE',
  OFFLINE = 'OFFLINE',
}

export enum EgyptianPaymentGateway {
  VODAFONE_CASH = 'VODAFONE_CASH',
  INSTAPAY = 'INSTAPAY',
  FAWRY = 'FAWRY',
  MEEZA = 'MEEZA',
  CASH_WALLET = 'CASH_WALLET',
}

export enum PayoutStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum PromoType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED_EGP = 'FIXED_EGP',
  FIXED_KWD = 'FIXED_KWD',
}

export enum QuestStatus {
  ACTIVE = 'ACTIVE',
  SCHEDULED = 'SCHEDULED',
  PAUSED = 'PAUSED',
}

export enum DisputeStatus {
  OPEN = 'OPEN',
  INVESTIGATING = 'INVESTIGATING',
  RESOLVED = 'RESOLVED',
}

export enum DisputeSeverity {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum NotificationAudience {
  ALL = 'ALL',
  RIDERS = 'RIDERS',
  DRIVERS = 'DRIVERS',
  VIP_RIDERS = 'VIP_RIDERS',
}

export enum AppPlatform {
  ANDROID = 'ANDROID',
  IOS = 'IOS',
}

// ---------------------------------------------------------------------------
// API Response & Pagination Contracts (NestJS REST)
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  data: T;
  source: 'api' | 'fallback';
  statusCode: number;
  timestamp: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  nextCursor?: string | null;
}

export interface NestApiConfig {
  apiUrl: string;
  wsUrl: string;
  timeoutMs: number;
}

// ---------------------------------------------------------------------------
// Extended Admin Portal Modules (Live Fleet, Payments, Promos, Disputes, Push)
// ---------------------------------------------------------------------------

export interface FleetVehiclePin {
  id: string;
  driverId: string;
  driverName: string;
  vehicleModel: string;
  plate: string;
  zone: string;
  status: FleetVehicleStatus;
  /** Normalized SVG map coordinates (0–100) for fast zero-lag canvas rendering */
  xPct: number;
  yPct: number;
  /** Real WGS84 coordinates for PostgreSQL PostGIS / NestJS WebSocket sync */
  lat: number;
  lng: number;
  headingDeg: number;
  speedKmh: number;
  rating: number;
  activeRideCode?: string;
  lastPingLabel: string;
}

export interface EgyptianPaymentTransaction {
  id: string;
  referenceCode: string;
  beneficiaryName: string;
  accountType: 'captain' | 'rider';
  walletNumber: string;
  gateway: EgyptianPaymentGateway;
  amountEgp: number;
  amountKwd: number;
  status: PayoutStatus;
  requestedAt: string;
  note?: string;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  title: string;
  type: PromoType;
  discountValue: number;
  maxDiscountLabel: string;
  usageCount: number;
  usageLimit: number;
  active: boolean;
  expiresAt: string;
}

export interface CaptainQuestRecord {
  id: string;
  title: string;
  targetTrips: number;
  rewardEgp: number;
  enrolledDrivers: number;
  completedDrivers: number;
  status: QuestStatus;
  windowLabel: string;
}

export interface DisputeTicketRecord {
  id: string;
  code: string;
  rideCode: string;
  reporterName: string;
  reporterRole: 'rider' | 'captain';
  counterpartName: string;
  category: string;
  summary: string;
  requestedRefundEgp: number;
  severity: DisputeSeverity;
  status: DisputeStatus;
  createdAt: string;
  resolutionNote?: string;
}

export interface BroadcastNotificationRecord {
  id: string;
  title: string;
  body: string;
  audience: NotificationAudience;
  channel: 'push' | 'in-app' | 'sms';
  sentAt: string;
  deliveredCount: number;
}

export interface AppReleaseConfig {
  platform: AppPlatform;
  latestVersion: string;
  minSupportedVersion: string;
  forceUpdate: boolean;
  maintenanceMode: boolean;
  releaseNotes: string;
  updatedAt: string;
}
