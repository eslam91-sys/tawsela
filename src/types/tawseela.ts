export type StudioLanguage = 'ar' | 'en';

export type UserRole = 'rider' | 'captain';

export type AuthMethod = 'email' | 'phone' | 'google';

export type AuthMode = 'login' | 'register';

export type DashboardTimeframe = 'today' | '7d' | '30d';

export type AppScreen =
  | 'splash'
  | 'auth'
  | 'home'
  | 'dashboard'
  | 'captain-hub'
  | 'new-ride'
  | 'active-ride'
  | 'profile'
  | 'payment'
  | 'history'
  | 'support'
  | 'company-info'
  | 'admin';

export type RideTier = 'standard' | 'comfort' | 'flash';

export type VehicleRideCategory = 'economy' | 'luxury';

export type VehicleMarkerIconId =
  | 'tawseela-sedan'
  | 'eco-compact'
  | 'city-cab'
  | 'luxury-sedan'
  | 'executive-suv'
  | 'vip-coupe';

export interface VehicleMarkerStyle {
  iconId: VehicleMarkerIconId;
  accentColor: string;
}

export interface VehicleMarkerConfig {
  economy: VehicleMarkerStyle;
  luxury: VehicleMarkerStyle;
}

export type PaymentMethodId = 'card' | 'wallet' | 'cash';

export type ActiveRideStage =
  | 'matching'
  | 'arriving'
  | 'arrived'
  | 'in-progress'
  | 'completed';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export type RideStatusEvent =
  | ActiveRideStage
  | 'cancelled'
  | 'discarded'
  | 'updated'
  | 'audio-live'
  | 'sos'
  | 'admin-checkin';

export interface ToastNotification {
  id: string;
  title: string;
  description: string;
  variant: ToastVariant;
  timestamp: string;
  rideStage?: RideStatusEvent;
}

export interface PricingConfig {
  baseFare: number;
  perKmRate: number;
  standardMultiplier: number;
  comfortMultiplier: number;
  flashMultiplier: number;
}

export interface CaptainRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  rating: number;
  vehicleAr: string;
  vehicleEn: string;
  plate: string;
  status: 'active' | 'suspended';
  completedTrips: number;
}

export interface RideEstimate {
  distanceKm: number;
  distanceUnit?: 'km' | 'mi';
  countryCode?: string;
  etaMinutes: number;
  durationMinutes: number;
  fareAmount: number;
  subtotalAmount?: number;
  taxAmount?: number;
  commissionAmount?: number;
  currency: string;
}

export interface ActiveRide {
  id: string;
  code?: string;
  driverId?: string;
  countryCode?: string;
  pickup: string;
  destination: string;
  tier: RideTier;
  paymentMethod: PaymentMethodId;
  driverName: string;
  driverRating: number;
  vehicleModel: string;
  vehiclePlate: string;
  estimate: RideEstimate;
  stage: ActiveRideStage;
  pinCode?: string;
  pinVerified?: boolean;
  userRating?: number;
  createdAtUtc?: string;
}

export interface RideHistoryItem {
  id: string;
  pickup: string;
  destination: string;
  fareAmount: number;
  taxAmount?: number;
  currency: string;
  countryCode?: string;
  distanceKm: number;
  distanceUnit?: 'km' | 'mi';
  tier: RideTier;
  paymentMethod: PaymentMethodId;
  driverName: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  code?: string;
  timestamp: string;
  createdAtUtc?: string;
  status: 'completed' | 'cancelled';
  rating?: number;
  riderId?: string;
  riderName?: string;
  riderRating?: number;
}

export interface UserProfile {
  uid?: string;
  name: string;
  email?: string;
  phone: string;
  emergencyContactPhone?: string;
  countryCode?: string;
  preferredCurrency?: string;
  role: UserRole;
  authProvider?: AuthMethod;
  homeAddress: string;
  workAddress: string;
  walletBalance: number;
  preferredPayment: PaymentMethodId;
  vehicleModel?: string;
  vehiclePlate?: string;
  captainOnline?: boolean;
  emailVerified?: boolean;
  riderRatingAverage?: number;
  riderRatingCount?: number;
  riderRatingSum?: number;
}

export interface SupportTicket {
  id: string;
  topic: string;
  message: string;
  createdAt: string;
  status: 'open' | 'resolved';
  userName?: string;
}

export interface AdminMetrics {
  totalRides: number;
  completedRides: number;
  totalRevenue: number;
  activeCaptains: number;
  openTickets: number;
}

export type SafetyAudioAlertLevel = 'normal' | 'monitoring' | 'sos';

export type SafetyAudioMicStatus =
  | 'idle'
  | 'requesting'
  | 'live'
  | 'muted'
  | 'permission-denied'
  | 'unsupported';

export interface SafetyAudioSession {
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
  alertLevel: SafetyAudioAlertLevel;
  mimeType: string;
  lastPacketAt: number;
}

export interface SafetyAudioEventLog {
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

export type SupportChatSenderRole = 'customer' | 'agent';

export type SupportChatStatus = 'open' | 'resolved';

export interface SupportChatMessage {
  id: string;
  threadId: string;
  senderRole: SupportChatSenderRole;
  senderName: string;
  senderUid?: string;
  text: string;
  createdAtMs: number;
  status?: 'sending' | 'sent' | 'failed';
}

export interface SupportChatThread {
  id: string;
  customerUid?: string;
  customerName: string;
  customerRole: UserRole;
  customerPhone: string;
  topic: string;
  status: SupportChatStatus;
  createdAtMs: number;
  updatedAtMs: number;
  lastMessageText: string;
  lastMessageSender: SupportChatSenderRole | null;
  unreadByAdmin: number;
  unreadByCustomer: number;
  customerTyping?: boolean;
  agentTyping?: boolean;
  customerOnline?: boolean;
}

export type AdminOperationalModuleId =
  | 'captains'
  | 'leaderboard'
  | 'pricing'
  | 'map-markers'
  | 'operations'
  | 'safety-audio'
  | 'live-chat'
  | 'tickets'
  | 'rider';

export type AdminPortalSectionId =
  | 'overview'
  | 'sysadmin-monitor'
  | 'departments'
  | 'permissions'
  | 'company-info'
  | 'global-control'
  | 'audit-log'
  | AdminOperationalModuleId;

export interface AdminDepartmentTask {
  id: string;
  title: string;
  assignee: string;
  priority: 'normal' | 'high';
  status: 'open' | 'done';
  createdAt: string;
}

export type DepartmentAccessLevel = 'full' | 'operational' | 'readonly';

export type DepartmentEmployeeRole = 'supervisor' | 'operator' | 'support' | 'auditor';

export type DepartmentEmployeeStatus = 'active' | 'suspended';

export interface DepartmentEmployee {
  id: string;
  departmentId: string;
  departmentCode: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  role: DepartmentEmployeeRole;
  status: DepartmentEmployeeStatus;
  addedBy: string;
  addedByUid?: string;
  notes?: string;
  joinedAt: string;
  syncedToFirestore?: boolean;
}

export type AdminPermissionId =
  | 'view_analytics'
  | 'manage_captains'
  | 'manage_rides'
  | 'manage_pricing'
  | 'manage_map_icons'
  | 'monitor_safety_audio'
  | 'manage_tickets'
  | 'manage_riders_ratings'
  | 'manage_departments'
  | 'manage_department_staff'
  | 'global_system_control'
  | 'export_reports'
  | 'view_audit_logs';

export interface AdminDepartment {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  managerName: string;
  descriptionAr: string;
  descriptionEn: string;
  staffCount: number;
  monthlyBudgetEgp: number;
  status: 'active' | 'paused';
  accentColor: string;
  modules: AdminPortalSectionId[];
  permissions?: AdminPermissionId[];
  accessLevel?: DepartmentAccessLevel;
  employees?: DepartmentEmployee[];
  tasks: AdminDepartmentTask[];
  createdAt: string;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscountEgp: number;
  active: boolean;
  usageCount: number;
}

export interface GlobalAppControlConfig {
  appNameAr: string;
  appNameEn: string;
  supportPhone: string;
  maintenanceMode: boolean;
  maintenanceMessageAr: string;
  maintenanceMessageEn: string;
  announcementEnabled: boolean;
  announcementAr: string;
  announcementEn: string;
  allowNewRegistrations: boolean;
  safetyAudioRequired: boolean;
  surgeMultiplier: number;
  enabledTiers: Record<RideTier, boolean>;
  enabledPayments: Record<PaymentMethodId, boolean>;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  departmentLabel: string;
  actionAr: string;
  actionEn: string;
  severity: 'info' | 'warning' | 'success';
}

export type CaptainLeaderboardSortKey = 'composite' | 'rating' | 'trips';

export interface CaptainLeaderboardEntry {
  rank: number;
  captain: CaptainRecord;
  displayName: string;
  vehicleLabel: string;
  totalTrips: number;
  liveCompletedTrips: number;
  liveRevenueEgp: number;
  ratingDeltaVsFleet: number;
  tripSharePercent: number;
  performanceScore: number;
}

export interface CaptainLeaderboardSummary {
  totalCaptains: number;
  activeCount: number;
  suspendedCount: number;
  fleetAvgRating: number;
  totalCompletedTrips: number;
  maxTrips: number;
  topPerformer: CaptainLeaderboardEntry | null;
}

export interface RiderAccountRecord {
  id: string;
  uid?: string;
  name: string;
  phone: string;
  email?: string;
  walletBalance: number;
  preferredPayment: PaymentMethodId;
  riderRatingAverage: number;
  riderRatingCount: number;
  riderRatingSum: number;
  historicalRatedTrips?: number;
  historicalRatingSum?: number;
  source: 'firestore' | 'local';
}

export type RiderRatingFilter = 'all' | 'top' | 'watchlist' | 'unrated';
export type RiderRatingSortKey = 'average' | 'trips' | 'name';

export interface RiderRatingSummary {
  rider: RiderAccountRecord;
  completedTripsCount: number;
  ratedTripsCount: number;
  averageRating: number | null;
  ratingSum: number;
  totalSpentEgp: number;
  completedRides: RideHistoryItem[];
  starBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  tier: 'excellent' | 'good' | 'watchlist' | 'new';
}

export interface RiderRatingsOverview {
  entries: RiderRatingSummary[];
  totalRiders: number;
  ratedRidersCount: number;
  overallAverageRating: number;
  totalCompletedTrips: number;
  totalRatedTrips: number;
  topRatedRider: RiderRatingSummary | null;
  watchlistCount: number;
}

export type SysAdminAlertSeverity = 'critical' | 'warning' | 'info';

export type SysAdminAlertCategory =
  | 'safety'
  | 'system'
  | 'ticket'
  | 'department'
  | 'rider'
  | 'fleet';

export interface SysAdminMonitorAlert {
  id: string;
  severity: SysAdminAlertSeverity;
  category: SysAdminAlertCategory;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  targetSection: AdminPortalSectionId;
  actionType?:
    | 'resolve-sos'
    | 'resolve-ticket'
    | 'complete-task'
    | 'open-department'
    | 'open-section';
  entityId?: string;
  secondaryEntityId?: string;
}

export type SysAdminFollowUpStatus = 'open' | 'in-progress' | 'resolved';
export type SysAdminFollowUpPriority = 'urgent' | 'normal' | 'low';

export interface SysAdminFollowUpItem {
  id: string;
  title: string;
  departmentCode: string;
  departmentLabelAr: string;
  departmentLabelEn: string;
  ownerName: string;
  notes: string;
  priority: SysAdminFollowUpPriority;
  status: SysAdminFollowUpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SysAdminDepartmentHealthRow {
  department: AdminDepartment;
  openTasks: number;
  highPriorityOpenTasks: number;
  doneTasks: number;
  totalTasks: number;
  completionRate: number;
  permissionsCount: number;
  modulesCount: number;
  healthStatus: 'healthy' | 'attention' | 'paused';
}

export interface SysAdminMonitorSnapshot {
  systemHealth: 'nominal' | 'attention' | 'critical';
  activeSosCount: number;
  liveAudioCount: number;
  openTicketsCount: number;
  watchlistRidersCount: number;
  suspendedCaptainsCount: number;
  activeDepartmentsCount: number;
  pausedDepartmentsCount: number;
  totalOpenDepartmentTasks: number;
  highPriorityDepartmentTasks: number;
  overallTaskCompletionRate: number;
  openFollowUpsCount: number;
  resolvedFollowUpsCount: number;
  alerts: SysAdminMonitorAlert[];
  departmentRows: SysAdminDepartmentHealthRow[];
}

export interface CompanyBranch {
  id: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  managerName: string;
  isHeadquarters: boolean;
}

export interface CompanyInfoConfig {
  brandNameAr: string;
  brandNameEn: string;
  legalNameAr: string;
  legalNameEn: string;
  taglineAr: string;
  taglineEn: string;
  commercialRegister: string;
  taxCardNumber: string;
  licenseNumber: string;
  foundedYear: number;
  ceoNameAr: string;
  ceoNameEn: string;
  hotline: string;
  supportEmail: string;
  website: string;
  workingHoursAr: string;
  workingHoursEn: string;
  headquartersAr: string;
  headquartersEn: string;
  aboutAr: string;
  aboutEn: string;
  visionAr: string;
  visionEn: string;
  missionAr: string;
  missionEn: string;
  branches: CompanyBranch[];
  updatedAt: string;
}

