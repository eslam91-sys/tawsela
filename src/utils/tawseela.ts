import type {
  ActiveRide,
  ActiveRideStage,
  AdminAuditEntry,
  AdminDepartment,
  AdminDepartmentTask,
  AdminMetrics,
  AdminPermissionId,
  AdminPortalSectionId,
  AuthMethod,
  AuthMode,
  CaptainLeaderboardEntry,
  CaptainLeaderboardSortKey,
  CaptainLeaderboardSummary,
  CaptainRecord,
  CompanyBranch,
  CompanyInfoConfig,
  DepartmentAccessLevel,
  GlobalAppControlConfig,
  PaymentMethodId,
  PricingConfig,
  PromoCodeRecord,
  RideEstimate,
  RideHistoryItem,
  RideStatusEvent,
  RideTier,
  RiderAccountRecord,
  RiderRatingFilter,
  RiderRatingSortKey,
  RiderRatingSummary,
  RiderRatingsOverview,
  SafetyAudioSession,
  StudioLanguage,
  SupportTicket,
  SysAdminDepartmentHealthRow,
  SysAdminFollowUpItem,
  SysAdminFollowUpPriority,
  SysAdminFollowUpStatus,
  SysAdminMonitorAlert,
  SysAdminMonitorSnapshot,
  ToastNotification,
  UserProfile,
  UserRole,
  VehicleMarkerConfig,
  VehicleMarkerIconId,
  VehicleMarkerStyle,
  VehicleRideCategory,
} from '../types/tawseela.ts';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'أحمد سامي',
  email: '',
  phone: '+20 100 482 9104',
  role: 'rider',
  homeAddress: 'المعادي — شارع 9',
  workAddress: 'القرية الذكية — مبنى B4',
  walletBalance: 350,
  preferredPayment: 'card',
  vehicleModel: '',
  vehiclePlate: '',
  captainOnline: false,
  riderRatingAverage: 5.0,
  riderRatingCount: 0,
  riderRatingSum: 0,
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  baseFare: 18,
  perKmRate: 6.2,
  standardMultiplier: 1.0,
  comfortMultiplier: 1.32,
  flashMultiplier: 1.55,
};

export const INITIAL_CAPTAINS: CaptainRecord[] = [
  {
    id: 'cap-1',
    nameAr: 'كريم المنصوري',
    nameEn: 'Karim El-Mansoury',
    rating: 4.9,
    vehicleAr: 'هيونداي إلنترا · برتقالي',
    vehicleEn: 'Hyundai Elantra · Tawseela Amber',
    plate: 'س ط ن 4821',
    status: 'active',
    completedTrips: 342,
  },
  {
    id: 'cap-2',
    nameAr: 'ياسر عبد الرحمن',
    nameEn: 'Yasser Abdelrahman',
    rating: 4.8,
    vehicleAr: 'كيا سيراتو · برتقالي',
    vehicleEn: 'Kia Cerato · Tawseela Amber',
    plate: 'ق و م 9130',
    status: 'active',
    completedTrips: 218,
  },
  {
    id: 'cap-3',
    nameAr: 'عمر الهاشمي',
    nameEn: 'Omar Al-Hashimi',
    rating: 4.95,
    vehicleAr: 'تويوتا كورولا · برتقالي',
    vehicleEn: 'Toyota Corolla · Tawseela Amber',
    plate: 'أ ج د 3507',
    status: 'active',
    completedTrips: 489,
  },
  {
    id: 'cap-4',
    nameAr: 'حسام الدين علي',
    nameEn: 'Hossam El-Din Ali',
    rating: 4.7,
    vehicleAr: 'نيسان صني · فضي',
    vehicleEn: 'Nissan Sunny · Silver',
    plate: 'م ن ر 2194',
    status: 'suspended',
    completedTrips: 94,
  },
];

export const INITIAL_RIDERS: RiderAccountRecord[] = [
  {
    id: 'rider-1',
    name: 'أحمد سامي',
    phone: '+20 100 482 9104',
    email: 'ahmed.sami@tawseela.eg',
    walletBalance: 350,
    preferredPayment: 'card',
    riderRatingAverage: 4.5,
    riderRatingCount: 2,
    riderRatingSum: 9,
    historicalRatedTrips: 0,
    historicalRatingSum: 0,
    source: 'local',
  },
  {
    id: 'rider-2',
    name: 'سارة محمود',
    phone: '+20 101 739 2210',
    email: 'sara.mahmoud@tawseela.eg',
    walletBalance: 520,
    preferredPayment: 'wallet',
    riderRatingAverage: 4.83,
    riderRatingCount: 6,
    riderRatingSum: 29,
    historicalRatedTrips: 6,
    historicalRatingSum: 29,
    source: 'local',
  },
  {
    id: 'rider-3',
    name: 'خالد مصطفى',
    phone: '+20 122 548 6091',
    email: 'khaled.m@tawseela.eg',
    walletBalance: 140,
    preferredPayment: 'cash',
    riderRatingAverage: 3.75,
    riderRatingCount: 4,
    riderRatingSum: 15,
    historicalRatedTrips: 4,
    historicalRatingSum: 15,
    source: 'local',
  },
  {
    id: 'rider-4',
    name: 'نور الهدى علي',
    phone: '+20 111 890 4432',
    email: 'nour.ali@tawseela.eg',
    walletBalance: 680,
    preferredPayment: 'card',
    riderRatingAverage: 5.0,
    riderRatingCount: 8,
    riderRatingSum: 40,
    historicalRatedTrips: 8,
    historicalRatingSum: 40,
    source: 'local',
  },
];

export const INITIAL_RIDE_HISTORY: RideHistoryItem[] = [
  {
    id: 'ride-101',
    pickup: 'المعادي — شارع 9',
    destination: 'وسط البلد — طلعت حرب',
    fareAmount: 84,
    currency: 'EGP',
    distanceKm: 11.4,
    tier: 'comfort',
    paymentMethod: 'card',
    driverName: 'محمود الشاذلي',
    timestamp: 'اليوم · 02:15 م',
    status: 'completed',
    rating: 5,
    riderId: 'rider-1',
    riderName: 'أحمد سامي',
    riderRating: 5,
  },
  {
    id: 'ride-102',
    pickup: 'مدينة نصر — سيتي ستارز',
    destination: 'التجمع الخامس — كايرو فيستيفال',
    fareAmount: 112,
    currency: 'EGP',
    distanceKm: 14.8,
    tier: 'flash',
    paymentMethod: 'wallet',
    driverName: 'طارق فؤاد',
    timestamp: 'أمس · 08:40 م',
    status: 'completed',
    rating: 5,
    riderId: 'rider-1',
    riderName: 'أحمد سامي',
    riderRating: 4,
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-201',
    topic: 'مراجعة تكلفة رحلة',
    message: 'تم احتساب مسافة إضافية بسبب تحويل مروري في شارع صلاح سالم.',
    createdAt: 'اليوم · 11:20 ص',
    status: 'open',
    userName: 'سارة محمود',
  },
  {
    id: 'tkt-202',
    topic: 'مفقودات داخل السيارة',
    message: 'نسيت حقيبة أوراق صغيرة في المقعد الخلفي مع الكابتن كريم.',
    createdAt: 'أمس · 09:10 م',
    status: 'resolved',
    userName: 'خالد حسن',
  },
];

export const QUICK_PLACES: Record<
  StudioLanguage,
  Array<{ label: string; address: string }>
> = {
  ar: [
    { label: 'ميدان التحرير', address: 'ميدان التحرير، وسط البلد، القاهرة' },
    { label: 'مطار القاهرة', address: 'مطار القاهرة الدولي — صالة 3' },
    { label: 'الزمالك', address: 'الزمالك — شارع 26 يوليو' },
    { label: 'كايرو فيستيفال', address: 'التجمع الخامس — كايرو فيستيفال سيتي' },
  ],
  en: [
    { label: 'Tahrir Square', address: 'Tahrir Square, Downtown Cairo' },
    { label: 'Cairo Airport', address: 'Cairo International Airport — Terminal 3' },
    { label: 'Zamalek', address: 'Zamalek — 26th July Corridor' },
    { label: 'Cairo Festival', address: 'New Cairo — Cairo Festival City' },
  ],
};

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function calculateRideEstimate(
  pickup: string,
  destination: string,
  tier: RideTier,
  language: StudioLanguage,
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG
): RideEstimate {
  const cleanPickup = pickup.trim();
  const cleanDest = destination.trim();
  const seed = hashString(`${cleanPickup}|${cleanDest}`);
  const distanceKm = Number((3.4 + (seed % 210) / 10).toFixed(1));

  const tierMultiplier: Record<RideTier, number> = {
    standard: pricing.standardMultiplier,
    comfort: pricing.comfortMultiplier,
    flash: pricing.flashMultiplier,
  };

  const fareAmount = Math.max(
    10,
    Math.round(
      (pricing.baseFare + distanceKm * pricing.perKmRate) * tierMultiplier[tier]
    )
  );

  const etaMinutes = 2 + (seed % 6);
  const durationMinutes = Math.max(7, Math.round(distanceKm * 2.1 + 4));

  return {
    distanceKm,
    etaMinutes,
    durationMinutes,
    fareAmount,
    currency: language === 'ar' ? 'ج.م' : 'EGP',
  };
}

export interface ValidationResult {
  valid: boolean;
  pickupError?: string;
  destinationError?: string;
}

export function validateRideInputs(
  pickup: string,
  destination: string,
  language: StudioLanguage
): ValidationResult {
  const cleanPickup = pickup.trim();
  const cleanDest = destination.trim();
  const errors: ValidationResult = { valid: true };

  if (cleanPickup.length < 2) {
    errors.valid = false;
    errors.pickupError =
      language === 'ar'
        ? 'يرجى إدخال نقطة الانطلاق'
        : 'Please enter a pickup location';
  }

  if (cleanDest.length < 2) {
    errors.valid = false;
    errors.destinationError =
      language === 'ar'
        ? 'يرجى إدخال وجهة الوصول'
        : 'Please enter a destination';
  } else if (
    cleanPickup.length >= 2 &&
    cleanPickup.toLowerCase() === cleanDest.toLowerCase()
  ) {
    errors.valid = false;
    errors.destinationError =
      language === 'ar'
        ? 'يجب أن تختلف الوجهة عن نقطة الانطلاق'
        : 'Destination must differ from pickup';
  }

  return errors;
}

export function validateCaptainInput(
  name: string,
  vehicle: string,
  plate: string,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  if (name.trim().length < 2) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال اسم الكابتن'
          : 'Please enter captain name',
    };
  }
  if (vehicle.trim().length < 2) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال نوع السيارة'
          : 'Please enter vehicle model',
    };
  }
  if (plate.trim().length < 3) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال رقم اللوحة'
          : 'Please enter license plate',
    };
  }
  return { valid: true };
}

export function createActiveRide(
  pickup: string,
  destination: string,
  tier: RideTier,
  paymentMethod: PaymentMethodId,
  language: StudioLanguage,
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG,
  captains: CaptainRecord[] = INITIAL_CAPTAINS
): ActiveRide {
  const estimate = calculateRideEstimate(
    pickup,
    destination,
    tier,
    language,
    pricing
  );
  const activePool = captains.filter((c) => c.status === 'active');
  const pool = activePool.length > 0 ? activePool : INITIAL_CAPTAINS;
  const seed = hashString(`${pickup}|${destination}`);
  const driver = pool[seed % pool.length];

  return {
    id: `ride-${Date.now()}`,
    pickup: pickup.trim(),
    destination: destination.trim(),
    tier,
    paymentMethod,
    driverName: language === 'ar' ? driver.nameAr : driver.nameEn,
    driverRating: driver.rating,
    vehicleModel: language === 'ar' ? driver.vehicleAr : driver.vehicleEn,
    vehiclePlate: driver.plate,
    estimate,
    stage: 'matching',
  };
}

export function advanceRideStage(current: ActiveRideStage): ActiveRideStage {
  if (current === 'matching') return 'arriving';
  if (current === 'arriving') return 'arrived';
  if (current === 'arrived') return 'in-progress';
  return 'completed';
}

export function applyWalletRidePayment(
  balance: number,
  fare: number,
  method: PaymentMethodId
): number {
  if (method !== 'wallet') return balance;
  return Math.max(0, balance - fare);
}

export function topUpWalletBalance(balance: number, amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return balance;
  return Math.round(balance + amount);
}

export function buildHistoryEntryFromActiveRide(
  ride: ActiveRide,
  language: StudioLanguage,
  status: 'completed' | 'cancelled',
  rating?: number,
  riderContext?: { riderId?: string; riderName?: string; riderRating?: number }
): RideHistoryItem {
  const safeRiderRating =
    status === 'completed' &&
    typeof riderContext?.riderRating === 'number' &&
    Number.isFinite(riderContext.riderRating)
      ? Math.min(5, Math.max(1, Math.round(riderContext.riderRating)))
      : undefined;

  return {
    id: ride.id,
    pickup: ride.pickup,
    destination: ride.destination,
    fareAmount: status === 'cancelled' ? 0 : ride.estimate.fareAmount,
    currency: ride.estimate.currency,
    distanceKm: ride.estimate.distanceKm,
    tier: ride.tier,
    paymentMethod: ride.paymentMethod,
    driverName: ride.driverName,
    timestamp: language === 'ar' ? 'الآن' : 'Just now',
    status,
    rating,
    riderId: riderContext?.riderId,
    riderName: riderContext?.riderName,
    riderRating: safeRiderRating,
  };
}

export function computeAdminMetrics(
  history: RideHistoryItem[],
  captains: CaptainRecord[],
  tickets: SupportTicket[],
  activeRide: ActiveRide | null
): AdminMetrics {
  const completedRides = history.filter((h) => h.status === 'completed');
  const totalRevenue = completedRides.reduce((sum, h) => sum + h.fareAmount, 0);
  const activeCaptains = captains.filter((c) => c.status === 'active').length;
  const openTickets = tickets.filter((t) => t.status === 'open').length;

  return {
    totalRides: history.length + (activeRide ? 1 : 0),
    completedRides: completedRides.length,
    totalRevenue,
    activeCaptains,
    openTickets,
  };
}

export interface CaptainPatch {
  name: string;
  vehicle: string;
  plate: string;
  rating: number;
  completedTrips: number;
  status: 'active' | 'suspended';
}

export function updateCaptainRecord(
  captains: CaptainRecord[],
  id: string,
  patch: CaptainPatch
): CaptainRecord[] {
  const safeName = patch.name.trim();
  const safeVehicle = patch.vehicle.trim();
  const safePlate = patch.plate.trim();
  const safeRating = Math.min(5, Math.max(1, Number(patch.rating) || 5));
  const safeTrips = Math.max(0, Math.round(Number(patch.completedTrips) || 0));

  return captains.map((c) =>
    c.id === id
      ? {
          ...c,
          nameAr: safeName,
          nameEn: safeName,
          vehicleAr: safeVehicle,
          vehicleEn: safeVehicle,
          plate: safePlate,
          rating: Number(safeRating.toFixed(2)),
          completedTrips: safeTrips,
          status: patch.status,
        }
      : c
  );
}

export function deleteCaptainRecord(
  captains: CaptainRecord[],
  id: string
): CaptainRecord[] {
  return captains.filter((c) => c.id !== id);
}

export interface RideHistoryPatch {
  pickup: string;
  destination: string;
  driverName: string;
  fareAmount: number;
  distanceKm: number;
  tier: RideTier;
  status: 'completed' | 'cancelled';
}

export function validateRideHistoryPatch(
  pickup: string,
  destination: string,
  driverName: string,
  fareAmount: number,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  if (pickup.trim().length < 2 || destination.trim().length < 2) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال نقطة الانطلاق والوجهة'
          : 'Please enter valid pickup and destination',
    };
  }
  if (driverName.trim().length < 2) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال اسم الكابتن'
          : 'Please enter captain name',
    };
  }
  if (!Number.isFinite(fareAmount) || fareAmount < 0) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يجب أن تكون الأجرة رقماً صحيحاً غير سالب'
          : 'Fare must be a non-negative number',
    };
  }
  return { valid: true };
}

export function updateRideHistoryItem(
  history: RideHistoryItem[],
  id: string,
  patch: RideHistoryPatch
): RideHistoryItem[] {
  return history.map((r) =>
    r.id === id
      ? {
          ...r,
          pickup: patch.pickup.trim(),
          destination: patch.destination.trim(),
          driverName: patch.driverName.trim(),
          fareAmount: Math.max(0, Math.round(Number(patch.fareAmount) || 0)),
          distanceKm: Math.max(0.5, Number(Number(patch.distanceKm).toFixed(1)) || r.distanceKm),
          tier: patch.tier,
          status: patch.status,
        }
      : r
  );
}

export function deleteRideHistoryItem(
  history: RideHistoryItem[],
  id: string
): RideHistoryItem[] {
  return history.filter((r) => r.id !== id);
}

export function validateTicketInput(
  topic: string,
  message: string,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  if (topic.trim().length < 2) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال عنوان التذكرة'
          : 'Please enter ticket topic',
    };
  }
  if (message.trim().length < 3) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال تفاصيل التذكرة'
          : 'Please enter ticket details',
    };
  }
  return { valid: true };
}

export function updateSupportTicket(
  tickets: SupportTicket[],
  id: string,
  patch: {
    topic: string;
    message: string;
    userName: string;
    status: 'open' | 'resolved';
  }
): SupportTicket[] {
  return tickets.map((t) =>
    t.id === id
      ? {
          ...t,
          topic: patch.topic.trim(),
          message: patch.message.trim(),
          userName: patch.userName.trim() || t.userName,
          status: patch.status,
        }
      : t
  );
}

export function deleteSupportTicket(
  tickets: SupportTicket[],
  id: string
): SupportTicket[] {
  return tickets.filter((t) => t.id !== id);
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export function calculateFareFromMetrics(
  distanceKm: number,
  durationMinutes: number,
  tier: RideTier,
  language: StudioLanguage,
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG
): RideEstimate {
  const safeKm = Math.max(0.5, Number(distanceKm.toFixed(1)));
  const safeDuration = Math.max(2, Math.round(durationMinutes));
  const tierMultiplier: Record<RideTier, number> = {
    standard: pricing.standardMultiplier,
    comfort: pricing.comfortMultiplier,
    flash: pricing.flashMultiplier,
  };
  const fareAmount = Math.max(
    10,
    Math.round(
      (pricing.baseFare + safeKm * pricing.perKmRate) * tierMultiplier[tier]
    )
  );
  const etaMinutes = tier === 'flash' ? 2 : tier === 'comfort' ? 4 : 5;

  return {
    distanceKm: safeKm,
    etaMinutes,
    durationMinutes: safeDuration,
    fareAmount,
    currency: language === 'ar' ? 'ج.م' : 'EGP',
  };
}

export function interpolateRoutePoint(
  path: LatLngPoint[],
  stage?: ActiveRideStage
): LatLngPoint | null {
  if (!path || path.length === 0) return null;
  if (path.length === 1) return path[0];

  const ratio =
    stage === 'arriving'
      ? 0.25
      : stage === 'arrived'
      ? 0.02
      : stage === 'in-progress'
      ? 0.62
      : stage === 'completed'
      ? 1
      : 0.08;

  const targetIdx = ratio * (path.length - 1);
  const lowerIdx = Math.floor(targetIdx);
  const upperIdx = Math.min(path.length - 1, Math.ceil(targetIdx));
  const frac = targetIdx - lowerIdx;

  const p1 = path[lowerIdx];
  const p2 = path[upperIdx];
  return {
    lat: p1.lat + (p2.lat - p1.lat) * frac,
    lng: p1.lng + (p2.lng - p1.lng) * frac,
  };
}

export function isMapsQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? `${err.name} ${err.message}`
      : JSON.stringify(err);
  const upper = text.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('429')
  );
}

export function isMapsBillingOrAuthError(err: unknown): boolean {
  if (!err) return false;
  let text = '';
  if (typeof err === 'string') {
    text = err;
  } else if (err instanceof Error) {
    text = `${err.name} ${err.message}`;
  } else {
    try {
      text = JSON.stringify(err);
    } catch {
      text = String(err);
    }
  }
  const upper = text.toUpperCase();
  return (
    upper.includes('BILLINGNOTENABLEDMAPERROR') ||
    upper.includes('APINOTACTIVATEDMAPERROR') ||
    upper.includes('INVALIDKEYMAPERROR') ||
    upper.includes('EXPIREDKEYMAPERROR') ||
    upper.includes('REFERERNOTALLOWEDMAPERROR') ||
    upper.includes('APIPROJECTMAPERROR') ||
    upper.includes('OVERQUOTAMAPERROR')
  );
}

export function isConfiguredMapsApiKey(apiKey: string | undefined): boolean {
  const trimmed = (apiKey ?? '').trim();
  if (trimmed.length < 10 || /\s/.test(trimmed)) return false;
  const upper = trimmed.toUpperCase();
  if (
    upper === 'UNDEFINED' ||
    upper === 'NULL' ||
    upper.includes('YOUR_API_KEY') ||
    upper.includes('GOOGLE_MAPS_API_KEY') ||
    upper.includes('PLACEHOLDER') ||
    upper.includes('REPLACE_ME')
  ) {
    return false;
  }
  return true;
}

// --- Blueprint-Synchronized Auth & Account Helpers ---
export const ACCOUNT_FIELD_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 160,
  phoneMax: 32,
  addressMax: 160,
  vehicleModelMin: 2,
  vehicleModelMax: 80,
  vehiclePlateMin: 3,
  vehiclePlateMax: 32,
} as const;

export function normalizePhoneNumber(raw: string): string {
  const compact = raw.replace(/[\s\-().]/g, '').trim();
  if (!compact) return '';
  if (compact.startsWith('00')) {
    return `+${compact.slice(2)}`;
  }
  // Convert standard Egyptian 11-digit mobile numbers (010/011/012/015...) to E.164
  if (/^01[0125]\d{8}$/.test(compact)) {
    return `+20${compact.slice(1)}`;
  }
  if (/^201[0125]\d{8}$/.test(compact)) {
    return `+${compact}`;
  }
  return compact;
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > ACCOUNT_FIELD_LIMITS.emailMax) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidE164Phone(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  return /^\+[1-9]\d{7,14}$/.test(normalized);
}

export interface EmailAuthInput {
  mode: AuthMode;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  vehicleModel: string;
  vehiclePlate: string;
}

export function validateEmailAuthInput(
  input: EmailAuthInput,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = language === 'ar';

  if (input.mode === 'register') {
    const cleanName = input.name.trim();
    if (
      cleanName.length < ACCOUNT_FIELD_LIMITS.nameMin ||
      cleanName.length > ACCOUNT_FIELD_LIMITS.nameMax
    ) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال الاسم الكامل (حرفين على الأقل)'
          : 'Please enter your full name (at least 2 characters)',
      };
    }
  }

  if (!isValidEmailAddress(input.email)) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال بريد إلكتروني صحيح'
        : 'Please enter a valid email address',
    };
  }

  if (input.password.length < 6) {
    return {
      valid: false,
      error: isAr
        ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل'
        : 'Password must be at least 6 characters',
    };
  }

  if (input.mode === 'register' && input.phone.trim().length > 0 && !isValidE164Phone(input.phone)) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال رقم موبايل صحيح (مثال: 01001234567 أو +201001234567)'
        : 'Please enter a valid mobile number (e.g. +201001234567)',
    };
  }

  if (input.mode === 'register' && input.role === 'captain') {
    if (input.vehicleModel.trim().length < ACCOUNT_FIELD_LIMITS.vehicleModelMin) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال نوع وموديل السيارة للتسجيل ككابتن'
          : 'Please enter your vehicle model to register as a Captain',
      };
    }
    if (input.vehiclePlate.trim().length < ACCOUNT_FIELD_LIMITS.vehiclePlateMin) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال رقم لوحة السيارة للتسجيل ككابتن'
          : 'Please enter your license plate to register as a Captain',
      };
    }
  }

  return { valid: true };
}

export interface PhoneAuthInput {
  mode: AuthMode;
  name: string;
  phone: string;
  role: UserRole;
  vehicleModel: string;
  vehiclePlate: string;
}

export function validatePhoneAuthInput(
  input: PhoneAuthInput,
  language: StudioLanguage
): { valid: boolean; normalizedPhone?: string; error?: string } {
  const isAr = language === 'ar';

  if (input.mode === 'register') {
    const cleanName = input.name.trim();
    if (
      cleanName.length < ACCOUNT_FIELD_LIMITS.nameMin ||
      cleanName.length > ACCOUNT_FIELD_LIMITS.nameMax
    ) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال الاسم الكامل (حرفين على الأقل)'
          : 'Please enter your full name (at least 2 characters)',
      };
    }
  }

  const normalizedPhone = normalizePhoneNumber(input.phone);
  if (!isValidE164Phone(normalizedPhone)) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال رقم موبايل صحيح مع كود الدولة (مثال: 01001234567 أو +201001234567)'
        : 'Please enter a valid phone number with country code (e.g. +201001234567)',
    };
  }

  if (input.mode === 'register' && input.role === 'captain') {
    if (input.vehicleModel.trim().length < ACCOUNT_FIELD_LIMITS.vehicleModelMin) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال نوع وموديل السيارة للتسجيل ككابتن'
          : 'Please enter your vehicle model to register as a Captain',
      };
    }
    if (input.vehiclePlate.trim().length < ACCOUNT_FIELD_LIMITS.vehiclePlateMin) {
      return {
        valid: false,
        error: isAr
          ? 'يرجى إدخال رقم لوحة السيارة للتسجيل ككابتن'
          : 'Please enter your license plate to register as a Captain',
      };
    }
  }

  return { valid: true, normalizedPhone };
}

export function validateOtpCode(
  code: string,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  const clean = code.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) {
    return {
      valid: false,
      error:
        language === 'ar'
          ? 'يرجى إدخال رمز التحقق المكوّن من 6 أرقام'
          : 'Please enter the 6-digit verification code',
    };
  }
  return { valid: true };
}

export function sanitizeUserAccountFields(input: {
  name: string;
  email?: string;
  phone?: string;
  role: UserRole;
  authProvider: AuthMethod;
  homeAddress?: string;
  workAddress?: string;
  walletBalance?: number;
  preferredPayment?: PaymentMethodId;
  vehicleModel?: string;
  vehiclePlate?: string;
  captainOnline?: boolean;
  riderRatingAverage?: number;
  riderRatingCount?: number;
  riderRatingSum?: number;
}) {
  const safeName = (input.name || 'مستخدم توصيلة')
    .trim()
    .slice(0, ACCOUNT_FIELD_LIMITS.nameMax);
  const finalName = safeName.length >= 2 ? safeName : 'مستخدم توصيلة';
  const safeVehicleModel = (input.vehicleModel ?? '')
    .trim()
    .slice(0, ACCOUNT_FIELD_LIMITS.vehicleModelMax);
  const safeVehiclePlate = (input.vehiclePlate ?? '')
    .trim()
    .slice(0, ACCOUNT_FIELD_LIMITS.vehiclePlateMax);

  const safeRatingCount = Math.min(
    1000000,
    Math.max(0, Math.round(Number(input.riderRatingCount ?? 0) || 0))
  );
  const safeRatingSum = Math.min(
    5000000,
    Math.max(0, Number(input.riderRatingSum ?? 0) || 0)
  );
  const rawAverage =
    input.riderRatingAverage !== undefined && Number.isFinite(Number(input.riderRatingAverage))
      ? Number(input.riderRatingAverage)
      : safeRatingCount > 0
      ? Number((safeRatingSum / safeRatingCount).toFixed(2))
      : 5.0;
  const safeRatingAverage = Math.min(5, Math.max(0, Number(rawAverage.toFixed(2))));

  return {
    name: finalName,
    email: (input.email ?? '').trim().slice(0, ACCOUNT_FIELD_LIMITS.emailMax),
    phone: (input.phone ?? '').trim().slice(0, ACCOUNT_FIELD_LIMITS.phoneMax),
    role: input.role === 'captain' ? ('captain' as const) : ('rider' as const),
    authProvider: input.authProvider,
    homeAddress: (input.homeAddress ?? DEFAULT_USER_PROFILE.homeAddress)
      .trim()
      .slice(0, ACCOUNT_FIELD_LIMITS.addressMax),
    workAddress: (input.workAddress ?? DEFAULT_USER_PROFILE.workAddress)
      .trim()
      .slice(0, ACCOUNT_FIELD_LIMITS.addressMax),
    walletBalance: Math.min(
      1000000,
      Math.max(0, Math.round(Number(input.walletBalance ?? 350)))
    ),
    preferredPayment: input.preferredPayment ?? ('card' as const),
    vehicleModel:
      input.role === 'captain'
        ? safeVehicleModel.length >= 2
          ? safeVehicleModel
          : 'هيونداي إلنترا'
        : safeVehicleModel,
    vehiclePlate:
      input.role === 'captain'
        ? safeVehiclePlate.length >= 3
          ? safeVehiclePlate
          : 'ت و ص 1001'
        : safeVehiclePlate,
    captainOnline: Boolean(input.captainOnline),
    riderRatingAverage: safeRatingAverage,
    riderRatingCount: safeRatingCount,
    riderRatingSum: safeRatingSum,
  };
}

export function mapFirebaseAuthError(
  err: unknown,
  language: StudioLanguage
): { message: string; code?: string; needsConsoleEnable?: 'email' | 'phone' } {
  const isAr = language === 'ar';
  let code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').trim()
      : '';
  const rawMessage =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: unknown }).message ?? '')
      : typeof err === 'string'
      ? err
      : '';

  if (!code && rawMessage) {
    const authCodeMatch = rawMessage.match(/auth\/[a-z0-9-]+/i);
    if (authCodeMatch) {
      code = authCodeMatch[0].toLowerCase();
    } else if (/permission[-_\s]denied/i.test(rawMessage)) {
      code = 'firestore/permission-denied';
    } else if (/recaptcha/i.test(rawMessage)) {
      code = 'auth/captcha-check-failed';
    }
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: isAr
          ? 'بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.'
          : 'Invalid credentials. Please check your email and password.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        message: isAr
          ? 'هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.'
          : 'This email is already registered. Please sign in instead.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: isAr
          ? 'كلمة المرور ضعيفة جداً. اختر كلمة مرور من 6 أحرف على الأقل.'
          : 'Password is too weak. Use at least 6 characters.',
      };
    case 'auth/invalid-email':
      return {
        code,
        message: isAr
          ? 'صيغة البريد الإلكتروني غير صحيحة.'
          : 'The email address is not valid.',
      };
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return {
        code,
        message: isAr
          ? 'رقم الموبايل غير صحيح. استخدم الصيغة الدولية مثل +201001234567.'
          : 'Invalid phone number. Use international format such as +201001234567.',
      };
    case 'auth/invalid-verification-code':
    case 'auth/missing-verification-code':
    case 'auth/code-expired':
      return {
        code,
        message: isAr
          ? 'رمز التحقق غير صحيح أو منتهي الصلاحية. حاول مرة أخرى.'
          : 'Invalid or expired verification code. Please try again.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: isAr
          ? 'تم إغلاق نافذة تسجيل الدخول عبر جوجل قبل إكمال العملية.'
          : 'Google sign-in popup was closed before completing.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: isAr
          ? 'حظر المتصفح نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة (Pop-ups) لهذا الموقع أو فتح التطبيق في تبويب مستقل ثم المحاولة مجدداً.'
          : 'Your browser blocked the sign-in popup. Please allow pop-ups for this site or open the app in a separate tab and try again.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: isAr
          ? 'هذا النطاق غير مضاف في Authorized domains داخل إعدادات Firebase Authentication. أضِف النطاق من Authentication > Settings > Authorized domains.'
          : 'This domain is not authorized in Firebase Authentication. Add it under Authentication > Settings > Authorized domains.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: isAr
          ? 'هذه الطريقة غير مفعّلة بعد في Firebase Console. يرجى تفعيل Email/Password أو Phone من Authentication > Sign-in method، أو استخدام الدخول عبر جوجل.'
          : 'This sign-in provider is not enabled in Firebase Console yet. Enable Email/Password or Phone under Authentication > Sign-in method, or use Google Sign-In.',
        needsConsoleEnable: 'email',
      };
    case 'auth/billing-not-enabled':
      return {
        code,
        message: isAr
          ? 'إرسال رسائل SMS الفعلية يتطلب تفعيل خطة الفوترة (Blaze) في Firebase، أو إضافة رقم اختبار من Authentication > Sign-in method > Phone > Phone numbers for testing.'
          : 'Sending real SMS requires Firebase Blaze billing, or adding a test phone number under Authentication > Sign-in method > Phone > Phone numbers for testing.',
        needsConsoleEnable: 'phone',
      };
    case 'auth/quota-exceeded':
      return {
        code,
        message: isAr
          ? 'تم تجاوز الحصة اليومية لرسائل التحقق SMS مؤقتاً. يمكنك استخدام أرقام الاختبار في Firebase أو الدخول عبر جوجل أو البريد الإلكتروني.'
          : 'Daily SMS quota exceeded. Use Firebase test phone numbers, Google Sign-In, or Email/Password.',
      };
    case 'auth/captcha-check-failed':
    case 'auth/invalid-app-credential':
    case 'auth/missing-app-credential':
    case 'auth/app-not-authorized':
      return {
        code,
        message: isAr
          ? 'تعذر التحقق الأمني (reCAPTCHA) لإرسال رسالة الموبايل داخل الإطار المدمج. افتح التطبيق في تبويب مستقل، أو أضف رقم اختبار في Firebase Console > Phone > Phone numbers for testing، أو استخدم الدخول عبر جوجل/البريد الإلكتروني.'
          : 'Phone reCAPTCHA verification failed inside the embedded frame. Open the app in a new tab, configure a test phone number in Firebase Console, or sign in with Google/Email.',
        needsConsoleEnable: 'phone',
      };
    case 'auth/internal-error':
      return {
        code,
        message: isAr
          ? 'تعذر إكمال التحقق مع Firebase (قد يكون بسبب قيود reCAPTCHA أو النوافذ المنبثقة داخل الإطار المدمج). افتح التطبيق في تبويب مستقل وجرّب مرة أخرى.'
          : 'Firebase internal authentication error (often caused by embedded iframe reCAPTCHA or popup restrictions). Open the app in a standalone tab and try again.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: isAr
          ? 'تعذر الاتصال بخوادم المصادقة. تأكد من اتصالك بالإنترنت وحاول مجدداً.'
          : 'Network error while connecting to authentication servers. Check your connection and try again.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: isAr
          ? 'يوجد حساب مرتبط بهذا البريد الإلكتروني بطريقة دخول أخرى. جرّب الدخول عبر جوجل أو البريد الإلكتروني.'
          : 'An account already exists with this email using a different sign-in method.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: isAr
          ? 'تم تعطيل هذا الحساب. تواصل مع الدعم للمساعدة.'
          : 'This account has been disabled. Please contact support.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: isAr
          ? 'تم تجاوز عدد المحاولات المسموح بها مؤقتاً. يرجى الانتظار قليلاً ثم المحاولة.'
          : 'Too many attempts. Please wait a moment and try again.',
      };
    case 'firestore/permission-denied':
      return {
        code,
        message: isAr
          ? 'تم التحقق من هويتك ولكن تعذر حفظ بيانات الحساب في قاعدة البيانات. تأكد من تفعيل البريد الإلكتروني أو إعادة المحاولة.'
          : 'Signed in, but saving your account profile to Firestore was denied. Verify your email or try again.',
      };
    default:
      return {
        code: code || undefined,
        message: isAr
          ? code
            ? `تعذر إتمام المصادقة حالياً (${code}). يرجى المحاولة مرة أخرى.`
            : 'تعذر إتمام المصادقة حالياً. يرجى المحاولة مرة أخرى.'
          : code
          ? `Authentication failed (${code}). Please try again.`
          : 'Authentication failed. Please try again.',
      };
  }
}

export interface DashboardSeriesPoint {
  key: string;
  label: string;
  revenue: number;
  rides: number;
}

export interface DashboardBreakdownItem {
  id: string;
  label: string;
  count: number;
  revenue: number;
  sharePercent: number;
}

export interface DashboardAnalytics {
  totalRevenue: number;
  totalRides: number;
  completedRides: number;
  cancelledRides: number;
  activeRidesCount: number;
  completionRate: number;
  averageFare: number;
  totalDistanceKm: number;
  averageDistanceKm: number;
  activeCaptains: number;
  totalCaptains: number;
  averageCaptainRating: number;
  openTickets: number;
  resolvedTickets: number;
  series: DashboardSeriesPoint[];
  tierBreakdown: DashboardBreakdownItem[];
  paymentBreakdown: DashboardBreakdownItem[];
  topCaptains: CaptainRecord[];
}

export function computeDashboardAnalytics(
  history: RideHistoryItem[],
  captains: CaptainRecord[],
  tickets: SupportTicket[],
  activeRide: ActiveRide | null,
  timeframe: 'today' | '7d' | '30d',
  language: StudioLanguage
): DashboardAnalytics {
  const isAr = language === 'ar';
  const completedHistory = history.filter((item) => item.status === 'completed');
  const cancelledHistory = history.filter((item) => item.status === 'cancelled');
  const activeRidesCount = activeRide ? 1 : 0;

  const baseRevenue = completedHistory.reduce((sum, item) => sum + item.fareAmount, 0);
  const activeFare = activeRide ? activeRide.estimate.fareAmount : 0;
  const baseDistanceKm = Number(
    (
      completedHistory.reduce((sum, item) => sum + item.distanceKm, 0) +
      (activeRide ? activeRide.estimate.distanceKm : 0)
    ).toFixed(1)
  );

  // Baseline historical window multiplier so switching timeframe visibly reflects period volume
  // while keeping every live booked/completed ride reflected in all views.
  const periodFactor = timeframe === 'today' ? 1 : timeframe === '7d' ? 6.4 : 24.8;
  const historicalBaselineRevenue =
    timeframe === 'today' ? 0 : timeframe === '7d' ? 4820 : 19450;
  const historicalBaselineRides =
    timeframe === 'today' ? 0 : timeframe === '7d' ? 42 : 168;
  const historicalBaselineCancelled =
    timeframe === 'today' ? 0 : timeframe === '7d' ? 3 : 11;
  const historicalBaselineKm =
    timeframe === 'today' ? 0 : timeframe === '7d' ? 412.5 : 1640.0;

  const completedRides = completedHistory.length + historicalBaselineRides;
  const cancelledRides = cancelledHistory.length + historicalBaselineCancelled;
  const totalRides = completedRides + cancelledRides + activeRidesCount;
  const totalRevenue = Math.round(baseRevenue + activeFare + historicalBaselineRevenue);
  const completionRate =
    completedRides + cancelledRides > 0
      ? Math.round((completedRides / (completedRides + cancelledRides)) * 100)
      : 100;
  const averageFare =
    completedRides + activeRidesCount > 0
      ? Math.round(totalRevenue / (completedRides + activeRidesCount))
      : 0;
  const totalDistanceKm = Number((baseDistanceKm + historicalBaselineKm).toFixed(1));
  const averageDistanceKm =
    completedRides + activeRidesCount > 0
      ? Number((totalDistanceKm / (completedRides + activeRidesCount)).toFixed(1))
      : 0;

  const activeCaptains = captains.filter((c) => c.status === 'active').length;
  const totalCaptains = captains.length;
  const averageCaptainRating =
    totalCaptains > 0
      ? Number(
          (
            captains.reduce((sum, c) => sum + c.rating, 0) / totalCaptains
          ).toFixed(2)
        )
      : 0;

  const openTickets = tickets.filter((t) => t.status === 'open').length;
  const resolvedTickets = tickets.filter((t) => t.status === 'resolved').length;

  const liveAddRevenue = baseRevenue + activeFare;
  const liveAddRides = completedHistory.length + activeRidesCount;

  const series: DashboardSeriesPoint[] =
    timeframe === 'today'
      ? [
          { key: '08:00', label: isAr ? '8 ص' : '8 AM', revenue: 145, rides: 2 },
          { key: '10:00', label: isAr ? '10 ص' : '10 AM', revenue: 230, rides: 3 },
          { key: '12:00', label: isAr ? '12 م' : '12 PM', revenue: 188, rides: 2 },
          { key: '14:00', label: isAr ? '2 م' : '2 PM', revenue: 274, rides: 4 },
          { key: '16:00', label: isAr ? '4 م' : '4 PM', revenue: 312, rides: 4 },
          {
            key: 'now',
            label: isAr ? 'الآن' : 'Now',
            revenue: Math.max(120, liveAddRevenue),
            rides: Math.max(1, liveAddRides),
          },
        ]
      : timeframe === '7d'
      ? [
          { key: 'sat', label: isAr ? 'السبت' : 'Sat', revenue: 640, rides: 6 },
          { key: 'sun', label: isAr ? 'الأحد' : 'Sun', revenue: 790, rides: 7 },
          { key: 'mon', label: isAr ? 'الاثنين' : 'Mon', revenue: 910, rides: 8 },
          { key: 'tue', label: isAr ? 'الثلاثاء' : 'Tue', revenue: 720, rides: 6 },
          { key: 'wed', label: isAr ? 'الأربعاء' : 'Wed', revenue: 885, rides: 8 },
          { key: 'thu', label: isAr ? 'الخميس' : 'Thu', revenue: 1090, rides: 10 },
          {
            key: 'fri',
            label: isAr ? 'اليوم' : 'Today',
            revenue: Math.round(520 + liveAddRevenue),
            rides: 5 + liveAddRides,
          },
        ]
      : [
          { key: 'w1', label: isAr ? 'الأسبوع 1' : 'Week 1', revenue: 4320, rides: 38 },
          { key: 'w2', label: isAr ? 'الأسبوع 2' : 'Week 2', revenue: 4980, rides: 44 },
          { key: 'w3', label: isAr ? 'الأسبوع 3' : 'Week 3', revenue: 5410, rides: 47 },
          {
            key: 'w4',
            label: isAr ? 'الأسبوع 4' : 'Week 4',
            revenue: Math.round(4740 + liveAddRevenue * (periodFactor / 24.8)),
            rides: 39 + liveAddRides,
          },
        ];

  const allCompletedRidesForBreakdown: Array<{
    tier: RideTier;
    paymentMethod: PaymentMethodId;
    fareAmount: number;
  }> = [
    ...completedHistory.map((h) => ({
      tier: h.tier,
      paymentMethod: h.paymentMethod,
      fareAmount: h.fareAmount,
    })),
    ...(activeRide
      ? [
          {
            tier: activeRide.tier,
            paymentMethod: activeRide.paymentMethod,
            fareAmount: activeRide.estimate.fareAmount,
          },
        ]
      : []),
  ];

  const totalBreakdownCount = Math.max(1, allCompletedRidesForBreakdown.length);

  const tierDefs: Array<{ id: RideTier; ar: string; en: string }> = [
    { id: 'flash', ar: 'فلاش', en: 'Flash' },
    { id: 'comfort', ar: 'مريح', en: 'Comfort' },
    { id: 'standard', ar: 'اقتصادي', en: 'Standard' },
  ];

  const tierBreakdown: DashboardBreakdownItem[] = tierDefs.map((def) => {
    const items = allCompletedRidesForBreakdown.filter((r) => r.tier === def.id);
    const rev = items.reduce((s, r) => s + r.fareAmount, 0);
    return {
      id: def.id,
      label: isAr ? def.ar : def.en,
      count: items.length,
      revenue: rev,
      sharePercent: Math.round((items.length / totalBreakdownCount) * 100),
    };
  });

  const paymentDefs: Array<{ id: PaymentMethodId; ar: string; en: string }> = [
    { id: 'card', ar: 'بطاقة بنكية', en: 'Bank Card' },
    { id: 'wallet', ar: 'محفظة توصيلة', en: 'Tawseela Wallet' },
    { id: 'cash', ar: 'الدفع نقداً', en: 'Cash' },
  ];

  const paymentBreakdown: DashboardBreakdownItem[] = paymentDefs.map((def) => {
    const items = allCompletedRidesForBreakdown.filter(
      (r) => r.paymentMethod === def.id
    );
    const rev = items.reduce((s, r) => s + r.fareAmount, 0);
    return {
      id: def.id,
      label: isAr ? def.ar : def.en,
      count: items.length,
      revenue: rev,
      sharePercent: Math.round((items.length / totalBreakdownCount) * 100),
    };
  });

  const topCaptains = [...captains].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    if (b.completedTrips !== a.completedTrips) {
      return b.completedTrips - a.completedTrips;
    }
    return b.rating - a.rating;
  });

  return {
    totalRevenue,
    totalRides,
    completedRides,
    cancelledRides,
    activeRidesCount,
    completionRate,
    averageFare,
    totalDistanceKm,
    averageDistanceKm,
    activeCaptains,
    totalCaptains,
    averageCaptainRating,
    openTickets,
    resolvedTickets,
    series,
    tierBreakdown,
    paymentBreakdown,
    topCaptains,
  };
}

export function filterDashboardRides(
  history: RideHistoryItem[],
  query: string,
  statusFilter: 'all' | 'completed' | 'cancelled'
): RideHistoryItem[] {
  const q = query.trim().toLowerCase();
  return history.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!q) return true;
    return (
      item.pickup.toLowerCase().includes(q) ||
      item.destination.toLowerCase().includes(q) ||
      item.driverName.toLowerCase().includes(q) ||
      item.tier.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });
}

export function buildDashboardCsv(history: RideHistoryItem[]): string {
  const escapeCell = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };
  const header = [
    'ID',
    'Pickup',
    'Destination',
    'Driver',
    'Tier',
    'Payment',
    'DistanceKm',
    'FareAmount',
    'Currency',
    'Status',
    'Timestamp',
  ].join(',');
  const rows = history.map((item) =>
    [
      item.id,
      item.pickup,
      item.destination,
      item.driverName,
      item.tier,
      item.paymentMethod,
      item.distanceKm,
      item.fareAmount,
      item.currency,
      item.status,
      item.timestamp,
    ]
      .map(escapeCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export interface RideToastContext {
  driverName: string;
  vehicleModel: string;
  pickup: string;
  destination: string;
  estimate: Pick<RideEstimate, 'etaMinutes' | 'durationMinutes' | 'fareAmount' | 'currency'>;
}

export function buildRideStatusToast(
  event: RideStatusEvent,
  ride: RideToastContext,
  language: StudioLanguage,
  options?: { byAdmin?: boolean; rating?: number }
): Omit<ToastNotification, 'id' | 'timestamp'> {
  const isAr = language === 'ar';
  const currency = isAr ? 'ج.م' : 'EGP';

  switch (event) {
    case 'matching':
      return {
        variant: 'info',
        rideStage: 'matching',
        title: isAr ? 'جاري البحث عن أقرب كابتن' : 'Matching you with a captain',
        description: isAr
          ? `تم توجيه طلبك إلى ${ride.driverName} (${ride.vehicleModel}) — الوصول خلال ${ride.estimate.etaMinutes} دقائق.`
          : `Assigned to ${ride.driverName} (${ride.vehicleModel}) — arriving in ${ride.estimate.etaMinutes} min.`,
      };
    case 'arriving':
      return {
        variant: 'warning',
        rideStage: 'arriving',
        title: isAr ? 'الكابتن في طريقه إليك' : 'Captain is on the way',
        description: isAr
          ? `${ride.driverName} (${ride.vehicleModel}) يقترب من نقطة الانطلاق: ${ride.pickup}.`
          : `${ride.driverName} (${ride.vehicleModel}) is approaching ${ride.pickup}.`,
      };
    case 'arrived':
      return {
        variant: 'success',
        rideStage: 'arrived',
        title: isAr ? 'وصل السائق إلى نقطة الانطلاق' : 'Your captain has arrived',
        description: isAr
          ? `${ride.driverName} (${ride.vehicleModel}) ينتظرك الآن عند ${ride.pickup}.`
          : `${ride.driverName} (${ride.vehicleModel}) is waiting at ${ride.pickup}.`,
      };
    case 'in-progress':
      return {
        variant: 'info',
        rideStage: 'in-progress',
        title: isAr ? 'انطلقت الرحلة نحو وجهتك' : 'Trip is now in progress',
        description: isAr
          ? `في الطريق إلى ${ride.destination} — المدة المقدرة ${ride.estimate.durationMinutes} دقيقة.`
          : `Heading to ${ride.destination} — approx. ${ride.estimate.durationMinutes} min remaining.`,
      };
    case 'completed':
      if (options?.byAdmin) {
        return {
          variant: 'success',
          rideStage: 'completed',
          title: isAr ? 'تم إنهاء الرحلة إدارياً' : 'Ride completed by admin',
          description: isAr
            ? `تم اعتماد الرحلة إلى ${ride.destination} (${ride.estimate.fareAmount} ${currency}) وإضافتها للسجل.`
            : `Trip to ${ride.destination} (${ride.estimate.fareAmount} ${currency}) finalized and saved.`,
        };
      }
      if (typeof options?.rating === 'number') {
        return {
          variant: 'success',
          rideStage: 'completed',
          title: isAr ? 'تم إنهاء الرحلة وتقييم الكابتن' : 'Ride completed & rated',
          description: isAr
            ? `شكراً لتقييمك (${options.rating}/5) — تم حفظ الرحلة في سجل الرحلات.`
            : `Thanks for your ${options.rating}/5 rating — trip saved to ride history.`,
        };
      }
      return {
        variant: 'success',
        rideStage: 'completed',
        title: isAr ? 'وصلت إلى وجهتك بالسلامة' : 'You have arrived',
        description: isAr
          ? `اكتملت الرحلة إلى ${ride.destination} (${ride.estimate.fareAmount} ${currency}). يمكنك تقييم الكابتن الآن.`
          : `Trip to ${ride.destination} completed (${ride.estimate.fareAmount} ${currency}). Rate your captain now.`,
      };
    case 'cancelled':
      return {
        variant: 'error',
        rideStage: 'cancelled',
        title: isAr ? 'تم إلغاء الرحلة' : 'Ride cancelled',
        description: isAr
          ? `تم إلغاء الرحلة من ${ride.pickup} إلى ${ride.destination} وحفظها في السجل.`
          : `Trip from ${ride.pickup} to ${ride.destination} was cancelled and logged.`,
      };
    case 'discarded':
      return {
        variant: 'warning',
        rideStage: 'discarded',
        title: isAr ? 'تم حذف الرحلة النشطة' : 'Active ride removed',
        description: isAr
          ? 'تمت إزالة الرحلة الجارية من قائمة التشغيل النشط.'
          : 'The active trip was removed from live operations.',
      };
    case 'updated':
      return {
        variant: 'info',
        rideStage: 'updated',
        title: isAr ? 'تم تحديث تفاصيل الرحلة' : 'Active ride updated',
        description: isAr
          ? `المسار المحدّث: ${ride.pickup} ← ${ride.destination} (${ride.estimate.fareAmount} ${currency}).`
          : `Updated route: ${ride.pickup} → ${ride.destination} (${ride.estimate.fareAmount} ${currency}).`,
      };
    case 'audio-live':
      return {
        variant: 'info',
        rideStage: 'audio-live',
        title: isAr ? 'تم تفعيل البث الصوتي للأمان' : 'Safety audio stream active',
        description: isAr
          ? `قناة المتابعة الصوتية المباشرة متصلة بغرفة الإدارة طوال رحلتك مع ${ride.driverName}.`
          : `Live safety audio channel connected to Admin Operations for your trip with ${ride.driverName}.`,
      };
    case 'sos':
      return {
        variant: 'error',
        rideStage: 'sos',
        title: isAr ? 'تم إرسال بلاغ طوارئ SOS للإدارة' : 'Emergency SOS sent to Admin',
        description: isAr
          ? `تم تصعيد البث الصوتي المباشر وتنبيه فريق الأمان فوراً لرحلتك مع ${ride.driverName}.`
          : `Live audio stream escalated and safety team alerted immediately for trip with ${ride.driverName}.`,
      };
    case 'admin-checkin':
      return {
        variant: 'warning',
        rideStage: 'admin-checkin',
        title: isAr ? 'رسالة متابعة من إدارة الأمان' : 'Safety Operations Check-In',
        description: isAr
          ? `إدارة توصيلة تتابع البث الصوتي المباشر لرحلتك الآن (${ride.pickup} ← ${ride.destination}).`
          : `Tawseela safety team is actively monitoring your live trip (${ride.pickup} → ${ride.destination}).`,
      };
  }
}

export function enqueueToast(
  list: ToastNotification[],
  next: ToastNotification,
  maxVisible = 3
): ToastNotification[] {
  const safeMax = Math.max(1, maxVisible);
  return [next, ...list.filter((item) => item.id !== next.id)].slice(0, safeMax);
}

export function dismissToast(
  list: ToastNotification[],
  id: string
): ToastNotification[] {
  return list.filter((item) => item.id !== id);
}

export function formatAudioDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeNormalizedAudioLevel(samples: Float32Array | number[]): number {
  if (!samples || samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const v = samples[i];
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  // Amplify speech RMS cleanly into 0..100 scale
  return Math.max(0, Math.min(100, Math.round(rms * 280)));
}

export function buildWaveformBars(level: number, barCount = 12): number[] {
  const clamped = Math.max(0, Math.min(100, Math.round(level)));
  const count = Math.max(4, barCount);
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    if (clamped === 0) {
      bars.push(14);
      continue;
    }
    const centerDist = Math.abs(i - (count - 1) / 2) / ((count - 1) / 2);
    const envelope = 1 - centerDist * 0.55;
    const harmonic = 0.78 + 0.22 * Math.sin(i * 1.65 + clamped * 0.14);
    const h = Math.round(Math.max(16, Math.min(100, clamped * envelope * harmonic)));
    bars.push(h);
  }
  return bars;
}

export function upsertSafetySession(
  sessions: SafetyAudioSession[],
  incoming: SafetyAudioSession
): SafetyAudioSession[] {
  const exists = sessions.some((s) => s.rideId === incoming.rideId);
  if (!exists) return [incoming, ...sessions];
  return sessions.map((s) => (s.rideId === incoming.rideId ? incoming : s));
}

export function removeSafetySession(
  sessions: SafetyAudioSession[],
  rideId: string
): SafetyAudioSession[] {
  return sessions.filter((s) => s.rideId !== rideId);
}

// --- Google Maps Vehicle Marker Customization Helpers ---

export interface VehicleMarkerPresetMeta {
  id: VehicleMarkerIconId;
  recommendedCategory: VehicleRideCategory;
  labelAr: string;
  labelEn: string;
  subtitleAr: string;
  subtitleEn: string;
}

export const VEHICLE_MARKER_PRESETS: VehicleMarkerPresetMeta[] = [
  {
    id: 'tawseela-sedan',
    recommendedCategory: 'economy',
    labelAr: 'سيدان توصيلة',
    labelEn: 'Tawseela Sedan',
    subtitleAr: 'أيقونة توصيلة القياسية',
    subtitleEn: 'Signature Tawseela car',
  },
  {
    id: 'eco-compact',
    recommendedCategory: 'economy',
    labelAr: 'هاتشباك اقتصادية',
    labelEn: 'Eco Hatchback',
    subtitleAr: 'موفر للوقود داخل المدينة',
    subtitleEn: 'Compact urban city car',
  },
  {
    id: 'city-cab',
    recommendedCategory: 'economy',
    labelAr: 'تاكسي المدينة',
    labelEn: 'City Cab',
    subtitleAr: 'مركبة أجرة كلاسيكية',
    subtitleEn: 'Classic city taxi icon',
  },
  {
    id: 'luxury-sedan',
    recommendedCategory: 'luxury',
    labelAr: 'ليموزين فاخرة',
    labelEn: 'Luxury Limo',
    subtitleAr: 'سيدان تنفيذية فاخرة',
    subtitleEn: 'Executive premium sedan',
  },
  {
    id: 'executive-suv',
    recommendedCategory: 'luxury',
    labelAr: 'دفع رباعي VIP',
    labelEn: 'Executive SUV',
    subtitleAr: 'مساحة فاخرة وراحة فائقة',
    subtitleEn: 'Spacious luxury SUV',
  },
  {
    id: 'vip-coupe',
    recommendedCategory: 'luxury',
    labelAr: 'كوبيه فاخرة',
    labelEn: 'VIP Coupe',
    subtitleAr: 'تصميم رياضي فاخر',
    subtitleEn: 'Signature VIP grand tourer',
  },
];

export interface VehicleMarkerColorOption {
  hex: string;
  labelAr: string;
  labelEn: string;
}

export const VEHICLE_MARKER_COLORS: VehicleMarkerColorOption[] = [
  { hex: '#0E6B6D', labelAr: 'زمردي توصيلة', labelEn: 'Tawseela Teal' },
  { hex: '#072E33', labelAr: 'بترولي داكن', labelEn: 'Deep Petroleum' },
  { hex: '#B45309', labelAr: 'ذهبي ملكي', labelEn: 'Royal Gold' },
  { hex: '#1E293B', labelAr: 'أسود تنفيذي', labelEn: 'Executive Slate' },
  { hex: '#D97706', labelAr: 'كهرماني', labelEn: 'Tawseela Amber' },
];

export const DEFAULT_VEHICLE_MARKER_CONFIG: VehicleMarkerConfig = {
  economy: {
    iconId: 'tawseela-sedan',
    accentColor: '#0E6B6D',
  },
  luxury: {
    iconId: 'executive-suv',
    accentColor: '#B45309',
  },
};

const VALID_ICON_IDS = new Set<VehicleMarkerIconId>(
  VEHICLE_MARKER_PRESETS.map((p) => p.id)
);

export function getVehicleCategoryForTier(tier: RideTier): VehicleRideCategory {
  return tier === 'standard' ? 'economy' : 'luxury';
}

export function resolveVehicleMarkerStyle(
  tier: RideTier,
  config: VehicleMarkerConfig = DEFAULT_VEHICLE_MARKER_CONFIG
): VehicleMarkerStyle {
  const category = getVehicleCategoryForTier(tier);
  return config[category] ?? DEFAULT_VEHICLE_MARKER_CONFIG[category];
}

export function getCaptainVehicleCategory(
  captain: CaptainRecord,
  index = 0
): VehicleRideCategory {
  const vehicleDesc = `${captain.vehicleAr} ${captain.vehicleEn}`.toLowerCase();
  if (
    /mercedes|bmw|audi|lexus|suv|vip|luxury|فاخر|مرسيدس|بي ام|لكزس|دفع رباعي/.test(
      vehicleDesc
    )
  ) {
    return 'luxury';
  }
  return index % 2 === 1 ? 'luxury' : 'economy';
}

export function sanitizeVehicleMarkerConfig(raw: unknown): VehicleMarkerConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_VEHICLE_MARKER_CONFIG;
  }
  const obj = raw as Partial<Record<VehicleRideCategory, Partial<VehicleMarkerStyle>>>;
  const parseStyle = (
    candidate: Partial<VehicleMarkerStyle> | undefined,
    fallback: VehicleMarkerStyle
  ): VehicleMarkerStyle => {
    const iconId =
      candidate?.iconId && VALID_ICON_IDS.has(candidate.iconId)
        ? candidate.iconId
        : fallback.iconId;
    const accentColor =
      typeof candidate?.accentColor === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(candidate.accentColor.trim())
        ? candidate.accentColor.trim()
        : fallback.accentColor;
    return { iconId, accentColor };
  };

  return {
    economy: parseStyle(obj.economy, DEFAULT_VEHICLE_MARKER_CONFIG.economy),
    luxury: parseStyle(obj.luxury, DEFAULT_VEHICLE_MARKER_CONFIG.luxury),
  };
}

// --- Separate Admin System: Departments, Global Controls, Promos & Audit Log ---

export const ADMIN_MODULE_CATALOG: Array<{
  id: AdminPortalSectionId;
  labelAr: string;
  labelEn: string;
  group: 'fleet' | 'riders' | 'governance';
}> = [
  { id: 'captains', labelAr: 'الكباتن والأسطول', labelEn: 'Fleet & Captains', group: 'fleet' },
  { id: 'leaderboard', labelAr: 'لوحة شرف الكباتن', labelEn: 'Captain Leaderboard', group: 'fleet' },
  { id: 'operations', labelAr: 'عمليات الرحلات', labelEn: 'Ride Operations', group: 'fleet' },
  { id: 'map-markers', labelAr: 'أيقونات الخريطة', labelEn: 'Map Markers', group: 'fleet' },
  { id: 'safety-audio', labelAr: 'البث الصوتي والأمان', labelEn: 'Safety Audio', group: 'fleet' },
  { id: 'rider', labelAr: 'الركاب والتقييمات والمحفظة', labelEn: 'Riders, Ratings & Wallet', group: 'riders' },
  { id: 'pricing', labelAr: 'التسعير والتعريفة', labelEn: 'Pricing Rules', group: 'riders' },
  { id: 'live-chat', labelAr: 'الشات المباشر مع العملاء', labelEn: 'Live Support Chat', group: 'riders' },
  { id: 'tickets', labelAr: 'تذاكر الدعم', labelEn: 'Support Desk', group: 'riders' },
  { id: 'overview', labelAr: 'نظرة عامة تنفيذية', labelEn: 'Executive Overview', group: 'governance' },
  { id: 'global-control', labelAr: 'التحكم الشامل والإعدادات', labelEn: 'Master App Control', group: 'governance' },
  { id: 'departments', labelAr: 'الأقسام والصلاحيات', labelEn: 'Departments & RBAC', group: 'governance' },
  { id: 'audit-log', labelAr: 'سجل التغييرات والرقابة', labelEn: 'Audit & Compliance Log', group: 'governance' },
];

export const ADMIN_PERMISSION_CATALOG: ReadonlyArray<{
  id: AdminPermissionId;
  group: 'fleet' | 'riders' | 'governance';
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'manage_captains',
    group: 'fleet',
    labelAr: 'إدارة الكباتن والأسطول',
    labelEn: 'Manage Captains & Fleet',
    descAr: 'إضافة وتعديل وإيقاف حسابات الكباتن والمركبات',
    descEn: 'Add, edit, suspend, and verify captain accounts',
  },
  {
    id: 'manage_rides',
    group: 'fleet',
    labelAr: 'التحكم في الرحلات الحية',
    labelEn: 'Control Live & Past Rides',
    descAr: 'إنهاء أو إلغاء أو تعديل الرحلات النشطة وسجل الرحلات',
    descEn: 'Complete, cancel, or adjust active rides and history',
  },
  {
    id: 'manage_map_icons',
    group: 'fleet',
    labelAr: 'تخصيص أيقونات الخريطة',
    labelEn: 'Customize Map Icons',
    descAr: 'تغيير أيقونات الفئة الاقتصادية والفاخرة على Google Maps',
    descEn: 'Configure economy and luxury Google Maps markers',
  },
  {
    id: 'monitor_safety_audio',
    group: 'fleet',
    labelAr: 'مراقبة البث الصوتي والطوارئ',
    labelEn: 'Monitor Live Safety Audio & SOS',
    descAr: 'الاستماع المباشر للرحلات وإرسال تنبيهات الأمان ومعالجة SOS',
    descEn: 'Listen to live ride audio feeds and resolve SOS alerts',
  },
  {
    id: 'manage_riders_ratings',
    group: 'riders',
    labelAr: 'إدارة الركاب والتقييمات والمحفظة',
    labelEn: 'Manage Riders, Ratings & Wallets',
    descAr: 'تعديل حسابات الركاب، الأرصدة، وتحديث تقييمات الركاب',
    descEn: 'Edit rider accounts, wallet balances, and trip ratings',
  },
  {
    id: 'manage_pricing',
    group: 'riders',
    labelAr: 'تعديل التسعير وأكواد الخصم',
    labelEn: 'Configure Pricing & Promos',
    descAr: 'تحديث تعريفة الكيلومتر، معامل الذروة، والعروض الترويجية',
    descEn: 'Adjust base fares, surge multipliers, and promo codes',
  },
  {
    id: 'manage_tickets',
    group: 'riders',
    labelAr: 'معالجة تذاكر الدعم الفني',
    labelEn: 'Resolve Support Tickets',
    descAr: 'تعديل وإغلاق وحذف بلاغات الركاب والمفقودات',
    descEn: 'Update, resolve, reopen, and close support cases',
  },
  {
    id: 'export_reports',
    group: 'riders',
    labelAr: 'تصدير التقارير والبيانات',
    labelEn: 'Export Analytics & CSV Reports',
    descAr: 'تنزيل تقارير الرحلات ولوحة شرف الكباتن بصيغة CSV',
    descEn: 'Download operational ride and leaderboard CSV exports',
  },
  {
    id: 'view_analytics',
    group: 'governance',
    labelAr: 'عرض المؤشرات التنفيذية',
    labelEn: 'View Executive Analytics',
    descAr: 'الوصول إلى لوحة المؤشرات المالية والتشغيلية الشاملة',
    descEn: 'Access executive KPIs, revenue, and operational metrics',
  },
  {
    id: 'manage_departments',
    group: 'governance',
    labelAr: 'إدارة الأقسام والصلاحيات',
    labelEn: 'Manage Departments & RBAC',
    descAr: 'إنشاء وتعديل الأقسام الإدارية وتفويض صلاحيات الوحدات',
    descEn: 'Create departments and delegate module permissions',
  },
  {
    id: 'manage_department_staff',
    group: 'governance',
    labelAr: 'إدارة وإضافة موظفي الأقسام',
    labelEn: 'Manage Department Employees',
    descAr: 'صلاحية مسئول النظام الكاملة لإضافة وتعديل ونقل وإيقاف موظفي أي قسم',
    descEn: 'Full System Admin authority to add, edit, transfer, and suspend staff in any department',
  },
  {
    id: 'global_system_control',
    group: 'governance',
    labelAr: 'التحكم الشامل في التطبيق',
    labelEn: 'Global App Control Switches',
    descAr: 'تفعيل وضع الصيانة، الإعلانات العامة، وتعطيل الفئات والدفع',
    descEn: 'Toggle maintenance mode, announcements, tiers, and payments',
  },
  {
    id: 'view_audit_logs',
    group: 'governance',
    labelAr: 'الاطلاع على سجل الرقابة',
    labelEn: 'Inspect System Audit Logs',
    descAr: 'مراجعة سجل التعديلات الإدارية وحركات الصلاحيات',
    descEn: 'Inspect immutable admin action and governance logs',
  },
];

export const ALL_ADMIN_PERMISSIONS: AdminPermissionId[] = ADMIN_PERMISSION_CATALOG.map(
  (p) => p.id
);

export function deriveDefaultDepartmentPermissions(
  modules: AdminPortalSectionId[]
): AdminPermissionId[] {
  const set = new Set<AdminPermissionId>(['view_analytics']);
  for (const mod of modules) {
    if (mod === 'captains' || mod === 'leaderboard') {
      set.add('manage_captains');
      set.add('export_reports');
    } else if (mod === 'operations') {
      set.add('manage_rides');
    } else if (mod === 'map-markers') {
      set.add('manage_map_icons');
    } else if (mod === 'safety-audio') {
      set.add('monitor_safety_audio');
    } else if (mod === 'pricing') {
      set.add('manage_pricing');
      set.add('export_reports');
    } else if (mod === 'rider') {
      set.add('manage_riders_ratings');
    } else if (mod === 'tickets') {
      set.add('manage_tickets');
    } else if (mod === 'global-control') {
      set.add('global_system_control');
    } else if (mod === 'departments') {
      set.add('manage_departments');
      set.add('manage_department_staff');
    } else if (mod === 'audit-log') {
      set.add('view_audit_logs');
    }
  }
  return Array.from(set);
}

export function getDepartmentPermissions(dept: AdminDepartment): AdminPermissionId[] {
  if (Array.isArray(dept.permissions) && dept.permissions.length > 0) {
    return dept.permissions;
  }
  return deriveDefaultDepartmentPermissions(dept.modules);
}

export const DEPARTMENT_ACCENT_COLORS = [
  '#0E6B6D',
  '#1D4ED8',
  '#B45309',
  '#7C3AED',
  '#0F766E',
  '#BE123C',
] as const;

export const INITIAL_ADMIN_DEPARTMENTS: AdminDepartment[] = [
  {
    id: 'dept-fleet',
    code: 'OPS-FLT',
    nameAr: 'إدارة الأسطول والكباتن',
    nameEn: 'Fleet & Captains Management',
    managerName: 'م. طارق المنياوي',
    descriptionAr:
      'الإشراف على تسجيل الكباتن، اعتماد المركبات، لوحة الشرف، وتخصيص أيقونات السيارات على خريطة Google Maps.',
    descriptionEn:
      'Oversees captain onboarding, leaderboard tracking, vehicle verification, and Google Maps fleet marker styling.',
    staffCount: 14,
    monthlyBudgetEgp: 95000,
    status: 'active',
    accentColor: '#0E6B6D',
    accessLevel: 'operational',
    modules: ['captains', 'leaderboard', 'map-markers'],
    permissions: ['view_analytics', 'manage_captains', 'manage_map_icons', 'export_reports'],
    tasks: [
      {
        id: 'task-flt-1',
        title: 'مراجعة رخص كباتن الفئة الفاخرة الجدد',
        assignee: 'نورهان عادل',
        priority: 'high',
        status: 'open',
        createdAt: 'اليوم · 10:15 ص',
      },
      {
        id: 'task-flt-2',
        title: 'تحديث صور مركبات فلاش على الخريطة',
        assignee: 'كريم شوقي',
        priority: 'normal',
        status: 'done',
        createdAt: 'أمس · 04:30 م',
      },
    ],
    createdAt: '2026-01-15',
  },
  {
    id: 'dept-operations',
    code: 'OPS-DSP',
    nameAr: 'إدارة العمليات والأمان المباشر',
    nameEn: 'Live Operations & Safety',
    managerName: 'أ. شريف الوكيل',
    descriptionAr:
      'متابعة الرحلات الجارية لحظياً، إدارة غرفة البث الصوتي للأمان، والاستجابة الفورية لبلاغات الطوارئ SOS.',
    descriptionEn:
      'Monitors live trips, operates the live safety audio desk, and handles SOS escalations.',
    staffCount: 18,
    monthlyBudgetEgp: 120000,
    status: 'active',
    accentColor: '#1D4ED8',
    accessLevel: 'operational',
    modules: ['operations', 'safety-audio', 'overview'],
    permissions: ['view_analytics', 'manage_rides', 'monitor_safety_audio', 'view_audit_logs'],
    tasks: [
      {
        id: 'task-ops-1',
        title: 'اختبار زمن استجابة غرفة البث الصوتي للطوارئ',
        assignee: 'سلمى حسام',
        priority: 'high',
        status: 'open',
        createdAt: 'اليوم · 09:00 ص',
      },
    ],
    createdAt: '2026-01-15',
  },
  {
    id: 'dept-finance',
    code: 'FIN-PRC',
    nameAr: 'الإدارة المالية والتسعير',
    nameEn: 'Finance & Dynamic Pricing',
    managerName: 'د. هالة القاضي',
    descriptionAr:
      'إدارة تعريفة الكيلومتر، معاملات الذروة، المحافظ الإلكترونية، وأكواد الخصم الترويجية.',
    descriptionEn:
      'Controls fare rules, surge pricing multipliers, rider wallets, and promotional codes.',
    staffCount: 9,
    monthlyBudgetEgp: 78000,
    status: 'active',
    accentColor: '#B45309',
    accessLevel: 'full',
    modules: ['pricing', 'rider', 'global-control', 'overview'],
    permissions: [
      'view_analytics',
      'manage_pricing',
      'manage_riders_ratings',
      'global_system_control',
      'export_reports',
    ],
    tasks: [
      {
        id: 'task-fin-1',
        title: 'مراجعة معامل الذروة لمسارات مطار القاهرة',
        assignee: 'أحمد فوزي',
        priority: 'normal',
        status: 'open',
        createdAt: 'اليوم · 11:40 ص',
      },
    ],
    createdAt: '2026-02-01',
  },
  {
    id: 'dept-support',
    code: 'CX-SUP',
    nameAr: 'خدمة العملاء والجودة',
    nameEn: 'Customer Experience & Quality',
    managerName: 'أ. دينا سالم',
    descriptionAr:
      'معالجة تذاكر الدعم الفني، المفقودات، وتقييمات الركاب لضمان أعلى معايير الجودة.',
    descriptionEn:
      'Resolves rider tickets, lost-and-found cases, and rider quality ratings.',
    staffCount: 12,
    monthlyBudgetEgp: 64000,
    status: 'active',
    accentColor: '#7C3AED',
    accessLevel: 'operational',
    modules: ['tickets', 'rider', 'operations'],
    permissions: ['view_analytics', 'manage_tickets', 'manage_riders_ratings', 'manage_rides'],
    tasks: [],
    createdAt: '2026-02-10',
  },
  {
    id: 'dept-governance',
    code: 'GOV-SEC',
    nameAr: 'الحوكمة والأمن الإداري',
    nameEn: 'Governance, Risk & Compliance',
    managerName: 'م. عمر عبد العزيز',
    descriptionAr:
      'إدارة الهيكل التنظيمي، تفويض الصلاحيات بين الأقسام، مراجعة سجل التغييرات، والتحكم في حالات الطوارئ والصيانة.',
    descriptionEn:
      'Manages organizational RBAC, department delegation, audit logs, and master system switches.',
    staffCount: 6,
    monthlyBudgetEgp: 85000,
    status: 'active',
    accentColor: '#0F766E',
    accessLevel: 'full',
    modules: ['overview', 'departments', 'global-control', 'audit-log', 'safety-audio'],
    permissions: ALL_ADMIN_PERMISSIONS,
    tasks: [
      {
        id: 'task-gov-1',
        title: 'مراجعة صلاحيات الوصول الفصلية لجميع الأقسام',
        assignee: 'م. عمر عبد العزيز',
        priority: 'high',
        status: 'open',
        createdAt: 'اليوم · 08:30 ص',
      },
    ],
    createdAt: '2026-02-18',
  },
  {
    id: 'dept-growth',
    code: 'MKT-GRW',
    nameAr: 'التسويق والنمو وتجربة الركاب',
    nameEn: 'Marketing, Growth & Retention',
    managerName: 'أ. ياسمين فريد',
    descriptionAr:
      'إطلاق الإعلانات الترويجية، متابعة أكواد الخصم، وتحليل تقييمات الركاب وولاء العملاء.',
    descriptionEn:
      'Runs promotional campaigns, manages global announcements, and tracks rider satisfaction.',
    staffCount: 8,
    monthlyBudgetEgp: 72000,
    status: 'active',
    accentColor: '#BE123C',
    accessLevel: 'operational',
    modules: ['overview', 'pricing', 'rider', 'leaderboard'],
    permissions: ['view_analytics', 'manage_pricing', 'manage_riders_ratings', 'export_reports'],
    tasks: [],
    createdAt: '2026-02-22',
  },
];

export const DEFAULT_GLOBAL_APP_CONTROL: GlobalAppControlConfig = {
  appNameAr: 'توصيلة',
  appNameEn: 'Tawseela',
  supportPhone: '+20 19842',
  maintenanceMode: false,
  maintenanceMessageAr:
    'يجري حالياً تحديث أنظمة توصيلة لتحسين جودة الخدمة. نعود خلال دقائق قليلة.',
  maintenanceMessageEn:
    'Tawseela systems are undergoing scheduled maintenance. Service will resume shortly.',
  announcementEnabled: false,
  announcementAr: 'خصم 20% على رحلات المطار باستخدام كود TAWSEELA20',
  announcementEn: '20% off airport trips with promo code TAWSEELA20',
  allowNewRegistrations: true,
  safetyAudioRequired: true,
  surgeMultiplier: 1.0,
  enabledTiers: {
    standard: true,
    comfort: true,
    flash: true,
  },
  enabledPayments: {
    card: true,
    wallet: true,
    cash: true,
  },
};

export const INITIAL_PROMO_CODES: PromoCodeRecord[] = [
  {
    id: 'promo-1',
    code: 'TAWSEELA20',
    discountPercent: 20,
    maxDiscountEgp: 45,
    active: true,
    usageCount: 128,
  },
  {
    id: 'promo-2',
    code: 'VIP15',
    discountPercent: 15,
    maxDiscountEgp: 60,
    active: true,
    usageCount: 54,
  },
];

export const INITIAL_ADMIN_AUDIT_LOGS: AdminAuditEntry[] = [
  {
    id: 'aud-1',
    timestamp: '09:00',
    actor: 'مدير النظام الرئيسي',
    departmentLabel: 'إدارة الأسطول والكباتن',
    actionAr: 'تهيئة نظام الإدارة المستقل وربط جميع وحدات التحكم',
    actionEn: 'Initialized standalone Admin Portal and connected all control modules',
    severity: 'success',
  },
  {
    id: 'aud-2',
    timestamp: '09:15',
    actor: 'م. طارق المنياوي',
    departmentLabel: 'إدارة الأسطول والكباتن',
    actionAr: 'تفعيل الصور الواقعية لأيقونات المركبات على خريطة Google Maps',
    actionEn: 'Enabled photorealistic vehicle icons on Google Maps Markers',
    severity: 'info',
  },
];

export interface DepartmentFormInput {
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
}

export function validateDepartmentInput(
  input: Pick<DepartmentFormInput, 'nameAr' | 'managerName' | 'code'>,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = language === 'ar';
  if (input.nameAr.trim().length < 2) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال اسم القسم الإداري (حرفين على الأقل)'
        : 'Please enter a department name (at least 2 characters)',
    };
  }
  if (input.managerName.trim().length < 2) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال اسم مدير القسم'
        : 'Please enter the department manager name',
    };
  }
  if (input.code.trim().length < 2) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال كود تعريفي للقسم (مثال: MKT-01)'
        : 'Please enter a department code (e.g. MKT-01)',
    };
  }
  return { valid: true };
}

export function createAdminDepartment(
  departments: AdminDepartment[],
  input: DepartmentFormInput
): { departments: AdminDepartment[]; created: AdminDepartment } {
  const cleanAr = input.nameAr.trim();
  const cleanEn = input.nameEn.trim() || cleanAr;
  const safeModules: AdminPortalSectionId[] =
    input.modules.length > 0 ? Array.from(new Set(input.modules)) : ['operations'];
  const safePermissions: AdminPermissionId[] =
    input.permissions && input.permissions.length > 0
      ? Array.from(new Set(input.permissions))
      : deriveDefaultDepartmentPermissions(safeModules);

  const created: AdminDepartment = {
    id: `dept-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    code: input.code.trim().toUpperCase().slice(0, 14),
    nameAr: cleanAr,
    nameEn: cleanEn,
    managerName: input.managerName.trim(),
    descriptionAr:
      input.descriptionAr.trim() ||
      `قسم إداري مخصص لمتابعة وتشغيل ${cleanAr}.`,
    descriptionEn:
      input.descriptionEn.trim() ||
      `Administrative department overseeing ${cleanEn}.`,
    staffCount: Math.max(1, Math.round(Number(input.staffCount) || 1)),
    monthlyBudgetEgp: Math.max(0, Math.round(Number(input.monthlyBudgetEgp) || 0)),
    status: input.status,
    accentColor: /^#[0-9a-fA-F]{6}$/.test(input.accentColor)
      ? input.accentColor
      : DEPARTMENT_ACCENT_COLORS[0],
    modules: safeModules,
    permissions: safePermissions,
    accessLevel: input.accessLevel ?? 'operational',
    employees: [],
    tasks: [],
    createdAt: new Date().toISOString().slice(0, 10),
  };
  return {
    departments: [created, ...departments],
    created,
  };
}

export function updateAdminDepartment(
  departments: AdminDepartment[],
  id: string,
  input: DepartmentFormInput
): AdminDepartment[] {
  const cleanAr = input.nameAr.trim();
  const cleanEn = input.nameEn.trim() || cleanAr;
  return departments.map((dept) => {
    if (dept.id !== id) return dept;
    const nextModules =
      input.modules.length > 0 ? Array.from(new Set(input.modules)) : dept.modules;
    const nextPermissions =
      input.permissions && input.permissions.length > 0
        ? Array.from(new Set(input.permissions))
        : getDepartmentPermissions({ ...dept, modules: nextModules });

    return {
      ...dept,
      code: input.code.trim().toUpperCase().slice(0, 14),
      nameAr: cleanAr,
      nameEn: cleanEn,
      managerName: input.managerName.trim(),
      descriptionAr: input.descriptionAr.trim() || dept.descriptionAr,
      descriptionEn: input.descriptionEn.trim() || dept.descriptionEn,
      staffCount: Math.max(1, Math.round(Number(input.staffCount) || 1)),
      monthlyBudgetEgp: Math.max(0, Math.round(Number(input.monthlyBudgetEgp) || 0)),
      status: input.status,
      accentColor: /^#[0-9a-fA-F]{6}$/.test(input.accentColor)
        ? input.accentColor
        : dept.accentColor,
      modules: nextModules,
      permissions: nextPermissions,
      accessLevel: input.accessLevel ?? dept.accessLevel ?? 'operational',
    };
  });
}

export function toggleDepartmentPermission(
  departments: AdminDepartment[],
  deptId: string,
  permissionId: AdminPermissionId
): AdminDepartment[] {
  return departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const current = getDepartmentPermissions(dept);
    const exists = current.includes(permissionId);
    const next = exists
      ? current.filter((p) => p !== permissionId)
      : [...current, permissionId];
    return {
      ...dept,
      permissions: next.length > 0 ? next : [permissionId],
    };
  });
}

export function toggleDepartmentModule(
  departments: AdminDepartment[],
  deptId: string,
  moduleId: AdminPortalSectionId
): AdminDepartment[] {
  return departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const exists = dept.modules.includes(moduleId);
    const next = exists
      ? dept.modules.filter((m) => m !== moduleId)
      : [...dept.modules, moduleId];
    return {
      ...dept,
      modules: next.length > 0 ? next : [moduleId],
    };
  });
}

export function applyDepartmentAccessPreset(
  departments: AdminDepartment[],
  deptId: string,
  accessLevel: DepartmentAccessLevel
): AdminDepartment[] {
  return departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    if (accessLevel === 'full') {
      return {
        ...dept,
        accessLevel: 'full',
        modules: ADMIN_MODULE_CATALOG.map((m) => m.id),
        permissions: [...ALL_ADMIN_PERMISSIONS],
      };
    }
    if (accessLevel === 'readonly') {
      return {
        ...dept,
        accessLevel: 'readonly',
        permissions: ['view_analytics', 'view_audit_logs', 'export_reports'],
      };
    }
    return {
      ...dept,
      accessLevel: 'operational',
      permissions: deriveDefaultDepartmentPermissions(dept.modules),
    };
  });
}

export function deleteAdminDepartment(
  departments: AdminDepartment[],
  id: string
): AdminDepartment[] {
  return departments.filter((dept) => dept.id !== id);
}

export function toggleAdminDepartmentStatus(
  departments: AdminDepartment[],
  id: string
): AdminDepartment[] {
  return departments.map((dept) =>
    dept.id === id
      ? { ...dept, status: dept.status === 'active' ? 'paused' : 'active' }
      : dept
  );
}

export function addTaskToDepartment(
  departments: AdminDepartment[],
  deptId: string,
  title: string,
  assignee: string,
  priority: 'normal' | 'high',
  language: StudioLanguage
): AdminDepartment[] {
  const cleanTitle = title.trim();
  if (cleanTitle.length < 2) return departments;
  const newTask: AdminDepartmentTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    assignee:
      assignee.trim() || (language === 'ar' ? 'فريق القسم' : 'Department Team'),
    priority,
    status: 'open',
    createdAt: language === 'ar' ? 'الآن' : 'Just now',
  };
  return departments.map((dept) =>
    dept.id === deptId ? { ...dept, tasks: [newTask, ...dept.tasks] } : dept
  );
}

export function toggleDepartmentTask(
  departments: AdminDepartment[],
  deptId: string,
  taskId: string
): AdminDepartment[] {
  return departments.map((dept) =>
    dept.id === deptId
      ? {
          ...dept,
          tasks: dept.tasks.map((task) =>
            task.id === taskId
              ? { ...task, status: task.status === 'open' ? 'done' : 'open' }
              : task
          ),
        }
      : dept
  );
}

export function deleteDepartmentTask(
  departments: AdminDepartment[],
  deptId: string,
  taskId: string
): AdminDepartment[] {
  return departments.map((dept) =>
    dept.id === deptId
      ? { ...dept, tasks: dept.tasks.filter((task) => task.id !== taskId) }
      : dept
  );
}

export function sanitizeGlobalAppControl(raw: unknown): GlobalAppControlConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_GLOBAL_APP_CONTROL;
  }
  const obj = raw as Partial<GlobalAppControlConfig>;
  const rawTiers = obj.enabledTiers ?? DEFAULT_GLOBAL_APP_CONTROL.enabledTiers;
  const enabledTiers: Record<RideTier, boolean> = {
    standard: rawTiers.standard !== false,
    comfort: rawTiers.comfort !== false,
    flash: rawTiers.flash !== false,
  };
  if (!enabledTiers.standard && !enabledTiers.comfort && !enabledTiers.flash) {
    enabledTiers.standard = true;
  }

  const rawPayments =
    obj.enabledPayments ?? DEFAULT_GLOBAL_APP_CONTROL.enabledPayments;
  const enabledPayments: Record<PaymentMethodId, boolean> = {
    card: rawPayments.card !== false,
    wallet: rawPayments.wallet !== false,
    cash: rawPayments.cash !== false,
  };
  if (!enabledPayments.card && !enabledPayments.wallet && !enabledPayments.cash) {
    enabledPayments.cash = true;
  }

  const surgeNum = Number(obj.surgeMultiplier);
  const safeSurge =
    Number.isFinite(surgeNum) && surgeNum >= 1 && surgeNum <= 3
      ? Number(surgeNum.toFixed(2))
      : DEFAULT_GLOBAL_APP_CONTROL.surgeMultiplier;

  return {
    appNameAr:
      typeof obj.appNameAr === 'string' && obj.appNameAr.trim().length > 0
        ? obj.appNameAr.trim().slice(0, 40)
        : DEFAULT_GLOBAL_APP_CONTROL.appNameAr,
    appNameEn:
      typeof obj.appNameEn === 'string' && obj.appNameEn.trim().length > 0
        ? obj.appNameEn.trim().slice(0, 40)
        : DEFAULT_GLOBAL_APP_CONTROL.appNameEn,
    supportPhone:
      typeof obj.supportPhone === 'string' && obj.supportPhone.trim().length > 0
        ? obj.supportPhone.trim().slice(0, 32)
        : DEFAULT_GLOBAL_APP_CONTROL.supportPhone,
    maintenanceMode: Boolean(obj.maintenanceMode),
    maintenanceMessageAr:
      typeof obj.maintenanceMessageAr === 'string' &&
      obj.maintenanceMessageAr.trim().length > 0
        ? obj.maintenanceMessageAr.trim().slice(0, 240)
        : DEFAULT_GLOBAL_APP_CONTROL.maintenanceMessageAr,
    maintenanceMessageEn:
      typeof obj.maintenanceMessageEn === 'string' &&
      obj.maintenanceMessageEn.trim().length > 0
        ? obj.maintenanceMessageEn.trim().slice(0, 240)
        : DEFAULT_GLOBAL_APP_CONTROL.maintenanceMessageEn,
    announcementEnabled: Boolean(obj.announcementEnabled),
    announcementAr:
      typeof obj.announcementAr === 'string'
        ? obj.announcementAr.trim().slice(0, 200)
        : DEFAULT_GLOBAL_APP_CONTROL.announcementAr,
    announcementEn:
      typeof obj.announcementEn === 'string'
        ? obj.announcementEn.trim().slice(0, 200)
        : DEFAULT_GLOBAL_APP_CONTROL.announcementEn,
    allowNewRegistrations: obj.allowNewRegistrations !== false,
    safetyAudioRequired: obj.safetyAudioRequired !== false,
    surgeMultiplier: safeSurge,
    enabledTiers,
    enabledPayments,
  };
}

export function applyPromoDiscount(
  fareAmount: number,
  rawCode: string,
  promos: PromoCodeRecord[]
): {
  valid: boolean;
  finalFare: number;
  discountAmount: number;
  matchedPromo?: PromoCodeRecord;
} {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, finalFare: fareAmount, discountAmount: 0 };
  }
  const matched = promos.find(
    (p) => p.active && p.code.trim().toUpperCase() === normalized
  );
  if (!matched) {
    return { valid: false, finalFare: fareAmount, discountAmount: 0 };
  }
  const rawDiscount = Math.round((fareAmount * matched.discountPercent) / 100);
  const discountAmount = Math.min(matched.maxDiscountEgp, rawDiscount);
  const finalFare = Math.max(10, fareAmount - discountAmount);
  return {
    valid: true,
    finalFare,
    discountAmount,
    matchedPromo: matched,
  };
}

export function applySurgeToEstimate(
  estimate: RideEstimate,
  surgeMultiplier: number
): RideEstimate {
  const safeSurge =
    Number.isFinite(surgeMultiplier) && surgeMultiplier >= 1
      ? surgeMultiplier
      : 1;
  if (safeSurge === 1) return estimate;
  return {
    ...estimate,
    fareAmount: Math.max(10, Math.round(estimate.fareAmount * safeSurge)),
  };
}

export function appendAdminAuditEntry(
  logs: AdminAuditEntry[],
  entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>,
  maxEntries = 60
): AdminAuditEntry[] {
  const now = new Date();
  const timestamp = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const created: AdminAuditEntry = {
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp,
  };
  return [created, ...logs].slice(0, Math.max(5, maxEntries));
}

export function buildCaptainLeaderboard(
  captains: CaptainRecord[],
  history: RideHistoryItem[],
  options: {
    lang: StudioLanguage;
    sortBy?: CaptainLeaderboardSortKey;
    statusFilter?: 'all' | 'active' | 'suspended';
    searchQuery?: string;
  }
): {
  entries: CaptainLeaderboardEntry[];
  summary: CaptainLeaderboardSummary;
} {
  const {
    lang,
    sortBy = 'composite',
    statusFilter = 'all',
    searchQuery = '',
  } = options;
  const isAr = lang === 'ar';

  if (captains.length === 0) {
    return {
      entries: [],
      summary: {
        totalCaptains: 0,
        activeCount: 0,
        suspendedCount: 0,
        fleetAvgRating: 0,
        totalCompletedTrips: 0,
        maxTrips: 0,
        topPerformer: null,
      },
    };
  }

  // Count completed trips & revenue from ride history per captain name
  const liveStatsByKey = new Map<string, { trips: number; revenue: number }>();
  for (const ride of history) {
    if (ride.status !== 'completed') continue;
    const key = ride.driverName.trim().toLowerCase();
    const prev = liveStatsByKey.get(key) ?? { trips: 0, revenue: 0 };
    liveStatsByKey.set(key, {
      trips: prev.trips + 1,
      revenue: prev.revenue + ride.fareAmount,
    });
  }

  const enriched = captains.map((captain) => {
    const arMatch = liveStatsByKey.get(captain.nameAr.trim().toLowerCase());
    const enMatch = liveStatsByKey.get(captain.nameEn.trim().toLowerCase());
    const liveCompletedTrips =
      (arMatch?.trips ?? 0) +
      (captain.nameEn.trim().toLowerCase() !== captain.nameAr.trim().toLowerCase()
        ? enMatch?.trips ?? 0
        : 0);
    const liveRevenueEgp =
      (arMatch?.revenue ?? 0) +
      (captain.nameEn.trim().toLowerCase() !== captain.nameAr.trim().toLowerCase()
        ? enMatch?.revenue ?? 0
        : 0);
    const totalTrips = Math.max(0, captain.completedTrips) + liveCompletedTrips;
    return {
      captain,
      displayName: isAr ? captain.nameAr : captain.nameEn,
      vehicleLabel: isAr ? captain.vehicleAr : captain.vehicleEn,
      totalTrips,
      liveCompletedTrips,
      liveRevenueEgp,
    };
  });

  const activeCount = captains.filter((c) => c.status === 'active').length;
  const suspendedCount = captains.length - activeCount;
  const fleetAvgRating = Number(
    (
      captains.reduce((sum, c) => sum + c.rating, 0) / captains.length
    ).toFixed(2)
  );
  const totalCompletedTrips = enriched.reduce((sum, item) => sum + item.totalTrips, 0);
  const maxTrips = Math.max(1, ...enriched.map((item) => item.totalTrips));

  const scored = enriched.map((item) => {
    const ratingNormalized = Math.min(1, Math.max(0, item.captain.rating / 5));
    const volumeNormalized = Math.min(1, item.totalTrips / maxTrips);
    // Transparent weighted performance index: 60% rating + 40% relative completed trips
    const performanceScore = Number(
      ((ratingNormalized * 0.6 + volumeNormalized * 0.4) * 100).toFixed(1)
    );
    const tripSharePercent =
      totalCompletedTrips > 0
        ? Number(((item.totalTrips / totalCompletedTrips) * 100).toFixed(1))
        : 0;
    const ratingDeltaVsFleet = Number(
      (item.captain.rating - fleetAvgRating).toFixed(2)
    );

    return {
      ...item,
      performanceScore,
      tripSharePercent,
      ratingDeltaVsFleet,
    };
  });

  const comparator = (
    a: (typeof scored)[number],
    b: (typeof scored)[number]
  ): number => {
    if (sortBy === 'rating') {
      if (b.captain.rating !== a.captain.rating) {
        return b.captain.rating - a.captain.rating;
      }
      if (b.totalTrips !== a.totalTrips) return b.totalTrips - a.totalTrips;
      return a.displayName.localeCompare(b.displayName);
    }
    if (sortBy === 'trips') {
      if (b.totalTrips !== a.totalTrips) return b.totalTrips - a.totalTrips;
      if (b.captain.rating !== a.captain.rating) {
        return b.captain.rating - a.captain.rating;
      }
      return a.displayName.localeCompare(b.displayName);
    }
    // Composite performance ranking (default)
    if (b.performanceScore !== a.performanceScore) {
      return b.performanceScore - a.performanceScore;
    }
    if (b.captain.rating !== a.captain.rating) {
      return b.captain.rating - a.captain.rating;
    }
    return b.totalTrips - a.totalTrips;
  };

  // Global sorted list determines true top performer across full fleet
  const globallySorted: CaptainLeaderboardEntry[] = [...scored]
    .sort(comparator)
    .map((item, idx) => ({
      rank: idx + 1,
      ...item,
    }));

  const q = searchQuery.trim().toLowerCase();
  const filtered = globallySorted
    .filter((entry) => {
      if (statusFilter !== 'all' && entry.captain.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.captain.nameAr.toLowerCase().includes(q) ||
        entry.captain.nameEn.toLowerCase().includes(q) ||
        entry.captain.vehicleAr.toLowerCase().includes(q) ||
        entry.captain.vehicleEn.toLowerCase().includes(q) ||
        entry.captain.plate.toLowerCase().includes(q)
      );
    })
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));

  return {
    entries: filtered,
    summary: {
      totalCaptains: captains.length,
      activeCount,
      suspendedCount,
      fleetAvgRating,
      totalCompletedTrips,
      maxTrips: Math.max(...enriched.map((item) => item.totalTrips), 0),
      topPerformer: globallySorted[0] ?? null,
    },
  };
}

export function buildLeaderboardCsv(
  entries: CaptainLeaderboardEntry[],
  lang: StudioLanguage
): string {
  const isAr = lang === 'ar';
  const headers = isAr
    ? [
        'الترتيب',
        'اسم الكابتن',
        'المركبة',
        'رقم اللوحة',
        'التقييم',
        'الرحلات المكتملة',
        'حصة الرحلات (%)',
        'مؤشر الأداء',
        'الحالة',
      ]
    : [
        'Rank',
        'Captain Name',
        'Vehicle',
        'Plate',
        'Rating',
        'Completed Trips',
        'Trip Share (%)',
        'Performance Index',
        'Status',
      ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = entries.map((e) => [
    e.rank,
    e.displayName,
    e.vehicleLabel,
    e.captain.plate,
    e.captain.rating.toFixed(2),
    e.totalTrips,
    e.tripSharePercent.toFixed(1),
    e.performanceScore.toFixed(1),
    e.captain.status === 'active'
      ? isAr
        ? 'نشط'
        : 'Active'
      : isAr
      ? 'موقوف'
      : 'Suspended',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}

// --- Rider Ratings Engine (Users Database + Completed Trips Aggregation) ---

function normalizeRiderMatchKey(val?: string): string {
  return (val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function classifyRiderTier(
  averageRating: number | null,
  ratedTripsCount: number
): RiderRatingSummary['tier'] {
  if (ratedTripsCount === 0 || averageRating === null) return 'new';
  if (averageRating >= 4.5) return 'excellent';
  if (averageRating < 4.0) return 'watchlist';
  return 'good';
}

export function mergeFirestoreRiders(
  localRiders: RiderAccountRecord[],
  firestoreRiders: RiderAccountRecord[]
): RiderAccountRecord[] {
  const merged = new Map<string, RiderAccountRecord>();

  for (const r of localRiders) {
    merged.set(r.id, r);
  }

  for (const fsRider of firestoreRiders) {
    const existingEntry = Array.from(merged.values()).find(
      (item) =>
        (fsRider.uid && (item.uid === fsRider.uid || item.id === fsRider.uid)) ||
        (fsRider.email &&
          item.email &&
          normalizeRiderMatchKey(item.email) === normalizeRiderMatchKey(fsRider.email))
    );
    if (existingEntry) {
      merged.delete(existingEntry.id);
      merged.set(fsRider.id, {
        ...existingEntry,
        ...fsRider,
        source: 'firestore',
      });
    } else {
      merged.set(fsRider.id, {
        ...fsRider,
        source: 'firestore',
      });
    }
  }

  return Array.from(merged.values());
}

export function computeRiderRatings(
  riders: RiderAccountRecord[],
  history: RideHistoryItem[],
  options?: {
    activeProfile?: UserProfile;
    search?: string;
    filter?: RiderRatingFilter;
    sortBy?: RiderRatingSortKey;
  }
): RiderRatingsOverview {
  const activeProfile = options?.activeProfile;
  const effectiveRiders: RiderAccountRecord[] = riders.map((r) => ({ ...r }));

  if (activeProfile && activeProfile.role === 'rider') {
    const activeId = activeProfile.uid || 'rider-1';
    const matchIdx = effectiveRiders.findIndex(
      (r) =>
        r.id === activeId ||
        (activeProfile.uid && r.uid === activeProfile.uid) ||
        (!activeProfile.uid && r.id === 'rider-1')
    );

    if (matchIdx >= 0) {
      effectiveRiders[matchIdx] = {
        ...effectiveRiders[matchIdx],
        uid: activeProfile.uid ?? effectiveRiders[matchIdx].uid,
        name: activeProfile.name || effectiveRiders[matchIdx].name,
        phone: activeProfile.phone || effectiveRiders[matchIdx].phone,
        email: activeProfile.email || effectiveRiders[matchIdx].email,
        walletBalance: activeProfile.walletBalance,
        preferredPayment: activeProfile.preferredPayment,
      };
    } else {
      effectiveRiders.unshift({
        id: activeId,
        uid: activeProfile.uid,
        name: activeProfile.name,
        phone: activeProfile.phone,
        email: activeProfile.email,
        walletBalance: activeProfile.walletBalance,
        preferredPayment: activeProfile.preferredPayment,
        riderRatingAverage: activeProfile.riderRatingAverage ?? 5.0,
        riderRatingCount: activeProfile.riderRatingCount ?? 0,
        riderRatingSum: activeProfile.riderRatingSum ?? 0,
        historicalRatedTrips: activeProfile.riderRatingCount ?? 0,
        historicalRatingSum: activeProfile.riderRatingSum ?? 0,
        source: activeProfile.uid ? 'firestore' : 'local',
      });
    }
  }

  const primaryRiderId = activeProfile?.uid || 'rider-1';
  const completedHistory = history.filter((h) => h.status === 'completed');

  const allSummaries: RiderRatingSummary[] = effectiveRiders.map((rider) => {
    const riderNameKey = normalizeRiderMatchKey(rider.name);
    const isPrimaryRider =
      rider.id === primaryRiderId ||
      (rider.uid !== undefined && rider.uid === primaryRiderId) ||
      rider.id === 'rider-1';

    const matchedCompletedRides = completedHistory.filter((ride) => {
      if (ride.riderId) {
        return ride.riderId === rider.id || (rider.uid !== undefined && ride.riderId === rider.uid);
      }
      if (ride.riderName) {
        return normalizeRiderMatchKey(ride.riderName) === riderNameKey;
      }
      return isPrimaryRider;
    });

    const starBreakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let liveRatedCount = 0;
    let liveRatingSum = 0;

    for (const ride of matchedCompletedRides) {
      if (
        typeof ride.riderRating === 'number' &&
        Number.isFinite(ride.riderRating) &&
        ride.riderRating >= 1 &&
        ride.riderRating <= 5
      ) {
        const star = Math.min(5, Math.max(1, Math.round(ride.riderRating))) as 1 | 2 | 3 | 4 | 5;
        starBreakdown[star] += 1;
        liveRatedCount += 1;
        liveRatingSum += star;
      }
    }

    const baseRatedCount = Math.max(
      0,
      Math.round(
        rider.historicalRatedTrips !== undefined
          ? rider.historicalRatedTrips
          : matchedCompletedRides.length === 0
          ? rider.riderRatingCount
          : 0
      )
    );
    const baseRatingSum = Math.max(
      0,
      rider.historicalRatingSum !== undefined
        ? rider.historicalRatingSum
        : matchedCompletedRides.length === 0
        ? rider.riderRatingSum
        : 0
    );

    const ratedTripsCount = baseRatedCount + liveRatedCount;
    const ratingSum = Number((baseRatingSum + liveRatingSum).toFixed(2));
    const completedTripsCount = baseRatedCount + matchedCompletedRides.length;
    const averageRating =
      ratedTripsCount > 0 ? Number((ratingSum / ratedTripsCount).toFixed(2)) : null;

    const totalSpentEgp = matchedCompletedRides.reduce((sum, r) => sum + r.fareAmount, 0);

    return {
      rider: {
        ...rider,
        riderRatingAverage: averageRating ?? rider.riderRatingAverage,
        riderRatingCount: ratedTripsCount,
        riderRatingSum: ratingSum,
      },
      completedTripsCount,
      ratedTripsCount,
      averageRating,
      ratingSum,
      totalSpentEgp,
      completedRides: matchedCompletedRides,
      starBreakdown,
      tier: classifyRiderTier(averageRating, ratedTripsCount),
    };
  });

  const ratedEntries = allSummaries.filter(
    (entry) => entry.ratedTripsCount > 0 && entry.averageRating !== null
  );
  const totalRatedTrips = allSummaries.reduce((sum, e) => sum + e.ratedTripsCount, 0);
  const totalRatingSumAll = allSummaries.reduce((sum, e) => sum + e.ratingSum, 0);
  const totalCompletedTrips = allSummaries.reduce((sum, e) => sum + e.completedTripsCount, 0);
  const overallAverageRating =
    totalRatedTrips > 0 ? Number((totalRatingSumAll / totalRatedTrips).toFixed(2)) : 5.0;
  const watchlistCount = allSummaries.filter((e) => e.tier === 'watchlist').length;

  const sortedForTop = [...ratedEntries].sort((a, b) => {
    const avgDiff = (b.averageRating ?? 0) - (a.averageRating ?? 0);
    if (Math.abs(avgDiff) > 0.001) return avgDiff;
    return b.completedTripsCount - a.completedTripsCount;
  });
  const topRatedRider = sortedForTop[0] ?? null;

  const searchQuery = normalizeRiderMatchKey(options?.search);
  const filterMode: RiderRatingFilter = options?.filter ?? 'all';
  const sortBy: RiderRatingSortKey = options?.sortBy ?? 'average';

  let visible = allSummaries.filter((entry) => {
    if (filterMode === 'top' && entry.tier !== 'excellent') return false;
    if (filterMode === 'watchlist' && entry.tier !== 'watchlist') return false;
    if (filterMode === 'unrated' && entry.tier !== 'new') return false;
    if (!searchQuery) return true;
    const hay = `${entry.rider.name} ${entry.rider.phone} ${entry.rider.email ?? ''}`.toLowerCase();
    return hay.includes(searchQuery);
  });

  visible = [...visible].sort((a, b) => {
    if (sortBy === 'trips') {
      const tripDiff = b.completedTripsCount - a.completedTripsCount;
      if (tripDiff !== 0) return tripDiff;
      return (b.averageRating ?? -1) - (a.averageRating ?? -1);
    }
    if (sortBy === 'name') {
      return a.rider.name.localeCompare(b.rider.name, 'ar');
    }
    const avgDiff = (b.averageRating ?? -1) - (a.averageRating ?? -1);
    if (Math.abs(avgDiff) > 0.001) return avgDiff;
    return b.completedTripsCount - a.completedTripsCount;
  });

  return {
    entries: visible,
    totalRiders: allSummaries.length,
    ratedRidersCount: ratedEntries.length,
    overallAverageRating,
    totalCompletedTrips,
    totalRatedTrips,
    topRatedRider,
    watchlistCount,
  };
}

export function rateRiderForCompletedRide(
  history: RideHistoryItem[],
  riders: RiderAccountRecord[],
  rideId: string,
  rating: number
): {
  history: RideHistoryItem[];
  riders: RiderAccountRecord[];
  updatedRider: RiderAccountRecord | null;
} {
  const clamped = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  const targetRide = history.find((h) => h.id === rideId);
  if (!targetRide || targetRide.status !== 'completed') {
    return { history, riders, updatedRider: null };
  }

  const nextHistory = history.map((item) =>
    item.id === rideId ? { ...item, riderRating: clamped } : item
  );

  const targetRiderId = targetRide.riderId || 'rider-1';
  const overview = computeRiderRatings(riders, nextHistory);
  const summaryForRider = overview.entries.find(
    (entry) =>
      entry.rider.id === targetRiderId ||
      (entry.rider.uid && entry.rider.uid === targetRiderId) ||
      (targetRide.riderName &&
        normalizeRiderMatchKey(entry.rider.name) === normalizeRiderMatchKey(targetRide.riderName))
  );

  let updatedRider: RiderAccountRecord | null = null;
  const nextRiders = riders.map((r) => {
    if (summaryForRider && r.id === summaryForRider.rider.id) {
      updatedRider = {
        ...r,
        riderRatingAverage: summaryForRider.averageRating ?? clamped,
        riderRatingCount: summaryForRider.ratedTripsCount,
        riderRatingSum: summaryForRider.ratingSum,
      };
      return updatedRider;
    }
    return r;
  });

  return { history: nextHistory, riders: nextRiders, updatedRider };
}

export function addDirectRiderTripRating(
  riders: RiderAccountRecord[],
  history: RideHistoryItem[],
  riderId: string,
  rating: number
): {
  riders: RiderAccountRecord[];
  updatedRider: RiderAccountRecord | null;
} {
  const clamped = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  const exists = riders.some((r) => r.id === riderId || r.uid === riderId);
  if (!exists) return { riders, updatedRider: null };

  const preUpdatedRiders = riders.map((r) => {
    if (r.id === riderId || r.uid === riderId) {
      const nextHistCount = Math.max(0, r.historicalRatedTrips ?? r.riderRatingCount) + 1;
      const nextHistSum = Math.max(0, r.historicalRatingSum ?? r.riderRatingSum) + clamped;
      return {
        ...r,
        historicalRatedTrips: nextHistCount,
        historicalRatingSum: nextHistSum,
      };
    }
    return r;
  });

  const overview = computeRiderRatings(preUpdatedRiders, history);
  let updatedRider: RiderAccountRecord | null = null;

  const finalRiders = preUpdatedRiders.map((r) => {
    if (r.id === riderId || r.uid === riderId) {
      const matched = overview.entries.find((e) => e.rider.id === r.id);
      updatedRider = {
        ...r,
        riderRatingAverage: matched?.averageRating ?? clamped,
        riderRatingCount: matched?.ratedTripsCount ?? r.historicalRatedTrips ?? 1,
        riderRatingSum: matched?.ratingSum ?? r.historicalRatingSum ?? clamped,
      };
      return updatedRider;
    }
    return r;
  });

  return { riders: finalRiders, updatedRider };
}

// --- Dedicated System Administrator Monitoring Helpers ---

export const INITIAL_SYSADMIN_FOLLOWUPS: SysAdminFollowUpItem[] = [
  {
    id: 'fup-101',
    title: 'مراجعة زمن استجابة غرفة الأمان الصوتي للرحلات الليلية',
    departmentCode: 'OPS-DSP',
    departmentLabelAr: 'إدارة العمليات والأمان المباشر',
    departmentLabelEn: 'Live Operations & Safety',
    ownerName: 'أ. شريف الوكيل',
    notes: 'التأكد من جاهزية جميع مناوبين الاستماع المباشر وتقليل زمن الاستجابة عن 30 ثانية.',
    priority: 'urgent',
    status: 'in-progress',
    createdAt: 'اليوم · 09:30',
    updatedAt: 'اليوم · 10:15',
  },
  {
    id: 'fup-102',
    title: 'متابعة ملفات الكباتن الموقوفين ومراجعة شروط إعادة التفعيل',
    departmentCode: 'OPS-FLT',
    departmentLabelAr: 'إدارة الأسطول والكباتن',
    departmentLabelEn: 'Fleet & Captains',
    ownerName: 'م. طارق المنياوي',
    notes: 'مطابقة الرخص وتحديث صور المركبات المعتمدة على الخريطة قبل إعادة التفعيل.',
    priority: 'normal',
    status: 'open',
    createdAt: 'اليوم · 10:05',
    updatedAt: 'اليوم · 10:05',
  },
  {
    id: 'fup-103',
    title: 'اعتماد تقرير تقييمات الركاب تحت 4.0 نجوم وإشعار الدعم',
    departmentCode: 'CX-SUP',
    departmentLabelAr: 'خدمة العملاء والجودة',
    departmentLabelEn: 'Customer Support & QA',
    ownerName: 'أ. دينا سالم',
    notes: 'مراجعة التذاكر المرتبطة وتوثيق ملاحظات الجودة الأسبوعية.',
    priority: 'low',
    status: 'resolved',
    createdAt: 'أمس · 16:40',
    updatedAt: 'اليوم · 08:50',
  },
];

export interface SysAdminFollowUpInput {
  title: string;
  departmentCode: string;
  ownerName: string;
  notes?: string;
  priority: SysAdminFollowUpPriority;
}

export function validateSysAdminFollowUpInput(
  input: Partial<SysAdminFollowUpInput>,
  lang: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = lang === 'ar';
  const title = (input.title ?? '').trim();
  const owner = (input.ownerName ?? '').trim();
  if (title.length < 4) {
    return {
      valid: false,
      error: isAr
        ? 'أدخل عنوان المتابعة (4 أحرف على الأقل).'
        : 'Enter a follow-up title (at least 4 characters).',
    };
  }
  if (owner.length < 2) {
    return {
      valid: false,
      error: isAr
        ? 'أدخل اسم المسؤول المكلف بالمتابعة.'
        : 'Enter the assigned owner name.',
    };
  }
  return { valid: true };
}

export function createSysAdminFollowUp(
  items: SysAdminFollowUpItem[],
  input: SysAdminFollowUpInput,
  departments: AdminDepartment[],
  lang: StudioLanguage
): { items: SysAdminFollowUpItem[]; created: SysAdminFollowUpItem } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const stamp = lang === 'ar' ? `اليوم · ${hh}:${mm}` : `Today · ${hh}:${mm}`;
  const dept = departments.find((d) => d.code === input.departmentCode);

  const created: SysAdminFollowUpItem = {
    id: `fup-${Date.now().toString().slice(-6)}`,
    title: input.title.trim(),
    departmentCode: dept ? dept.code : input.departmentCode || 'SYS-ADM',
    departmentLabelAr: dept ? dept.nameAr : 'الإدارة المركزية للنظام',
    departmentLabelEn: dept ? dept.nameEn : 'Central System Admin',
    ownerName: input.ownerName.trim(),
    notes: (input.notes ?? '').trim(),
    priority: input.priority,
    status: 'open',
    createdAt: stamp,
    updatedAt: stamp,
  };

  return {
    items: [created, ...items],
    created,
  };
}

export function cycleSysAdminFollowUpStatus(
  items: SysAdminFollowUpItem[],
  id: string,
  lang: StudioLanguage,
  explicitStatus?: SysAdminFollowUpStatus
): SysAdminFollowUpItem[] {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const stamp = lang === 'ar' ? `اليوم · ${hh}:${mm}` : `Today · ${hh}:${mm}`;

  const nextStatusMap: Record<SysAdminFollowUpStatus, SysAdminFollowUpStatus> = {
    open: 'in-progress',
    'in-progress': 'resolved',
    resolved: 'open',
  };

  return items.map((item) =>
    item.id === id
      ? {
          ...item,
          status: explicitStatus ?? nextStatusMap[item.status],
          updatedAt: stamp,
        }
      : item
  );
}

export function deleteSysAdminFollowUp(
  items: SysAdminFollowUpItem[],
  id: string
): SysAdminFollowUpItem[] {
  return items.filter((item) => item.id !== id);
}

export function buildSystemMonitorSnapshot(params: {
  departments: AdminDepartment[];
  captains: CaptainRecord[];
  history: RideHistoryItem[];
  activeRide: ActiveRide | null;
  tickets: SupportTicket[];
  riders: RiderAccountRecord[];
  safetySessions: SafetyAudioSession[];
  globalControl: GlobalAppControlConfig;
  followUps: SysAdminFollowUpItem[];
}): SysAdminMonitorSnapshot {
  const {
    departments,
    captains,
    history,
    tickets,
    riders,
    safetySessions,
    globalControl,
    followUps,
  } = params;

  const alerts: SysAdminMonitorAlert[] = [];

  // 1. Critical alerts: Live SOS safety audio sessions
  const sosSessions = safetySessions.filter((s) => s.alertLevel === 'sos');
  for (const s of sosSessions) {
    alerts.push({
      id: `alert-sos-${s.rideId}`,
      severity: 'critical',
      category: 'safety',
      titleAr: `بلاغ طوارئ SOS نشط — رحلة ${s.riderName}`,
      titleEn: `Active SOS Emergency — Ride ${s.riderName}`,
      detailAr: `الكابتن ${s.driverName} (${s.vehiclePlate}) · المسار: ${s.pickup} ← ${s.destination}`,
      detailEn: `Captain ${s.driverName} (${s.vehiclePlate}) · ${s.pickup} → ${s.destination}`,
      targetSection: 'safety-audio',
      actionType: 'resolve-sos',
      entityId: s.rideId,
    });
  }

  // 2. Critical alert: Maintenance mode active
  if (globalControl.maintenanceMode) {
    alerts.push({
      id: 'alert-maintenance-active',
      severity: 'critical',
      category: 'system',
      titleAr: 'وضع الصيانة الشامل مفعّل حالياً',
      titleEn: 'Global Maintenance Mode is Active',
      detailAr: globalControl.maintenanceMessageAr || 'التطبيق متوقف مؤقتاً أمام الركاب.',
      detailEn: globalControl.maintenanceMessageEn || 'Rider bookings are temporarily paused.',
      targetSection: 'global-control',
      actionType: 'open-section',
    });
  }

  // 3. Warning alerts: Open support tickets
  const openTickets = tickets.filter((t) => t.status === 'open');
  for (const ticket of openTickets) {
    alerts.push({
      id: `alert-ticket-${ticket.id}`,
      severity: 'warning',
      category: 'ticket',
      titleAr: `تذكرة دعم مفتوحة: ${ticket.topic}`,
      titleEn: `Open Support Ticket: ${ticket.topic}`,
      detailAr: `${ticket.userName || 'عميل'} · ${ticket.message}`,
      detailEn: `${ticket.userName || 'User'} · ${ticket.message}`,
      targetSection: 'tickets',
      actionType: 'resolve-ticket',
      entityId: ticket.id,
    });
  }

  // 4. Warning alerts: High-priority open department tasks
  for (const dept of departments) {
    for (const task of dept.tasks) {
      if (task.status === 'open' && task.priority === 'high') {
        alerts.push({
          id: `alert-task-${dept.id}-${task.id}`,
          severity: 'warning',
          category: 'department',
          titleAr: `مهمة عاجلة معلقة (${dept.code}): ${task.title}`,
          titleEn: `Urgent Open Task (${dept.code}): ${task.title}`,
          detailAr: `القسم: ${dept.nameAr} · المكلف: ${task.assignee}`,
          detailEn: `Dept: ${dept.nameEn} · Assignee: ${task.assignee}`,
          targetSection: 'departments',
          actionType: 'complete-task',
          entityId: dept.id,
          secondaryEntityId: task.id,
        });
      }
    }
  }

  // 5. Warning alerts: Watchlist riders (< 4.0 avg rating)
  const riderRatingsOverview = computeRiderRatings(riders, history);
  const watchlistRiders = riderRatingsOverview.entries.filter((e) => e.tier === 'watchlist');
  for (const entry of watchlistRiders) {
    const avg = entry.averageRating?.toFixed(2) ?? '0.00';
    alerts.push({
      id: `alert-rider-${entry.rider.id}`,
      severity: 'warning',
      category: 'rider',
      titleAr: `راكب تحت المراقبة: ${entry.rider.name} (${avg} ★)`,
      titleEn: `Watchlist Rider: ${entry.rider.name} (${avg} ★)`,
      detailAr: `بناءً على ${entry.ratedTripsCount} رحلات مكتملة مقيمة — يُنصح بمراجعة سجل الرحلات.`,
      detailEn: `Based on ${entry.ratedTripsCount} rated completed trips — review recommended.`,
      targetSection: 'rider',
      actionType: 'open-section',
      entityId: entry.rider.id,
    });
  }

  // 6. Info alerts: Suspended captains & paused departments
  const suspendedCaptains = captains.filter((c) => c.status === 'suspended');
  if (suspendedCaptains.length > 0) {
    alerts.push({
      id: 'alert-suspended-captains',
      severity: 'info',
      category: 'fleet',
      titleAr: `${suspendedCaptains.length} كابتن بحالة إيقاف مؤقت في الأسطول`,
      titleEn: `${suspendedCaptains.length} Suspended Captain(s) in Fleet`,
      detailAr: suspendedCaptains.map((c) => c.nameAr).join(' · '),
      detailEn: suspendedCaptains.map((c) => c.nameEn).join(' · '),
      targetSection: 'captains',
      actionType: 'open-section',
    });
  }

  const pausedDepartments = departments.filter((d) => d.status === 'paused');
  for (const dept of pausedDepartments) {
    alerts.push({
      id: `alert-paused-dept-${dept.id}`,
      severity: 'info',
      category: 'department',
      titleAr: `القسم متوقف مؤقتاً: ${dept.nameAr} (${dept.code})`,
      titleEn: `Department Paused: ${dept.nameEn} (${dept.code})`,
      detailAr: `المدير: ${dept.managerName} · ${dept.staffCount} موظف`,
      detailEn: `Manager: ${dept.managerName} · ${dept.staffCount} staff`,
      targetSection: 'departments',
      actionType: 'open-department',
      entityId: dept.id,
    });
  }

  // Sort strictly by severity: critical -> warning -> info
  const severityOrder: Record<'critical' | 'warning' | 'info', number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };
  alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // Department compliance table rows
  let totalTasksAll = 0;
  let totalDoneAll = 0;
  let totalOpenAll = 0;
  let highPriorityOpenAll = 0;

  const departmentRows: SysAdminDepartmentHealthRow[] = departments.map((department) => {
    const totalTasks = department.tasks.length;
    const doneTasks = department.tasks.filter((t) => t.status === 'done').length;
    const openTasks = totalTasks - doneTasks;
    const highPriorityOpenTasks = department.tasks.filter(
      (t) => t.status === 'open' && t.priority === 'high'
    ).length;

    totalTasksAll += totalTasks;
    totalDoneAll += doneTasks;
    totalOpenAll += openTasks;
    highPriorityOpenAll += highPriorityOpenTasks;

    const completionRate =
      totalTasks === 0 ? 100 : Math.round((doneTasks / totalTasks) * 100);

    const healthStatus: 'healthy' | 'attention' | 'paused' =
      department.status === 'paused'
        ? 'paused'
        : highPriorityOpenTasks > 0
          ? 'attention'
          : 'healthy';

    return {
      department,
      openTasks,
      highPriorityOpenTasks,
      doneTasks,
      totalTasks,
      completionRate,
      permissionsCount: getDepartmentPermissions(department).length,
      modulesCount: department.modules.length,
      healthStatus,
    };
  });

  const overallTaskCompletionRate =
    totalTasksAll === 0 ? 100 : Math.round((totalDoneAll / totalTasksAll) * 100);

  const openFollowUpsCount = followUps.filter((f) => f.status !== 'resolved').length;
  const resolvedFollowUpsCount = followUps.filter((f) => f.status === 'resolved').length;

  const systemHealth: 'nominal' | 'attention' | 'critical' =
    sosSessions.length > 0 || globalControl.maintenanceMode
      ? 'critical'
      : openTickets.length > 0 || highPriorityOpenAll > 0 || watchlistRiders.length > 0
        ? 'attention'
        : 'nominal';

  return {
    systemHealth,
    activeSosCount: sosSessions.length,
    liveAudioCount: safetySessions.length,
    openTicketsCount: openTickets.length,
    watchlistRidersCount: watchlistRiders.length,
    suspendedCaptainsCount: suspendedCaptains.length,
    activeDepartmentsCount: departments.length - pausedDepartments.length,
    pausedDepartmentsCount: pausedDepartments.length,
    totalOpenDepartmentTasks: totalOpenAll,
    highPriorityDepartmentTasks: highPriorityOpenAll,
    overallTaskCompletionRate,
    openFollowUpsCount,
    resolvedFollowUpsCount,
    alerts,
    departmentRows,
  };
}

export function buildSystemMonitorCsv(
  snapshot: SysAdminMonitorSnapshot,
  followUps: SysAdminFollowUpItem[],
  lang: StudioLanguage
): string {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const lines: string[] = [];

  lines.push(
    lang === 'ar'
      ? 'القسم,الكود,المدير,الحالة,الصلاحيات,الوحدات,المهام المفتوحة,نسبة الإنجاز'
      : 'Department,Code,Manager,Status,Permissions,Modules,Open Tasks,Completion %'
  );
  for (const row of snapshot.departmentRows) {
    lines.push(
      [
        escape(lang === 'ar' ? row.department.nameAr : row.department.nameEn),
        escape(row.department.code),
        escape(row.department.managerName),
        escape(row.healthStatus),
        row.permissionsCount,
        row.modulesCount,
        row.openTasks,
        `${row.completionRate}%`,
      ].join(',')
    );
  }

  lines.push('');
  lines.push(
    lang === 'ar'
      ? 'عنوان المتابعة,القسم,المكلف,الأولوية,الحالة,آخر تحديث'
      : 'Follow-Up Title,Department,Owner,Priority,Status,Last Updated'
  );
  for (const item of followUps) {
    lines.push(
      [
        escape(item.title),
        escape(item.departmentCode),
        escape(item.ownerName),
        escape(item.priority),
        escape(item.status),
        escape(item.updatedAt),
      ].join(',')
    );
  }

  return lines.join('\n');
}

// --- Company Information & Corporate Profile Helpers ---

export const DEFAULT_COMPANY_INFO: CompanyInfoConfig = {
  brandNameAr: 'توصيلة',
  brandNameEn: 'Tawseela',
  legalNameAr: 'شركة توصيلة لتقنيات النقل الذكي (ش.م.م)',
  legalNameEn: 'Tawseela Smart Mobility Technologies S.A.E.',
  taglineAr: 'تنقّل حضري موثوق، آمن، ومُدار بتقنيات متابعة لحظية في جميع أنحاء مصر.',
  taglineEn: 'Reliable, safe urban mobility backed by real-time operational oversight across Egypt.',
  commercialRegister: 'CR-184920-CAI',
  taxCardNumber: '542-819-304',
  licenseNumber: 'NTRA-MOB-2026-041',
  foundedYear: 2021,
  ceoNameAr: 'م. إسلام مدني',
  ceoNameEn: 'Eng. Eslam Madany',
  hotline: '19842',
  supportEmail: 'info@tawseela.eg',
  website: 'https://tawseela.eg',
  workingHoursAr: 'خدمة العملاء والأمان: 24/7 · الإدارة الرئيسية: الأحد – الخميس (9:00 ص – 5:00 م)',
  workingHoursEn: 'Support & Safety: 24/7 · Corporate HQ: Sun – Thu (9:00 AM – 5:00 PM)',
  headquartersAr: 'البرج الإداري الرابع، شارع التسعين الشمالي، التجمع الخامس، القاهرة الجديدة، مصر',
  headquartersEn: 'Tower 4, North 90th St., Fifth Settlement, New Cairo, Egypt',
  aboutAr:
    'توصيلة هي منصة مصرية رائدة في حلول النقل الذكي وتوجيه الأساطيل، تجمع بين تجربة حجز سريعة للركاب، ومعايير أمان متقدمة تشمل البث الصوتي المباشر للطوارئ، ونظام تقييم شفاف للركاب والكباتن.',
  aboutEn:
    'Tawseela is a leading Egyptian smart-mobility and fleet platform combining seamless ride booking, real-time safety audio monitoring, and transparent captain & rider quality ratings.',
  visionAr:
    'أن نكون الخيار الأول والأكثر أماناً للتنقل اليومي في المدن العربية عبر تقنيات تشغيل دقيقة وحوكمة شفافة.',
  visionEn:
    'To be the safest and most trusted daily mobility network across regional cities through precision operations and transparent governance.',
  missionAr:
    'تقديم رحلات يومية مريحة بتسعير واضح، وتمكين الكباتن بأدوات عادلة، وحماية الركاب بمنظومة مراقبة ودعم على مدار الساعة.',
  missionEn:
    'Deliver comfortable rides with clear pricing, empower captains with fair tools, and safeguard riders through 24/7 operational support.',
  branches: [
    {
      id: 'br-cairo-hq',
      nameAr: 'المقر الرئيسي — القاهرة الجديدة',
      nameEn: 'Headquarters — New Cairo',
      cityAr: 'القاهرة',
      cityEn: 'Cairo',
      addressAr: 'شارع التسعين الشمالي، التجمع الخامس',
      addressEn: 'North 90th St., Fifth Settlement',
      phone: '+20 2 2618 4400',
      managerName: 'م. إسلام مدني',
      isHeadquarters: true,
    },
    {
      id: 'br-giza-ops',
      nameAr: 'مركز عمليات الجيزة والشيخ زايد',
      nameEn: 'Giza & Sheikh Zayed Operations Hub',
      cityAr: 'الجيزة',
      cityEn: 'Giza',
      addressAr: 'محور 26 يوليو، أركان بلازا، الشيخ زايد',
      addressEn: '26th of July Corridor, Arkan Plaza, Sheikh Zayed',
      phone: '+20 2 3851 9210',
      managerName: 'أ. شريف الوكيل',
      isHeadquarters: false,
    },
    {
      id: 'br-alex-hub',
      nameAr: 'فرع الإسكندرية والوجه البحري',
      nameEn: 'Alexandria & Delta Branch',
      cityAr: 'الإسكندرية',
      cityEn: 'Alexandria',
      addressAr: 'طريق الكورنيش، سموحة، الإسكندرية',
      addressEn: 'Corniche Road, Smouha, Alexandria',
      phone: '+20 3 429 7710',
      managerName: 'م. طارق المنياوي',
      isHeadquarters: false,
    },
  ],
  updatedAt: '2026-12-01',
};

export function sanitizeCompanyInfo(raw: unknown): CompanyInfoConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_COMPANY_INFO;
  const obj = raw as Partial<CompanyInfoConfig>;
  const safeStr = (v: unknown, fallback: string) =>
    typeof v === 'string' && v.trim().length > 0 ? v.trim() : fallback;
  const founded = Number(obj.foundedYear);
  const validYear =
    Number.isFinite(founded) && founded >= 1950 && founded <= 2100
      ? Math.round(founded)
      : DEFAULT_COMPANY_INFO.foundedYear;

  const branches =
    Array.isArray(obj.branches) && obj.branches.length > 0
      ? obj.branches
          .filter((b): b is CompanyBranch => Boolean(b && typeof b === 'object' && b.id))
          .map((b) => ({
            id: String(b.id),
            nameAr: safeStr(b.nameAr, 'فرع إقليمي'),
            nameEn: safeStr(b.nameEn, 'Regional Branch'),
            cityAr: safeStr(b.cityAr, 'القاهرة'),
            cityEn: safeStr(b.cityEn, 'Cairo'),
            addressAr: safeStr(b.addressAr, ''),
            addressEn: safeStr(b.addressEn, ''),
            phone: safeStr(b.phone, DEFAULT_COMPANY_INFO.hotline),
            managerName: safeStr(b.managerName, DEFAULT_COMPANY_INFO.ceoNameAr),
            isHeadquarters: Boolean(b.isHeadquarters),
          }))
      : DEFAULT_COMPANY_INFO.branches;

  return {
    brandNameAr: safeStr(obj.brandNameAr, DEFAULT_COMPANY_INFO.brandNameAr),
    brandNameEn: safeStr(obj.brandNameEn, DEFAULT_COMPANY_INFO.brandNameEn),
    legalNameAr: safeStr(obj.legalNameAr, DEFAULT_COMPANY_INFO.legalNameAr),
    legalNameEn: safeStr(obj.legalNameEn, DEFAULT_COMPANY_INFO.legalNameEn),
    taglineAr: safeStr(obj.taglineAr, DEFAULT_COMPANY_INFO.taglineAr),
    taglineEn: safeStr(obj.taglineEn, DEFAULT_COMPANY_INFO.taglineEn),
    commercialRegister: safeStr(obj.commercialRegister, DEFAULT_COMPANY_INFO.commercialRegister),
    taxCardNumber: safeStr(obj.taxCardNumber, DEFAULT_COMPANY_INFO.taxCardNumber),
    licenseNumber: safeStr(obj.licenseNumber, DEFAULT_COMPANY_INFO.licenseNumber),
    foundedYear: validYear,
    ceoNameAr: safeStr(obj.ceoNameAr, DEFAULT_COMPANY_INFO.ceoNameAr),
    ceoNameEn: safeStr(obj.ceoNameEn, DEFAULT_COMPANY_INFO.ceoNameEn),
    hotline: safeStr(obj.hotline, DEFAULT_COMPANY_INFO.hotline),
    supportEmail: safeStr(obj.supportEmail, DEFAULT_COMPANY_INFO.supportEmail),
    website: safeStr(obj.website, DEFAULT_COMPANY_INFO.website),
    workingHoursAr: safeStr(obj.workingHoursAr, DEFAULT_COMPANY_INFO.workingHoursAr),
    workingHoursEn: safeStr(obj.workingHoursEn, DEFAULT_COMPANY_INFO.workingHoursEn),
    headquartersAr: safeStr(obj.headquartersAr, DEFAULT_COMPANY_INFO.headquartersAr),
    headquartersEn: safeStr(obj.headquartersEn, DEFAULT_COMPANY_INFO.headquartersEn),
    aboutAr: safeStr(obj.aboutAr, DEFAULT_COMPANY_INFO.aboutAr),
    aboutEn: safeStr(obj.aboutEn, DEFAULT_COMPANY_INFO.aboutEn),
    visionAr: safeStr(obj.visionAr, DEFAULT_COMPANY_INFO.visionAr),
    visionEn: safeStr(obj.visionEn, DEFAULT_COMPANY_INFO.visionEn),
    missionAr: safeStr(obj.missionAr, DEFAULT_COMPANY_INFO.missionAr),
    missionEn: safeStr(obj.missionEn, DEFAULT_COMPANY_INFO.missionEn),
    branches: branches.length > 0 ? branches : DEFAULT_COMPANY_INFO.branches,
    updatedAt: safeStr(obj.updatedAt, DEFAULT_COMPANY_INFO.updatedAt),
  };
}

export function validateCompanyInfo(
  input: Partial<CompanyInfoConfig>,
  lang: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = lang === 'ar';
  if (!(input.brandNameAr ?? '').trim() || !(input.legalNameAr ?? '').trim()) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال الاسم التجاري والاسم القانوني للشركة.'
        : 'Please enter both the commercial brand name and legal entity name.',
    };
  }
  if ((input.commercialRegister ?? '').trim().length < 3) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال رقم السجل التجاري بشكل صحيح.'
        : 'Please enter a valid commercial registration number.',
    };
  }
  if ((input.hotline ?? '').trim().length < 4) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال رقم الخط الساخن أو هاتف التواصل الرسمي.'
        : 'Please enter a valid official hotline or phone number.',
    };
  }
  const email = (input.supportEmail ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال بريد إلكتروني رسمي صحيح.'
        : 'Please enter a valid official email address.',
    };
  }
  return { valid: true };
}

export interface CompanyBranchInput {
  nameAr: string;
  nameEn?: string;
  cityAr: string;
  cityEn?: string;
  addressAr: string;
  addressEn?: string;
  phone: string;
  managerName: string;
  isHeadquarters?: boolean;
}

export function validateCompanyBranchInput(
  input: Partial<CompanyBranchInput>,
  lang: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = lang === 'ar';
  if ((input.nameAr ?? '').trim().length < 3) {
    return {
      valid: false,
      error: isAr ? 'أدخل اسم الفرع (3 أحرف على الأقل).' : 'Enter branch name (min 3 characters).',
    };
  }
  if ((input.cityAr ?? '').trim().length < 2) {
    return {
      valid: false,
      error: isAr ? 'أدخل اسم المدينة.' : 'Enter the branch city.',
    };
  }
  if ((input.phone ?? '').trim().length < 4) {
    return {
      valid: false,
      error: isAr ? 'أدخل رقم هاتف الفرع.' : 'Enter a valid branch phone number.',
    };
  }
  return { valid: true };
}

export function addCompanyBranch(
  info: CompanyInfoConfig,
  input: CompanyBranchInput
): { info: CompanyInfoConfig; created: CompanyBranch } {
  const created: CompanyBranch = {
    id: `br-${Date.now().toString().slice(-6)}`,
    nameAr: input.nameAr.trim(),
    nameEn: (input.nameEn ?? '').trim() || input.nameAr.trim(),
    cityAr: input.cityAr.trim(),
    cityEn: (input.cityEn ?? '').trim() || input.cityAr.trim(),
    addressAr: input.addressAr.trim(),
    addressEn: (input.addressEn ?? '').trim() || input.addressAr.trim(),
    phone: input.phone.trim(),
    managerName: input.managerName.trim() || info.ceoNameAr,
    isHeadquarters: Boolean(input.isHeadquarters),
  };

  const baseBranches = created.isHeadquarters
    ? info.branches.map((b) => ({ ...b, isHeadquarters: false }))
    : info.branches;

  return {
    info: {
      ...info,
      branches: [...baseBranches, created],
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    created,
  };
}

export function updateCompanyBranch(
  info: CompanyInfoConfig,
  branchId: string,
  input: CompanyBranchInput
): CompanyInfoConfig {
  const exists = info.branches.some((b) => b.id === branchId);
  if (!exists) return info;

  const promoteHq = Boolean(input.isHeadquarters);
  const updatedBranches = info.branches.map((branch) => {
    if (branch.id !== branchId) {
      return promoteHq ? { ...branch, isHeadquarters: false } : branch;
    }
    const nextNameAr = input.nameAr.trim() || branch.nameAr;
    const nextCityAr = input.cityAr.trim() || branch.cityAr;
    const nextAddressAr = input.addressAr.trim();
    return {
      ...branch,
      nameAr: nextNameAr,
      nameEn: (input.nameEn ?? '').trim() || (nextNameAr !== branch.nameAr ? nextNameAr : branch.nameEn),
      cityAr: nextCityAr,
      cityEn: (input.cityEn ?? '').trim() || (nextCityAr !== branch.cityAr ? nextCityAr : branch.cityEn),
      addressAr: nextAddressAr,
      addressEn:
        (input.addressEn ?? '').trim() ||
        (nextAddressAr !== branch.addressAr ? nextAddressAr : branch.addressEn),
      phone: input.phone.trim() || branch.phone,
      managerName: input.managerName.trim() || branch.managerName,
      isHeadquarters: input.isHeadquarters === undefined ? branch.isHeadquarters : promoteHq,
    };
  });

  if (updatedBranches.length > 0 && !updatedBranches.some((b) => b.isHeadquarters)) {
    updatedBranches[0] = { ...updatedBranches[0], isHeadquarters: true };
  }

  return {
    ...info,
    branches: updatedBranches,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function removeCompanyBranch(
  info: CompanyInfoConfig,
  branchId: string
): CompanyInfoConfig {
  if (info.branches.length <= 1) return info;
  const remaining = info.branches.filter((b) => b.id !== branchId);
  if (remaining.length === 0) return info;
  if (!remaining.some((b) => b.isHeadquarters)) {
    remaining[0] = { ...remaining[0], isHeadquarters: true };
  }
  return {
    ...info,
    branches: remaining,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function buildCompanyProfileTextSummary(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): string {
  const isAr = lang === 'ar';
  const branchLines = info.branches.map(
    (b, idx) =>
      `${idx + 1}. ${isAr ? b.nameAr : b.nameEn} (${isAr ? b.cityAr : b.cityEn}) — ${b.phone} — ${b.managerName}`
  );
  if (isAr) {
    return [
      `الملف التعريفي الرسمي — ${info.brandNameAr}`,
      `الاسم القانوني: ${info.legalNameAr}`,
      `السجل التجاري: ${info.commercialRegister} | البطاقة الضريبية: ${info.taxCardNumber}`,
      `رقم الترخيص: ${info.licenseNumber} | سنة التأسيس: ${info.foundedYear}`,
      `المدير التنفيذي: ${info.ceoNameAr}`,
      `المقر الرئيسي: ${info.headquartersAr}`,
      `الخط الساخن: ${info.hotline} | البريد الرسمي: ${info.supportEmail} | الموقع: ${info.website}`,
      `ساعات العمل: ${info.workingHoursAr}`,
      '',
      `نبذة عن الشركة:\n${info.aboutAr}`,
      `الرؤية:\n${info.visionAr}`,
      `الرسالة:\n${info.missionAr}`,
      '',
      'الفروع والمقرات:',
      ...branchLines,
    ].join('\n');
  }
  return [
    `Official Corporate Profile — ${info.brandNameEn}`,
    `Legal Entity: ${info.legalNameEn}`,
    `Commercial Register: ${info.commercialRegister} | Tax ID: ${info.taxCardNumber}`,
    `License No.: ${info.licenseNumber} | Founded: ${info.foundedYear}`,
    `CEO: ${info.ceoNameEn}`,
    `Headquarters: ${info.headquartersEn}`,
    `Hotline: ${info.hotline} | Email: ${info.supportEmail} | Website: ${info.website}`,
    `Hours: ${info.workingHoursEn}`,
    '',
    `About:\n${info.aboutEn}`,
    `Vision:\n${info.visionEn}`,
    `Mission:\n${info.missionEn}`,
    '',
    'Branches & Hubs:',
    ...branchLines,
  ].join('\n');
}

