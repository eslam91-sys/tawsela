import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  Car,
  Home,
  LayoutDashboard,
  Megaphone,
  Menu,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { OfflineIndicator } from './components/app/PWAInstallControls.tsx';
import type {
  ActiveRide,
  AdminAuditEntry,
  AdminDepartment,
  AdminPermissionId,
  AdminPortalSectionId,
  AppScreen,
  AuthMode,
  CaptainRecord,
  CompanyInfoConfig,
  DepartmentAccessLevel,
  GlobalAppControlConfig,
  PaymentMethodId,
  PricingConfig,
  PromoCodeRecord,
  RideHistoryItem,
  RideStatusEvent,
  RideTier,
  RiderAccountRecord,
  StudioLanguage,
  SupportTicket,
  SysAdminFollowUpItem,
  SysAdminFollowUpStatus,
  ToastNotification,
  UserProfile,
  VehicleMarkerConfig,
} from './types/tawseela.ts';
import {
  auth,
  canWriteVerifiedProfile,
  createDepartmentEmployeeInFirestore,
  createUserAccountInFirestore,
  deleteDepartmentEmployeeInFirestore,
  fetchDepartmentEmployeesPageFromFirestore,
  fetchRiderAccountsPageFromFirestore,
  fetchUserAccount,
  updateDepartmentEmployeeInFirestore,
  updateRiderRatingInFirestore,
  updateUserAccountInFirestore,
  type RiderFirestoreCursor,
} from './firebase.ts';
import {
  addEmployeeToDepartment,
  hydrateDepartmentsWithEmployees,
  mergeFirestoreDepartmentEmployees,
  removeEmployeeFromDepartment,
  toggleDepartmentEmployeeStatus,
  transferDepartmentEmployee,
  updateDepartmentEmployee,
  type DepartmentEmployeeFormInput,
} from './utils/departmentEmployees.ts';
import {
  DEFAULT_COMPANY_INFO,
  DEFAULT_GLOBAL_APP_CONTROL,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_USER_PROFILE,
  DEFAULT_VEHICLE_MARKER_CONFIG,
  INITIAL_ADMIN_AUDIT_LOGS,
  INITIAL_ADMIN_DEPARTMENTS,
  INITIAL_CAPTAINS,
  INITIAL_PROMO_CODES,
  INITIAL_RIDE_HISTORY,
  INITIAL_RIDERS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_SYSADMIN_FOLLOWUPS,
  addDirectRiderTripRating,
  addTaskToDepartment,
  advanceRideStage,
  appendAdminAuditEntry,
  applyDepartmentAccessPreset,
  applyPromoDiscount,
  applySurgeToEstimate,
  applyWalletRidePayment,
  buildHistoryEntryFromActiveRide,
  buildRideStatusToast,
  calculateFareFromMetrics,
  calculateRideEstimate,
  computeAdminMetrics,
  createActiveRide,
  createAdminDepartment,
  createSysAdminFollowUp,
  cycleSysAdminFollowUpStatus,
  deleteAdminDepartment,
  deleteCaptainRecord,
  deleteDepartmentTask,
  deleteRideHistoryItem,
  deleteSupportTicket,
  deleteSysAdminFollowUp,
  dismissToast,
  enqueueToast,
  isConfiguredMapsApiKey,
  mergeFirestoreRiders,
  rateRiderForCompletedRide,
  sanitizeCompanyInfo,
  sanitizeGlobalAppControl,
  sanitizeVehicleMarkerConfig,
  toggleAdminDepartmentStatus,
  toggleDepartmentModule,
  toggleDepartmentPermission,
  toggleDepartmentTask,
  topUpWalletBalance,
  updateAdminDepartment,
  updateCaptainRecord,
  updateRideHistoryItem,
  updateSupportTicket,
  type CaptainPatch,
  type DepartmentFormInput,
  type LatLngPoint,
  type RideHistoryPatch,
  type RideToastContext,
  type SysAdminFollowUpInput,
} from './utils/tawseela.ts';
import { TawseelaLogo } from './components/app/TawseelaArtwork.tsx';
import {
  GoogleRouteMap,
  type RouteComputedMetrics,
} from './components/app/GoogleRouteMap.tsx';
import { ErrorBoundary } from './components/app/ErrorBoundary.tsx';
import type { LiveTripTelemetry } from './utils/routeSimulation.ts';
import { SplashScreen } from './components/app/SplashScreen.tsx';
import { AuthScreen } from './components/app/AuthScreen.tsx';
import { CaptainHubView } from './components/app/CaptainHubView.tsx';
import { AppSidebar } from './components/app/AppSidebar.tsx';
import {
  ActiveRideView,
  HomeHeroView,
  NewRideView,
  PaymentView,
  ProfileView,
  RideHistoryView,
  SupportView,
} from './components/app/RideViews.tsx';
import { AdminLogin } from './components/admin/AdminLogin.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import {
  ADMIN_SESSION_STORAGE_KEY,
  clearAdminSession,
  isAdminAuthorizedUser,
  readAdminSession,
  resolveAdminRouteGuard,
  type AdminAuthSession,
  type AdminPortalView,
} from './utils/adminAuth.ts';
import { CompanyInfoView } from './components/app/CompanyInfoView.tsx';
import { DashboardView } from './components/app/DashboardView.tsx';
import { ToastContainer } from './components/app/ToastContainer.tsx';
import { LiveSupportChatWidget } from './components/app/LiveSupportChatPanel.tsx';
import { useSafetyAudio } from './hooks/useSafetyAudio.ts';
import { useSupportChat } from './hooks/useSupportChat.ts';
import {
  platformApi,
  type CountryServiceConfigDto,
  type PaymentGatewaySummaryDto,
} from './services/platformApi.ts';
import {
  detectUserLocation,
  type GeoLocationDetection,
} from './utils/geolocation.ts';
import {
  formatCurrency,
  getLanguageDirection,
} from './i18n/index.ts';
import { findCountryByCode } from './utils/countries.ts';

const STORAGE_PROFILE_KEY = 'tawseela_app_profile_v1';
const STORAGE_HISTORY_KEY = 'tawseela_app_history_v1';
const STORAGE_CAPTAINS_KEY = 'tawseela_app_captains_v1';
const STORAGE_PRICING_KEY = 'tawseela_app_pricing_v1';
const STORAGE_TICKETS_KEY = 'tawseela_app_tickets_v1';
const STORAGE_MARKERS_KEY = 'tawseela_app_marker_config_v1';
const STORAGE_DEPARTMENTS_KEY = 'tawseela_admin_departments_v1';
const STORAGE_GLOBAL_CONTROL_KEY = 'tawseela_admin_global_control_v1';
const STORAGE_PROMOS_KEY = 'tawseela_admin_promos_v1';
const STORAGE_AUDIT_KEY = 'tawseela_admin_audit_v1';
const STORAGE_RIDERS_KEY = 'tawseela_app_riders_v1';
const STORAGE_SYSADMIN_FOLLOWUPS_KEY = 'tawseela_sysadmin_followups_v1';
const STORAGE_COMPANY_INFO_KEY = 'tawseela_company_info_v1';

function detectInitialPortal(): 'rider' | 'admin' {
  if (typeof window === 'undefined') return 'rider';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/sysadmin' ||
    path.startsWith('/sysadmin/') ||
    params.get('portal') === 'admin' ||
    params.get('portal') === 'sysadmin'
  ) {
    return 'admin';
  }
  return 'rider';
}

function detectInitialAdminSection(): AdminPortalSectionId {
  if (typeof window === 'undefined') return 'overview';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (
    path === '/sysadmin' ||
    path.startsWith('/sysadmin/') ||
    path === '/admin/monitor' ||
    path.startsWith('/admin/monitor/') ||
    params.get('portal') === 'sysadmin' ||
    params.get('section') === 'sysadmin-monitor'
  ) {
    return 'sysadmin-monitor';
  }
  if (
    path === '/admin/permissions' ||
    path.startsWith('/admin/permissions/') ||
    params.get('section') === 'permissions'
  ) {
    return 'permissions';
  }
  if (
    path === '/admin/company' ||
    path.startsWith('/admin/company/') ||
    params.get('section') === 'company-info'
  ) {
    return 'company-info';
  }
  if (
    path === '/admin/live-chat' ||
    path.startsWith('/admin/live-chat/') ||
    params.get('section') === 'live-chat'
  ) {
    return 'live-chat';
  }
  return 'overview';
}

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
const MAPS_LIBRARIES: ('marker' | 'places' | 'routes' | 'geocoding')[] = [
  'marker',
  'places',
  'routes',
  'geocoding',
];

export default function App() {
  const [adminSession, setAdminSession] = useState<AdminAuthSession | null>(() =>
    readAdminSession()
  );
  const [portal, setPortal] = useState<'rider' | 'admin'>(detectInitialPortal);
  const [adminView, setAdminView] = useState<AdminPortalView>(() => {
    if (typeof window === 'undefined') return 'login';
    const initialSession = readAdminSession();
    const guard = resolveAdminRouteGuard(
      window.location.pathname,
      window.location.search,
      Boolean(initialSession)
    );
    return guard.view ?? 'login';
  });
  const [initialAdminSection, setInitialAdminSection] = useState<AdminPortalSectionId>(
    detectInitialAdminSection
  );
  const [lang, setLang] = useState<StudioLanguage>('ar');
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (path === '/company' || path.startsWith('/company/') || params.get('screen') === 'company-info') {
        return 'company-info';
      }
      if (params.get('autostart') === '1') return 'home';
      if (params.get('screen') === 'auth') return 'auth';
      if (params.get('screen') === 'dashboard') return 'dashboard';
      if (params.get('screen') === 'support') return 'support';
    }
    return 'splash';
  });
  const [authInitialMode, setAuthInitialMode] = useState<AuthMode>('login');
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [checkingVerification, setCheckingVerification] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (raw) return { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
    } catch {
      // Ignore storage error
    }
    return DEFAULT_USER_PROFILE;
  });

  const [history, setHistory] = useState<RideHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RideHistoryItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_RIDE_HISTORY;
  });

  const [captains, setCaptains] = useState<CaptainRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CAPTAINS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CaptainRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_CAPTAINS;
  });

  const [riders, setRiders] = useState<RiderAccountRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_RIDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RiderAccountRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_RIDERS;
  });
  const [syncingFirestoreRiders, setSyncingFirestoreRiders] = useState(false);
  const [firestoreSyncCount, setFirestoreSyncCount] = useState(0);
  const [firestoreSyncError, setFirestoreSyncError] = useState<string | null>(null);
  const [firestoreRiderCursor, setFirestoreRiderCursor] = useState<RiderFirestoreCursor>(null);
  const [hasMoreFirestoreRiders, setHasMoreFirestoreRiders] = useState(false);

  const [pricing, setPricing] = useState<PricingConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PRICING_KEY);
      if (raw) return { ...DEFAULT_PRICING_CONFIG, ...JSON.parse(raw) };
    } catch {
      // Ignore storage error
    }
    return DEFAULT_PRICING_CONFIG;
  });

  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TICKETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SupportTicket[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_SUPPORT_TICKETS;
  });

  const [markerConfig, setMarkerConfig] = useState<VehicleMarkerConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MARKERS_KEY);
      if (raw) return sanitizeVehicleMarkerConfig(JSON.parse(raw));
    } catch {
      // Ignore storage error
    }
    return DEFAULT_VEHICLE_MARKER_CONFIG;
  });

  const [departments, setDepartments] = useState<AdminDepartment[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DEPARTMENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminDepartment[];
        if (Array.isArray(parsed)) return hydrateDepartmentsWithEmployees(parsed);
      }
    } catch {
      // Ignore storage error
    }
    return hydrateDepartmentsWithEmployees(INITIAL_ADMIN_DEPARTMENTS);
  });

  const [globalControl, setGlobalControl] = useState<GlobalAppControlConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_GLOBAL_CONTROL_KEY);
      if (raw) return sanitizeGlobalAppControl(JSON.parse(raw));
    } catch {
      // Ignore storage error
    }
    return DEFAULT_GLOBAL_APP_CONTROL;
  });

  const [promoCodes, setPromoCodes] = useState<PromoCodeRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROMOS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PromoCodeRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_PROMO_CODES;
  });

  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminAuditEntry[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_ADMIN_AUDIT_LOGS;
  });

  const [followUps, setFollowUps] = useState<SysAdminFollowUpItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SYSADMIN_FOLLOWUPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SysAdminFollowUpItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_SYSADMIN_FOLLOWUPS;
  });

  const [companyInfo, setCompanyInfo] = useState<CompanyInfoConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COMPANY_INFO_KEY);
      if (raw) return sanitizeCompanyInfo(JSON.parse(raw));
    } catch {
      // Ignore storage error
    }
    return DEFAULT_COMPANY_INFO;
  });

  const [promoCodeInput, setPromoCodeInput] = useState('');

  const [pickup, setPickup] = useState('Central Station');
  const [destination, setDestination] = useState('International Airport');
  const [pickupCoords, setPickupCoords] = useState<LatLngPoint | undefined>();
  const [destCoords, setDestCoords] = useState<LatLngPoint | undefined>();
  const [userGeo, setUserGeo] = useState<GeoLocationDetection | null>(null);
  const [activeCountryCode, setActiveCountryCode] = useState<string>('GLOBAL');
  const [activeCountryConfig, setActiveCountryConfig] =
    useState<CountryServiceConfigDto | null>(null);
  const [availableGateways, setAvailableGateways] = useState<
    PaymentGatewaySummaryDto[]
  >([]);
  const [pickMode, setPickMode] = useState<'pickup' | 'destination' | null>(null);
  const [liveRouteMetrics, setLiveRouteMetrics] = useState<{
    distanceKm: number;
    durationMinutes: number;
  } | null>(null);
  const [mapsAuthFailed, setMapsAuthFailed] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean((window as unknown as { __gmpAuthFailed?: boolean }).__gmpAuthFailed)
      : false
  );

  const [tier, setTier] = useState<RideTier>('flash');
  const [activeRide, setActiveRide] = useState<ActiveRide | null>(null);
  const [liveRideTelemetry, setLiveRideTelemetry] =
    useState<LiveTripTelemetry | null>(null);
  const [captainTripStage, setCaptainTripStage] = useState<
    ActiveRide['stage'] | undefined
  >(undefined);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const isAr = lang === 'ar';
  const hasMapsApiKey = isConfiguredMapsApiKey(GOOGLE_MAPS_API_KEY);
  const liveMapsReady = hasMapsApiKey && !mapsAuthFailed;

  // Enforce strict RBAC Route Guard on initial mount, URL changes, and popstate
  const syncAdminRouteFromLocation = useCallback(() => {
    if (typeof window === 'undefined') return;
    const validSession = readAdminSession();
    setAdminSession(validSession);
    const guard = resolveAdminRouteGuard(
      window.location.pathname,
      window.location.search,
      Boolean(validSession)
    );
    if (guard.isAdminPortal && guard.view) {
      setPortal('admin');
      setAdminView(guard.view);
      if (
        guard.canonicalPath &&
        window.location.pathname.toLowerCase() !== guard.canonicalPath
      ) {
        window.history.replaceState({}, '', guard.canonicalPath);
      }
    } else {
      setPortal('rider');
    }
  }, []);

  useEffect(() => {
    syncAdminRouteFromLocation();
    window.addEventListener('popstate', syncAdminRouteFromLocation);
    return () => window.removeEventListener('popstate', syncAdminRouteFromLocation);
  }, [syncAdminRouteFromLocation]);

  const openAdminPortal = useCallback(() => {
    setBannerMessage(null);
    const validSession = readAdminSession();
    setAdminSession(validSession);
    setPortal('admin');
    if (validSession) {
      setAdminView('dashboard');
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', '/admin/dashboard');
      }
    } else {
      setAdminView('login');
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', '/admin/login');
      }
    }
  }, []);

  const handleAdminLoginSuccess = useCallback((session: AdminAuthSession) => {
    setBannerMessage(null);
    setAdminSession(session);
    setPortal('admin');
    setAdminView('dashboard');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/admin/dashboard');
    }
  }, []);

  const handleAdminLogout = useCallback(() => {
    clearAdminSession();
    setAdminSession(null);
    setPortal('admin');
    setAdminView('login');
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/admin/login');
    }
  }, []);

  const canAccessAdmin = useMemo(
    () => isAdminAuthorizedUser(adminSession, firebaseUser),
    [adminSession, firebaseUser]
  );

  const exitToRiderApp = useCallback((targetScreen: 'home' | 'new-ride' = 'home') => {
    setBannerMessage(null);
    setPortal('rider');
    setScreen(targetScreen);
    if (
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/admin') ||
        window.location.pathname.startsWith('/sysadmin'))
    ) {
      window.history.pushState({}, '', '/?autostart=1');
    }
  }, []);

  // Real-time cross-tab synchronization between standalone /admin portal and Rider app
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_SESSION_STORAGE_KEY) {
        syncAdminRouteFromLocation();
        return;
      }
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_GLOBAL_CONTROL_KEY) {
          setGlobalControl(sanitizeGlobalAppControl(JSON.parse(e.newValue)));
        } else if (e.key === STORAGE_DEPARTMENTS_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setDepartments(parsed);
        } else if (e.key === STORAGE_PROMOS_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setPromoCodes(parsed);
        } else if (e.key === STORAGE_AUDIT_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setAuditLogs(parsed);
        } else if (e.key === STORAGE_PRICING_KEY) {
          setPricing({ ...DEFAULT_PRICING_CONFIG, ...JSON.parse(e.newValue) });
        } else if (e.key === STORAGE_MARKERS_KEY) {
          setMarkerConfig(sanitizeVehicleMarkerConfig(JSON.parse(e.newValue)));
        } else if (e.key === STORAGE_CAPTAINS_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCaptains(parsed);
        } else if (e.key === STORAGE_TICKETS_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTickets(parsed);
        } else if (e.key === STORAGE_RIDERS_KEY) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setRiders(parsed);
        }
      } catch {
        // Ignore malformed cross-tab payload
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Automatically keep selected tier & payment method valid if Admin disables one
  useEffect(() => {
    if (!globalControl.enabledTiers[tier]) {
      const fallbackTier = (['flash', 'comfort', 'standard'] as RideTier[]).find(
        (t) => globalControl.enabledTiers[t]
      );
      if (fallbackTier) setTier(fallbackTier);
    }
  }, [globalControl.enabledTiers, tier]);

  useEffect(() => {
    if (!globalControl.enabledPayments[profile.preferredPayment]) {
      const fallbackPayment = (['card', 'wallet', 'cash'] as PaymentMethodId[]).find(
        (p) => globalControl.enabledPayments[p]
      );
      if (fallbackPayment) {
        setProfile((prev) => ({ ...prev, preferredPayment: fallbackPayment }));
      }
    }
  }, [globalControl.enabledPayments, profile.preferredPayment]);

  useEffect(() => {
    const onAuthFailure = () => {
      setMapsAuthFailed(true);
      setPickMode(null);
    };
    if ((window as unknown as { __gmpAuthFailed?: boolean }).__gmpAuthFailed) {
      onAuthFailure();
    }
    window.addEventListener('gmp-auth-failure', onAuthFailure);
    return () => {
      window.removeEventListener('gmp-auth-failure', onAuthFailure);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) return;
      void fetchUserAccount(user.uid)
        .then((account) => {
          if (!account) return;
          setProfile((prev) => ({ ...prev, ...account }));
        })
        .catch(() => {
          // Keep current local state if Firestore doc does not exist yet
        });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = getLanguageDirection(lang);
  }, [lang]);

  // Auto-detect user location via GPS -> IP -> Global Neutral Fallback (zero single-country lock)
  useEffect(() => {
    let active = true;
    void detectUserLocation().then((geo) => {
      if (!active) return;
      setUserGeo(geo);
      if (geo.countryCode && geo.countryCode !== 'GLOBAL') {
        setActiveCountryCode((prev) => (prev === 'GLOBAL' ? geo.countryCode : prev));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Load dynamic country tariff/currency config and payment adapters whenever activeCountryCode changes
  useEffect(() => {
    let active = true;
    void platformApi.getCountryConfig(activeCountryCode).then((res) => {
      if (!active || !res.ok) return;
      setActiveCountryConfig(res.data.config);
      void platformApi
        .getPaymentMethods(res.data.config.countryCode, res.data.config.currency)
        .then((pmRes) => {
          if (active && pmRes.ok) {
            setAvailableGateways(pmRes.data.gateways);
          }
        });
    });
    return () => {
      active = false;
    };
  }, [activeCountryCode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
      localStorage.setItem(STORAGE_CAPTAINS_KEY, JSON.stringify(captains));
      localStorage.setItem(STORAGE_PRICING_KEY, JSON.stringify(pricing));
      localStorage.setItem(STORAGE_TICKETS_KEY, JSON.stringify(tickets));
      localStorage.setItem(STORAGE_MARKERS_KEY, JSON.stringify(markerConfig));
      localStorage.setItem(STORAGE_DEPARTMENTS_KEY, JSON.stringify(departments));
      localStorage.setItem(STORAGE_GLOBAL_CONTROL_KEY, JSON.stringify(globalControl));
      localStorage.setItem(STORAGE_PROMOS_KEY, JSON.stringify(promoCodes));
      localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_RIDERS_KEY, JSON.stringify(riders));
      localStorage.setItem(STORAGE_SYSADMIN_FOLLOWUPS_KEY, JSON.stringify(followUps));
      localStorage.setItem(STORAGE_COMPANY_INFO_KEY, JSON.stringify(companyInfo));
    } catch {
      // Ignore storage error
    }
  }, [
    profile,
    history,
    captains,
    pricing,
    tickets,
    markerConfig,
    departments,
    globalControl,
    promoCodes,
    auditLogs,
    riders,
    followUps,
    companyInfo,
  ]);

  const baseEstimate = useMemo(() => {
    const raw = liveRouteMetrics
      ? calculateFareFromMetrics(
          liveRouteMetrics.distanceKm,
          liveRouteMetrics.durationMinutes,
          tier,
          lang,
          pricing
        )
      : calculateRideEstimate(pickup, destination, tier, lang, pricing);

    if (activeCountryConfig) {
      const cfg = activeCountryConfig;
      const distInUnit =
        cfg.distanceUnit === 'mi' ? raw.distanceKm * 0.621371 : raw.distanceKm;
      const tierMult =
        tier === 'flash'
          ? cfg.flashMultiplier
          : tier === 'comfort'
          ? cfg.comfortMultiplier
          : cfg.standardMultiplier;
      const effectiveSurge = Math.max(globalControl.surgeMultiplier, cfg.surgeMultiplier);
      const subtotal = Math.max(
        cfg.minimumFare,
        (cfg.baseFare +
          distInUnit * cfg.perDistanceUnitRate +
          raw.durationMinutes * cfg.perMinuteRate) *
          tierMult *
          effectiveSurge
      );
      const decimals =
        cfg.currency === 'KWD' || cfg.currency === 'BHD' || cfg.currency === 'OMR' || cfg.currency === 'JOD'
          ? 3
          : 2;
      const taxAmount = Number((subtotal * cfg.taxRate).toFixed(decimals));
      const fareAmount = Number((subtotal + taxAmount).toFixed(decimals));
      const commissionAmount = Number((subtotal * cfg.commissionRate).toFixed(decimals));

      return {
        ...raw,
        countryCode: cfg.countryCode,
        distanceUnit: cfg.distanceUnit,
        currency: cfg.currency,
        subtotalAmount: Number(subtotal.toFixed(decimals)),
        taxAmount,
        commissionAmount,
        fareAmount,
      };
    }

    return applySurgeToEstimate(raw, globalControl.surgeMultiplier);
  }, [
    liveRouteMetrics,
    pickup,
    destination,
    tier,
    lang,
    pricing,
    activeCountryConfig,
    globalControl.surgeMultiplier,
  ]);

  const promoResult = useMemo(
    () => applyPromoDiscount(baseEstimate.fareAmount, promoCodeInput, promoCodes),
    [baseEstimate.fareAmount, promoCodeInput, promoCodes]
  );

  const estimate = useMemo(
    () => ({
      ...baseEstimate,
      fareAmount: promoResult.finalFare,
    }),
    [baseEstimate, promoResult.finalFare]
  );

  const adminMetrics = useMemo(
    () => computeAdminMetrics(history, captains, tickets, activeRide),
    [history, captains, tickets, activeRide]
  );

  const handleDismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => dismissToast(prev, id));
  }, []);

  const pushToast = useCallback(
    (payload: Omit<ToastNotification, 'id' | 'timestamp'>, durationMs = 5500) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const now = new Date();
      const timestamp = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const nextToast: ToastNotification = {
        ...payload,
        id,
        timestamp,
      };
      setToasts((prev) => enqueueToast(prev, nextToast, 3));
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => dismissToast(prev, id));
      }, durationMs);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const notifyRideStatus = useCallback(
    (
      event: RideStatusEvent,
      ride: RideToastContext,
      options?: { byAdmin?: boolean; rating?: number }
    ) => {
      pushToast(buildRideStatusToast(event, ride, lang, options));
    },
    [lang, pushToast]
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const {
    broadcasterState: safetyAudio,
    adminState: adminSafetyAudio,
    toggleMute: handleToggleAudioMute,
    retryMicrophone: handleRetryMicrophone,
    triggerSos: triggerSafetyAudioSos,
    toggleListenSession: handleToggleListenAudio,
    sendAdminAlert: handleSendSafetyAlert,
    resolveSos: handleResolveSafetySos,
  } = useSafetyAudio({
    activeRide,
    riderName: profile.name,
    lang,
    onBroadcasterStarted: (ride) => {
      notifyRideStatus('audio-live', ride);
    },
    onAdminMessage: ({ messageAr, messageEn, severity }) => {
      pushToast({
        variant: severity === 'warning' ? 'warning' : 'info',
        rideStage: 'admin-checkin',
        title:
          severity === 'warning'
            ? lang === 'ar'
              ? 'تنبيه أمان فوري من الإدارة'
              : 'Safety Warning from Admin'
            : lang === 'ar'
            ? 'متابعة أمان من إدارة توصيلة'
            : 'Tawseela Safety Check-In',
        description: lang === 'ar' ? messageAr : messageEn,
      });
    },
    onAdminSosReceived: (session) => {
      if (portal === 'admin' || screen === 'admin') {
        pushToast({
          variant: 'error',
          rideStage: 'sos',
          title:
            lang === 'ar'
              ? `بلاغ طوارئ SOS — رحلة ${session.driverName}`
              : `SOS Emergency — ${session.driverName}'s trip`,
          description:
            lang === 'ar'
              ? `الراكب ${session.riderName} (${session.pickup} ← ${session.destination})`
              : `Rider ${session.riderName} (${session.pickup} → ${session.destination})`,
        });
      }
    },
  });

  const { customerChat: supportChat, adminChat: adminSupportChat } = useSupportChat({
    lang,
    profile,
    firebaseUser,
    isAdminPortal: portal === 'admin' || screen === 'admin',
    onCustomerReceiveAgentReply: (msg) => {
      if (portal !== 'admin') {
        pushToast({
          variant: 'info',
          title: lang === 'ar' ? 'رد جديد من خدمة العملاء' : 'New reply from Support',
          description: msg.text.slice(0, 120),
        });
      }
    },
    onAdminReceiveCustomerMessage: (thread, msg) => {
      if (portal === 'admin') {
        pushToast({
          variant: 'info',
          title:
            lang === 'ar'
              ? `رسالة جديدة من ${thread.customerName}`
              : `New chat message from ${thread.customerName}`,
          description: msg.text.slice(0, 120),
        });
      }
    },
  });

  const handleTriggerSos = () => {
    if (!activeRide) return;
    triggerSafetyAudioSos();
    notifyRideStatus('sos', activeRide);
    void platformApi.triggerSos({
      rideId: activeRide.id,
      reporterName: profile.name,
      driverName: activeRide.driverName,
      vehiclePlate: activeRide.vehiclePlate,
      pickup: activeRide.pickup,
      destination: activeRide.destination,
      lat: pickupCoords?.lat ?? userGeo?.lat,
      lng: pickupCoords?.lng ?? userGeo?.lng,
    });
    setTickets((prev) => [
      {
        id: `sos-${Date.now()}`,
        topic: isAr
          ? `بلاغ طوارئ SOS — الكابتن ${activeRide.driverName}`
          : `SOS Emergency — Captain ${activeRide.driverName}`,
        message: isAr
          ? `تم تفعيل بلاغ طوارئ مع البث الصوتي المباشر للرحلة (${activeRide.pickup} ← ${activeRide.destination}) · لوحة ${activeRide.vehiclePlate}.`
          : `Emergency SOS triggered with live safety audio stream (${activeRide.pickup} → ${activeRide.destination}) · Plate ${activeRide.vehiclePlate}.`,
        createdAt: isAr ? 'الآن' : 'Just now',
        status: 'open',
        userName: profile.name,
      },
      ...prev,
    ]);
  };

  const showBanner = (msg: string) => {
    setBannerMessage(msg);
    window.setTimeout(() => {
      setBannerMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectSplashLanguage = (selected: StudioLanguage) => {
    setLang(selected);
    if (selected === 'en' && pickup === 'ميدان التحرير، القاهرة') {
      setPickup('Tahrir Square, Cairo');
      setDestination('Cairo International Airport — T3');
    } else if (selected === 'ar' && pickup === 'Tahrir Square, Cairo') {
      setPickup('ميدان التحرير، القاهرة');
      setDestination('مطار القاهرة الدولي — صالة 3');
    }
    if (firebaseUser) {
      setScreen(profile.role === 'captain' ? 'captain-hub' : 'home');
    } else {
      setAuthInitialMode('login');
      setScreen('auth');
    }
  };

  const handleAuthenticated = (
    signedProfile: UserProfile,
    user: FirebaseUser
  ) => {
    setFirebaseUser(user);
    setProfile(signedProfile);
    if (signedProfile.role === 'captain') {
      setCaptains((prev) => {
        const exists = prev.some((c) => c.id === user.uid);
        if (exists) return prev;
        return [
          {
            id: user.uid,
            nameAr: signedProfile.name,
            nameEn: signedProfile.name,
            rating: 5.0,
            vehicleAr: signedProfile.vehicleModel || 'هيونداي إلنترا',
            vehicleEn: signedProfile.vehicleModel || 'Hyundai Elantra',
            plate: signedProfile.vehiclePlate || 'ت و ص 1001',
            status: 'active',
            completedTrips: 0,
          },
          ...prev,
        ];
      });
    }
    setScreen(signedProfile.role === 'captain' ? 'captain-hub' : 'home');
    showBanner(
      signedProfile.role === 'captain'
        ? isAr
          ? `أهلاً كابتن ${signedProfile.name}! حسابك جاهز لاستقبال الرحلات.`
          : `Welcome Captain ${signedProfile.name}! You're ready for trips.`
        : isAr
        ? `أهلاً ${signedProfile.name}! تم تسجيل دخولك بنجاح.`
        : `Welcome ${signedProfile.name}! Signed in successfully.`
    );
  };

  const handleRefreshEmailVerification = async () => {
    if (!firebaseUser) return;
    setCheckingVerification(true);
    try {
      await firebaseUser.reload();
      const refreshed = auth.currentUser;
      if (refreshed && canWriteVerifiedProfile(refreshed)) {
        const synced = await createUserAccountInFirestore(refreshed, {
          name: profile.name,
          email: profile.email || refreshed.email || '',
          phone: profile.phone,
          role: profile.role,
          authProvider: profile.authProvider ?? 'email',
          vehicleModel: profile.vehicleModel,
          vehiclePlate: profile.vehiclePlate,
        });
        setFirebaseUser(refreshed);
        setProfile(synced);
        showBanner(
          isAr
            ? 'تم تأكيد بريدك الإلكتروني ومزامنة حسابك سحابياً بنجاح.'
            : 'Email verified and account synced to the cloud.'
        );
      } else {
        showBanner(
          isAr
            ? 'لم يتم تأكيد البريد الإلكتروني بعد. افتح رابط التفعيل في بريدك ثم أعد المحاولة.'
            : 'Email not verified yet. Open the link in your inbox and try again.'
        );
      }
    } catch {
      showBanner(
        isAr
          ? 'تعذر تحديث حالة التحقق حالياً.'
          : 'Could not refresh verification status right now.'
      );
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleSignOut = async () => {
    setActiveRide(null);
    if (firebaseUser) {
      await signOut(auth).catch(() => undefined);
    }
    setFirebaseUser(null);
    setAuthInitialMode('login');
    setScreen('auth');
  };

  const handleToggleLanguage = () => {
    const next: StudioLanguage = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    setBannerMessage(null);
    if (next === 'en' && pickup === 'ميدان التحرير، القاهرة') {
      setPickup('Tahrir Square, Cairo');
      setDestination('Cairo International Airport — T3');
    } else if (next === 'ar' && pickup === 'Tahrir Square, Cairo') {
      setPickup('ميدان التحرير، القاهرة');
      setDestination('مطار القاهرة الدولي — صالة 3');
    }
  };

  const handleStartBooking = (presetPickup?: string, presetDest?: string) => {
    if (presetPickup) {
      setPickup(presetPickup);
      setPickupCoords(undefined);
      setLiveRouteMetrics(null);
    }
    if (presetDest) {
      setDestination(presetDest);
      setDestCoords(undefined);
      setLiveRouteMetrics(null);
    }
    setPickMode(null);
    setScreen('new-ride');
  };

  const handleConfirmRide = () => {
    const idempotencyKey = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fallbackPin = String(Math.floor(1000 + Math.random() * 9000));
    const localRide = createActiveRide(
      pickup,
      destination,
      tier,
      profile.preferredPayment,
      lang,
      pricing,
      captains
    );
    const optimisticRide: ActiveRide = {
      ...localRide,
      countryCode: activeCountryCode,
      estimate,
      pinCode: fallbackPin,
      pinVerified: false,
      createdAtUtc: new Date().toISOString(),
    };

    if (promoResult.matchedPromo) {
      setPromoCodes((prev) =>
        prev.map((p) =>
          p.id === promoResult.matchedPromo?.id ? { ...p, usageCount: p.usageCount + 1 } : p
        )
      );
    }

    setActiveRide(optimisticRide);
    setPickMode(null);
    setScreen('active-ride');
    notifyRideStatus('matching', optimisticRide);

    const activeCountryMeta = findCountryByCode(activeCountryCode);
    const effectivePickupCoords =
      pickupCoords ??
      (userGeo && userGeo.source !== 'global-fallback'
        ? { lat: userGeo.lat, lng: userGeo.lng }
        : activeCountryMeta?.defaultCenter);

    // Synchronize with race-condition-safe server dispatch & authoritative multi-currency fare/PIN
    void platformApi
      .createRide({
        idempotencyKey,
        countryCode: activeCountryCode,
        riderId: profile.uid || 'rider-1',
        riderName: profile.name,
        pickup,
        destination,
        pickupCoords: effectivePickupCoords,
        destCoords,
        distanceKm: liveRouteMetrics?.distanceKm ?? estimate.distanceKm,
        durationMinutes: liveRouteMetrics?.durationMinutes ?? estimate.durationMinutes,
        tier,
        paymentMethod: profile.preferredPayment,
        lang,
        promoCode: promoCodeInput || undefined,
      })
      .then((res) => {
        if (!res.ok) return;
        const srv = res.data.ride;
        setActiveRide((prev) => {
          if (!prev || prev.id !== optimisticRide.id) return prev;
          return {
            ...prev,
            id: srv.id,
            code: srv.code,
            countryCode: srv.countryCode,
            driverId: srv.driverId,
            driverName: srv.driverName,
            driverRating: srv.driverRating,
            vehicleModel: srv.vehicleModel,
            vehiclePlate: srv.vehiclePlate,
            pinCode: srv.pinCode,
            pinVerified: srv.pinVerified,
            createdAtUtc: srv.createdAt,
            estimate: {
              countryCode: srv.countryCode,
              distanceKm: srv.distanceKm,
              distanceUnit: srv.distanceUnit,
              durationMinutes: srv.durationMinutes,
              etaMinutes: srv.etaMinutes,
              subtotalAmount: srv.subtotalAmount,
              taxAmount: srv.taxAmount,
              commissionAmount: srv.commissionAmount,
              fareAmount: srv.fareAmount,
              currency: srv.currency,
            },
          };
        });
      });
  };

  const handleVerifyRidePin = async (
    pin: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!activeRide) return { ok: false, error: 'No active ride' };
    const cleanPin = pin.trim();
    if (activeRide.pinCode && cleanPin !== activeRide.pinCode) {
      return {
        ok: false,
        error: isAr
          ? 'رمز التحقق (PIN) غير مطابق. تأكد من الأرقام الأربعة.'
          : 'Incorrect 4-digit PIN. Please check and try again.',
      };
    }

    const res = await platformApi.verifyRidePin(activeRide.id, cleanPin);
    if (!res.ok && res.status === 400) {
      return {
        ok: false,
        error: isAr ? 'رمز التحقق غير صحيح.' : res.error,
      };
    }

    const updatedRide: ActiveRide = {
      ...activeRide,
      pinVerified: true,
      stage: 'in-progress',
    };
    setLiveRideTelemetry(null);
    setActiveRide(updatedRide);
    notifyRideStatus('in-progress', updatedRide);
    return { ok: true };
  };

  const handleRouteComputed = useCallback((metrics: RouteComputedMetrics) => {
    setLiveRouteMetrics({
      distanceKm: metrics.distanceKm,
      durationMinutes: metrics.durationMinutes,
    });
  }, []);

  const handlePickLocationOnMap = useCallback(
    (
      target: 'pickup' | 'destination',
      coords: LatLngPoint,
      label: string,
      countryCode?: string
    ) => {
      if (target === 'pickup') {
        setPickup(label);
        setPickupCoords(coords);
        if (countryCode) setActiveCountryCode(countryCode);
      } else {
        setDestination(label);
        setDestCoords(coords);
      }
      setLiveRouteMetrics(null);
      setPickMode(null);
    },
    []
  );

  const handleAdvanceRideStage = () => {
    if (!activeRide) return;
    const nextStage = advanceRideStage(activeRide.stage);
    const updatedRide: ActiveRide = {
      ...activeRide,
      stage: nextStage,
      pinVerified: nextStage === 'in-progress' ? true : activeRide.pinVerified,
    };
    setLiveRideTelemetry(null);
    setActiveRide(updatedRide);
    void platformApi.advanceRideStage(
      activeRide.id,
      nextStage,
      nextStage === 'in-progress' ? activeRide.pinCode : undefined
    );
    if (nextStage !== activeRide.stage) {
      notifyRideStatus(nextStage, updatedRide);
    }
  };

  const handleMapTelemetryChange = useCallback((telemetry: LiveTripTelemetry) => {
    setLiveRideTelemetry(telemetry);
  }, []);

  const handleMapDriverArrived = useCallback(() => {
    setActiveRide((prev) => {
      if (!prev || prev.stage !== 'arriving') return prev;
      const next: ActiveRide = { ...prev, stage: 'arrived' };
      notifyRideStatus('arrived', next);
      return next;
    });
    setCaptainTripStage((prev) => (prev === 'arriving' ? 'arrived' : prev));
  }, [notifyRideStatus]);

  const handleMapTripReachedDestination = useCallback(() => {
    setActiveRide((prev) => {
      if (!prev || prev.stage !== 'in-progress') return prev;
      const next: ActiveRide = { ...prev, stage: 'completed' };
      notifyRideStatus('completed', next);
      return next;
    });
    setCaptainTripStage((prev) => (prev === 'in-progress' ? 'completed' : prev));
  }, [notifyRideStatus]);

  const handleRateAndFinish = (rating: number) => {
    if (!activeRide) return;
    const completedRide = activeRide;
    void platformApi.rateRide(completedRide.id, rating);
    const entry = buildHistoryEntryFromActiveRide(
      completedRide,
      lang,
      'completed',
      rating,
      {
        riderId: profile.uid || 'rider-1',
        riderName: profile.name,
      }
    );
    setHistory((prev) => [
      {
        ...entry,
        code: completedRide.code,
        countryCode: completedRide.countryCode || completedRide.estimate.countryCode,
        distanceUnit: completedRide.estimate.distanceUnit,
        taxAmount: completedRide.estimate.taxAmount,
        createdAtUtc: completedRide.createdAtUtc || new Date().toISOString(),
        vehicleModel: completedRide.vehicleModel,
        vehiclePlate: completedRide.vehiclePlate,
      },
      ...prev,
    ]);
    setProfile((prev) => ({
      ...prev,
      walletBalance: applyWalletRidePayment(
        prev.walletBalance,
        completedRide.estimate.fareAmount,
        completedRide.paymentMethod
      ),
    }));
    setActiveRide(null);
    setScreen('history');
    notifyRideStatus('completed', completedRide, { rating });
  };

  const handleCancelRide = (redirectScreen: AppScreen = 'home') => {
    if (!activeRide) return;
    const cancelledRide = activeRide;
    void platformApi.cancelRide(cancelledRide.id);
    const entry = buildHistoryEntryFromActiveRide(
      cancelledRide,
      lang,
      'cancelled',
      undefined,
      {
        riderId: profile.uid || 'rider-1',
        riderName: profile.name,
      }
    );
    setHistory((prev) => [entry, ...prev]);
    setActiveRide(null);
    setScreen(redirectScreen);
    notifyRideStatus('cancelled', cancelledRide);
  };

  const handleAdminForceComplete = () => {
    if (!activeRide) return;
    const completedRide = activeRide;
    const entry = buildHistoryEntryFromActiveRide(
      completedRide,
      lang,
      'completed',
      5,
      {
        riderId: profile.uid || 'rider-1',
        riderName: profile.name,
      }
    );
    setHistory((prev) => [entry, ...prev]);
    setActiveRide(null);
    notifyRideStatus('completed', completedRide, { byAdmin: true });
  };

  const handleAddCaptain = (name: string, vehicle: string, plate: string) => {
    const newCaptain: CaptainRecord = {
      id: `cap-${Date.now()}`,
      nameAr: name,
      nameEn: name,
      rating: 5.0,
      vehicleAr: vehicle,
      vehicleEn: vehicle,
      plate,
      status: 'active',
      completedTrips: 0,
    };
    setCaptains((prev) => [newCaptain, ...prev]);
    showBanner(
      isAr ? `تمت إضافة الكابتن ${name} إلى الأسطول.` : `Captain ${name} added to fleet.`
    );
  };

  const handleToggleCaptainStatus = (id: string) => {
    setCaptains((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === 'active' ? 'suspended' : 'active' }
          : c
      )
    );
  };

  const handleEditCaptain = (id: string, patch: CaptainPatch) => {
    setCaptains((prev) => updateCaptainRecord(prev, id, patch));
    showBanner(
      isAr
        ? `تم تعديل بيانات الكابتن ${patch.name.trim()}.`
        : `Captain ${patch.name.trim()} updated.`
    );
  };

  const handleDeleteCaptain = (id: string) => {
    setCaptains((prev) => deleteCaptainRecord(prev, id));
    showBanner(isAr ? 'تم حذف الكابتن من الأسطول.' : 'Captain removed from fleet.');
  };

  const handleEditActiveRide = (patch: {
    pickup: string;
    destination: string;
    fareAmount: number;
  }) => {
    if (!activeRide) return;
    const updatedRide: ActiveRide = {
      ...activeRide,
      pickup: patch.pickup.trim(),
      destination: patch.destination.trim(),
      estimate: {
        ...activeRide.estimate,
        fareAmount: Math.max(0, Math.round(Number(patch.fareAmount) || 0)),
      },
    };
    setActiveRide(updatedRide);
    notifyRideStatus('updated', updatedRide);
  };

  const handleDiscardActiveRide = () => {
    if (activeRide) {
      notifyRideStatus('discarded', activeRide);
    }
    setActiveRide(null);
  };

  const handleEditRideHistory = (id: string, patch: RideHistoryPatch) => {
    setHistory((prev) => updateRideHistoryItem(prev, id, patch));
    showBanner(isAr ? 'تم تعديل سجل الرحلة.' : 'Ride record updated.');
  };

  const handleDeleteRideHistory = (id: string) => {
    setHistory((prev) => deleteRideHistoryItem(prev, id));
    showBanner(isAr ? 'تم حذف الرحلة من السجل.' : 'Ride record deleted.');
  };

  const handleToggleTicketStatus = (id: string) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === 'open' ? 'resolved' : 'open' }
          : t
      )
    );
  };

  const handleEditTicket = (
    id: string,
    patch: {
      topic: string;
      message: string;
      userName: string;
      status: 'open' | 'resolved';
    }
  ) => {
    setTickets((prev) => updateSupportTicket(prev, id, patch));
    showBanner(isAr ? 'تم تحديث تذكرة الدعم.' : 'Support ticket updated.');
  };

  const handleDeleteTicket = (id: string) => {
    setTickets((prev) => deleteSupportTicket(prev, id));
    showBanner(isAr ? 'تم حذف تذكرة الدعم.' : 'Support ticket deleted.');
  };

  const handleAdminUpdateProfile = (patch: Partial<UserProfile>, message?: string) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    showBanner(
      message ?? (isAr ? 'تم تحديث بيانات الراكب والمحفظة.' : 'Rider profile and wallet updated.')
    );
  };

  const logAdminAction = (
    departmentLabel: string,
    actionAr: string,
    actionEn: string,
    severity: 'info' | 'success' | 'warning' = 'info'
  ) => {
    setAuditLogs((prev) =>
      appendAdminAuditEntry(prev, {
        actor: isAr ? 'مدير النظام' : 'System Admin',
        departmentLabel,
        actionAr,
        actionEn,
        severity,
      })
    );
  };

  const handleCreateDepartment = (input: DepartmentFormInput) => {
    setDepartments((prev) => createAdminDepartment(prev, input).departments);
    logAdminAction(
      input.nameAr.trim(),
      `إضافة قسم إداري جديد: ${input.nameAr.trim()} (${input.code.trim().toUpperCase()})`,
      `Created department: ${input.nameEn.trim() || input.nameAr.trim()} (${input.code.trim().toUpperCase()})`,
      'success'
    );
    showBanner(
      isAr
        ? `تمت إضافة القسم الإداري «${input.nameAr.trim()}» بنجاح.`
        : `Department "${input.nameEn.trim() || input.nameAr.trim()}" created.`
    );
  };

  const handleUpdateDepartment = (id: string, input: DepartmentFormInput) => {
    setDepartments((prev) => updateAdminDepartment(prev, id, input));
    logAdminAction(
      input.nameAr.trim(),
      `تحديث بيانات وصلاحيات القسم: ${input.nameAr.trim()}`,
      `Updated department settings: ${input.nameEn.trim() || input.nameAr.trim()}`,
      'info'
    );
    showBanner(
      isAr ? `تم تحديث بيانات القسم «${input.nameAr.trim()}».` : `Department updated.`
    );
  };

  const handleDeleteDepartment = (id: string) => {
    const target = departments.find((d) => d.id === id);
    setDepartments((prev) => deleteAdminDepartment(prev, id));
    if (target) {
      logAdminAction(
        target.nameAr,
        `حذف القسم الإداري: ${target.nameAr} (${target.code})`,
        `Deleted department: ${target.nameEn} (${target.code})`,
        'warning'
      );
    }
    showBanner(isAr ? 'تم حذف القسم الإداري.' : 'Department deleted.');
  };

  const handleToggleDepartmentStatus = (id: string) => {
    const target = departments.find((d) => d.id === id);
    setDepartments((prev) => toggleAdminDepartmentStatus(prev, id));
    if (target) {
      const nextPaused = target.status === 'active';
      logAdminAction(
        target.nameAr,
        nextPaused ? `إيقاف القسم مؤقتاً: ${target.nameAr}` : `تفعيل القسم: ${target.nameAr}`,
        nextPaused ? `Paused department: ${target.nameEn}` : `Activated department: ${target.nameEn}`,
        nextPaused ? 'warning' : 'success'
      );
    }
  };

  const handleToggleDepartmentPermission = (
    deptId: string,
    permissionId: AdminPermissionId
  ) => {
    const target = departments.find((d) => d.id === deptId);
    setDepartments((prev) => toggleDepartmentPermission(prev, deptId, permissionId));
    if (target) {
      logAdminAction(
        target.nameAr,
        `تعديل صلاحية (${permissionId}) في قسم ${target.nameAr}`,
        `Toggled permission (${permissionId}) for ${target.nameEn}`,
        'info'
      );
    }
  };

  const handleToggleDepartmentModule = (
    deptId: string,
    moduleId: AdminPortalSectionId
  ) => {
    const target = departments.find((d) => d.id === deptId);
    setDepartments((prev) => toggleDepartmentModule(prev, deptId, moduleId));
    if (target) {
      logAdminAction(
        target.nameAr,
        `تحديث وحدة التحكم (${moduleId}) في قسم ${target.nameAr}`,
        `Toggled control module (${moduleId}) for ${target.nameEn}`,
        'info'
      );
    }
  };

  const handleApplyDepartmentAccessPreset = (
    deptId: string,
    accessLevel: DepartmentAccessLevel
  ) => {
    const target = departments.find((d) => d.id === deptId);
    setDepartments((prev) => applyDepartmentAccessPreset(prev, deptId, accessLevel));
    if (target) {
      logAdminAction(
        target.nameAr,
        `تطبيق مستوى الوصول (${accessLevel}) على قسم ${target.nameAr}`,
        `Applied ${accessLevel} access preset to ${target.nameEn}`,
        'success'
      );
      showBanner(
        isAr
          ? `تم تحديث مستوى الصلاحيات لقسم ${target.nameAr}.`
          : `Updated access preset for ${target.nameEn}.`
      );
    }
  };

  const handleAddDepartmentEmployee = (
    deptId: string,
    input: DepartmentEmployeeFormInput
  ) => {
    const target = departments.find((d) => d.id === deptId);
    const { departments: nextDepartments, created } = addEmployeeToDepartment(
      departments,
      deptId,
      input,
      {
        addedBy: isAr ? 'مسئول النظام' : 'System Administrator',
        addedByUid: firebaseUser?.uid,
      }
    );
    if (!created || !target) return;
    setDepartments(nextDepartments);
    if (firebaseUser && canWriteVerifiedProfile(firebaseUser)) {
      void createDepartmentEmployeeInFirestore(firebaseUser, created).catch(() => undefined);
    }
    logAdminAction(
      target.nameAr,
      `إضافة موظف جديد إلى ${target.nameAr}: ${created.fullName} (${created.jobTitle})`,
      `Added employee to ${target.nameEn}: ${created.fullName} (${created.jobTitle})`,
      'success'
    );
    showBanner(
      isAr
        ? `تمت إضافة الموظف «${created.fullName}» إلى قسم ${target.nameAr} بنجاح.`
        : `Employee "${created.fullName}" added to ${target.nameEn}.`
    );
  };

  const handleUpdateDepartmentEmployee = (
    deptId: string,
    employeeId: string,
    input: DepartmentEmployeeFormInput
  ) => {
    const target = departments.find((d) => d.id === deptId);
    const { departments: nextDepartments, updated } = updateDepartmentEmployee(
      departments,
      deptId,
      employeeId,
      input
    );
    if (!updated || !target) return;
    setDepartments(nextDepartments);
    if (firebaseUser && canWriteVerifiedProfile(firebaseUser)) {
      void updateDepartmentEmployeeInFirestore(firebaseUser, updated).catch(() => undefined);
    }
    logAdminAction(
      target.nameAr,
      `تحديث بيانات الموظف ${updated.fullName} في قسم ${target.nameAr}`,
      `Updated employee ${updated.fullName} in ${target.nameEn}`,
      'info'
    );
    showBanner(
      isAr
        ? `تم تحديث بيانات الموظف «${updated.fullName}».`
        : `Updated employee "${updated.fullName}".`
    );
  };

  const handleToggleDepartmentEmployeeStatus = (deptId: string, employeeId: string) => {
    const target = departments.find((d) => d.id === deptId);
    const { departments: nextDepartments, updated } = toggleDepartmentEmployeeStatus(
      departments,
      deptId,
      employeeId
    );
    if (!updated || !target) return;
    setDepartments(nextDepartments);
    if (firebaseUser && canWriteVerifiedProfile(firebaseUser)) {
      void updateDepartmentEmployeeInFirestore(firebaseUser, updated).catch(() => undefined);
    }
    logAdminAction(
      target.nameAr,
      updated.status === 'suspended'
        ? `إيقاف الموظف ${updated.fullName} في قسم ${target.nameAr}`
        : `إعادة تفعيل الموظف ${updated.fullName} في قسم ${target.nameAr}`,
      updated.status === 'suspended'
        ? `Suspended employee ${updated.fullName} in ${target.nameEn}`
        : `Activated employee ${updated.fullName} in ${target.nameEn}`,
      updated.status === 'suspended' ? 'warning' : 'success'
    );
  };

  const handleTransferDepartmentEmployee = (
    fromDeptId: string,
    toDeptId: string,
    employeeId: string
  ) => {
    const fromDept = departments.find((d) => d.id === fromDeptId);
    const toDept = departments.find((d) => d.id === toDeptId);
    const { departments: nextDepartments, transferred } = transferDepartmentEmployee(
      departments,
      fromDeptId,
      toDeptId,
      employeeId
    );
    if (!transferred || !fromDept || !toDept) return;
    setDepartments(nextDepartments);
    if (firebaseUser && canWriteVerifiedProfile(firebaseUser)) {
      void updateDepartmentEmployeeInFirestore(firebaseUser, transferred).catch(() => undefined);
    }
    logAdminAction(
      toDept.nameAr,
      `نقل الموظف ${transferred.fullName} من ${fromDept.nameAr} إلى ${toDept.nameAr}`,
      `Transferred employee ${transferred.fullName} from ${fromDept.nameEn} to ${toDept.nameEn}`,
      'info'
    );
    showBanner(
      isAr
        ? `تم نقل الموظف «${transferred.fullName}» إلى قسم ${toDept.nameAr}.`
        : `Transferred "${transferred.fullName}" to ${toDept.nameEn}.`
    );
  };

  const handleDeleteDepartmentEmployee = (deptId: string, employeeId: string) => {
    const target = departments.find((d) => d.id === deptId);
    const { departments: nextDepartments, removed } = removeEmployeeFromDepartment(
      departments,
      deptId,
      employeeId
    );
    if (!removed || !target) return;
    setDepartments(nextDepartments);
    if (firebaseUser && canWriteVerifiedProfile(firebaseUser)) {
      void deleteDepartmentEmployeeInFirestore(firebaseUser, employeeId).catch(() => undefined);
    }
    logAdminAction(
      target.nameAr,
      `حذف الموظف ${removed.fullName} من قسم ${target.nameAr}`,
      `Removed employee ${removed.fullName} from ${target.nameEn}`,
      'warning'
    );
    showBanner(
      isAr
        ? `تم حذف الموظف «${removed.fullName}» من قسم ${target.nameAr}.`
        : `Removed employee "${removed.fullName}" from ${target.nameEn}.`
    );
  };

  const handleAddDepartmentTask = (
    deptId: string,
    title: string,
    assignee: string,
    priority: 'normal' | 'high'
  ) => {
    const target = departments.find((d) => d.id === deptId);
    setDepartments((prev) =>
      addTaskToDepartment(prev, deptId, title, assignee, priority, lang)
    );
    if (target) {
      logAdminAction(
        target.nameAr,
        `إضافة مهمة تشغيلية جديدة في ${target.nameAr}: ${title}`,
        `Added task in ${target.nameEn}: ${title}`,
        'info'
      );
    }
  };

  const handleToggleDepartmentTask = (deptId: string, taskId: string) => {
    setDepartments((prev) => toggleDepartmentTask(prev, deptId, taskId));
  };

  const handleDeleteDepartmentTask = (deptId: string, taskId: string) => {
    setDepartments((prev) => deleteDepartmentTask(prev, deptId, taskId));
  };

  const handleSaveGlobalControl = (next: GlobalAppControlConfig) => {
    const clean = sanitizeGlobalAppControl(next);
    setGlobalControl(clean);
    logAdminAction(
      isAr ? 'التحكم الشامل' : 'Global Control',
      clean.maintenanceMode
        ? 'تحديث إعدادات التطبيق الشاملة (وضع الصيانة مفعّل)'
        : 'تحديث إعدادات التحكم الشامل في التطبيق',
      clean.maintenanceMode
        ? 'Updated global app control (Maintenance Mode ON)'
        : 'Updated global application control settings',
      clean.maintenanceMode ? 'warning' : 'success'
    );
    showBanner(
      isAr
        ? 'تم حفظ وتطبيق إعدادات التحكم الشامل على التطبيق فوراً.'
        : 'Global application settings applied live.'
    );
  };

  const handleAddPromoCode = (
    code: string,
    discountPercent: number,
    maxDiscountEgp: number
  ) => {
    const cleanCode = code.trim().toUpperCase();
    const record: PromoCodeRecord = {
      id: `promo-${Date.now()}`,
      code: cleanCode,
      discountPercent: Math.max(1, Math.min(80, Math.round(discountPercent))),
      maxDiscountEgp: Math.max(5, Math.round(maxDiscountEgp)),
      active: true,
      usageCount: 0,
    };
    setPromoCodes((prev) => [record, ...prev]);
    logAdminAction(
      isAr ? 'المالية والعروض' : 'Finance & Promos',
      `إنشاء كود خصم جديد: ${cleanCode} (${record.discountPercent}%)`,
      `Created promo code: ${cleanCode} (${record.discountPercent}%)`,
      'success'
    );
    showBanner(isAr ? `تم تفعيل كود الخصم ${cleanCode}.` : `Promo code ${cleanCode} activated.`);
  };

  const handleTogglePromoCode = (id: string) => {
    setPromoCodes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  };

  const handleDeletePromoCode = (id: string) => {
    setPromoCodes((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSyncFirestoreRiders = async (loadMore = false) => {
    if (syncingFirestoreRiders) return;
    setSyncingFirestoreRiders(true);
    setFirestoreSyncError(null);
    try {
      const page = await fetchRiderAccountsPageFromFirestore({
        pageSize: 20,
        cursor: loadMore ? firestoreRiderCursor : null,
      });
      setRiders((prev) => mergeFirestoreRiders(prev, page.items));
      setFirestoreRiderCursor(page.nextCursor);
      setHasMoreFirestoreRiders(page.hasMore);
      setFirestoreSyncCount((prev) => (loadMore ? prev + page.items.length : page.items.length));
      showBanner(
        isAr
          ? `تمت مزامنة ${page.items.length} حساب راكب (بحد أقصى ${page.pageSize} لكل صفحة) من Firestore.`
          : `Synced ${page.items.length} rider accounts (page limit ${page.pageSize}) from Firestore.`
      );
    } catch {
      const errMsg = isAr
        ? 'تتطلب مزامنة Firestore المباشرة تسجيل الدخول بحساب المسؤول المعتمد؛ يتم عرض سجلات الركاب المحلية حالياً.'
        : 'Live Firestore user listing requires signing in as a verified administrator; displaying local rider records.';
      setFirestoreSyncError(errMsg);
      showBanner(errMsg);
    } finally {
      setSyncingFirestoreRiders(false);
    }
  };

  const handleRateRiderOnRide = (rideId: string, rating: number) => {
    const result = rateRiderForCompletedRide(history, riders, rideId, rating);
    if (!result.updatedRider) return;
    setHistory(result.history);
    setRiders(result.riders);

    if (
      result.updatedRider.id === (profile.uid || 'rider-1') ||
      (profile.uid && result.updatedRider.uid === profile.uid)
    ) {
      setProfile((prev) => ({
        ...prev,
        riderRatingAverage: result.updatedRider!.riderRatingAverage,
        riderRatingCount: result.updatedRider!.riderRatingCount,
        riderRatingSum: result.updatedRider!.riderRatingSum,
      }));
    }

    if (result.updatedRider.uid && firebaseUser) {
      void updateRiderRatingInFirestore(result.updatedRider.uid, {
        riderRatingAverage: result.updatedRider.riderRatingAverage,
        riderRatingCount: result.updatedRider.riderRatingCount,
        riderRatingSum: result.updatedRider.riderRatingSum,
      }).catch(() => undefined);
    }

    logAdminAction(
      isAr ? 'جودة الركاب' : 'Rider Quality',
      `تحديث تقييم الراكب ${result.updatedRider.name} إلى ${rating} نجوم (المتوسط: ${result.updatedRider.riderRatingAverage.toFixed(2)})`,
      `Rated rider ${result.updatedRider.name} ${rating}/5 (Avg: ${result.updatedRider.riderRatingAverage.toFixed(2)})`,
      'success'
    );
    showBanner(
      isAr
        ? `تم تحديث تقييم الراكب ${result.updatedRider.name} (المتوسط الجديد: ${result.updatedRider.riderRatingAverage.toFixed(2)} ★).`
        : `Updated rider ${result.updatedRider.name} rating (New average: ${result.updatedRider.riderRatingAverage.toFixed(2)} ★).`
    );
  };

  const handleAddDirectRiderRating = (riderId: string, rating: number) => {
    const result = addDirectRiderTripRating(riders, history, riderId, rating);
    if (!result.updatedRider) return;
    setRiders(result.riders);

    if (
      result.updatedRider.id === (profile.uid || 'rider-1') ||
      (profile.uid && result.updatedRider.uid === profile.uid)
    ) {
      setProfile((prev) => ({
        ...prev,
        riderRatingAverage: result.updatedRider!.riderRatingAverage,
        riderRatingCount: result.updatedRider!.riderRatingCount,
        riderRatingSum: result.updatedRider!.riderRatingSum,
      }));
    }

    if (result.updatedRider.uid && firebaseUser) {
      void updateRiderRatingInFirestore(result.updatedRider.uid, {
        riderRatingAverage: result.updatedRider.riderRatingAverage,
        riderRatingCount: result.updatedRider.riderRatingCount,
        riderRatingSum: result.updatedRider.riderRatingSum,
      }).catch(() => undefined);
    }

    logAdminAction(
      isAr ? 'جودة الركاب' : 'Rider Quality',
      `تسجيل تقييم جديد (${rating} ★) للراكب ${result.updatedRider.name} — المتوسط: ${result.updatedRider.riderRatingAverage.toFixed(2)}`,
      `Logged ${rating}★ trip rating for ${result.updatedRider.name} — Avg: ${result.updatedRider.riderRatingAverage.toFixed(2)}`,
      'success'
    );
    showBanner(
      isAr
        ? `تم تسجيل تقييم (${rating} ★) للراكب ${result.updatedRider.name}. المتوسط الآن ${result.updatedRider.riderRatingAverage.toFixed(2)} ★.`
        : `Recorded ${rating}★ rating for ${result.updatedRider.name}. Average is now ${result.updatedRider.riderRatingAverage.toFixed(2)} ★.`
    );
  };

  const handleAddFollowUp = (input: SysAdminFollowUpInput) => {
    const { items, created } = createSysAdminFollowUp(followUps, input, departments, lang);
    setFollowUps(items);
    logAdminAction(
      isAr ? 'متابعة مسئول النظام' : 'System Admin Monitor',
      `تسجيل متابعة جديدة (${created.departmentCode}): ${created.title}`,
      `Logged follow-up (${created.departmentCode}): ${created.title}`,
      created.priority === 'urgent' ? 'warning' : 'info'
    );
    showBanner(
      isAr
        ? `تم تسجيل متابعة جديدة موجهة إلى ${created.departmentCode}.`
        : `Follow-up directive logged for ${created.departmentCode}.`
    );
  };

  const handleCycleFollowUpStatus = (
    id: string,
    explicitStatus?: SysAdminFollowUpStatus
  ) => {
    const existing = followUps.find((f) => f.id === id);
    const updated = cycleSysAdminFollowUpStatus(followUps, id, lang, explicitStatus);
    setFollowUps(updated);
    const nextItem = updated.find((f) => f.id === id);
    if (existing && nextItem) {
      logAdminAction(
        isAr ? 'متابعة مسئول النظام' : 'System Admin Monitor',
        `تحديث حالة المتابعة "${existing.title}" إلى ${nextItem.status}`,
        `Updated follow-up "${existing.title}" status to ${nextItem.status}`,
        nextItem.status === 'resolved' ? 'success' : 'info'
      );
    }
  };

  const handleDeleteFollowUp = (id: string) => {
    const existing = followUps.find((f) => f.id === id);
    setFollowUps((prev) => deleteSysAdminFollowUp(prev, id));
    if (existing) {
      logAdminAction(
        isAr ? 'متابعة مسئول النظام' : 'System Admin Monitor',
        `حذف متابعة مسئول النظام: ${existing.title}`,
        `Deleted system admin follow-up: ${existing.title}`,
        'warning'
      );
    }
  };

  const handleSaveCompanyInfo = (next: CompanyInfoConfig) => {
    const clean = sanitizeCompanyInfo(next);
    setCompanyInfo(clean);
    logAdminAction(
      isAr ? 'معلومات الشركة' : 'Company Information',
      `تحديث بيانات الشركة الرسمية (${clean.brandNameAr} · ${clean.commercialRegister})`,
      `Updated official company profile (${clean.brandNameEn} · ${clean.commercialRegister})`,
      'success'
    );
    showBanner(
      isAr
        ? 'تم حفظ معلومات الشركة الرسمية ومزامنتها مع التطبيق.'
        : 'Official company profile saved and synced across the app.'
    );
  };

  const handleResetDemoData = () => {
    setCaptains(INITIAL_CAPTAINS);
    setRiders(INITIAL_RIDERS);
    setHistory(INITIAL_RIDE_HISTORY);
    setTickets(INITIAL_SUPPORT_TICKETS);
    setPricing(DEFAULT_PRICING_CONFIG);
    setMarkerConfig(DEFAULT_VEHICLE_MARKER_CONFIG);
    setProfile(DEFAULT_USER_PROFILE);
    setDepartments(hydrateDepartmentsWithEmployees(INITIAL_ADMIN_DEPARTMENTS));
    setGlobalControl(DEFAULT_GLOBAL_APP_CONTROL);
    setPromoCodes(INITIAL_PROMO_CODES);
    setAuditLogs(INITIAL_ADMIN_AUDIT_LOGS);
    setFollowUps(INITIAL_SYSADMIN_FOLLOWUPS);
    setCompanyInfo(DEFAULT_COMPANY_INFO);
    setPromoCodeInput('');
    setActiveRide(null);
    showBanner(isAr ? 'تمت استعادة جميع البيانات الافتراضية.' : 'Default demo data restored.');
  };

  // Sync Firestore department employees when verified System Admin enters Admin Portal
  useEffect(() => {
    if (portal !== 'admin' || !firebaseUser || !canWriteVerifiedProfile(firebaseUser)) return;
    let active = true;
    void fetchDepartmentEmployeesPageFromFirestore(50)
      .then((remote) => {
        if (!active || remote.length === 0) return;
        setDepartments((prev) => mergeFirestoreDepartmentEmployees(prev, remote));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [portal, firebaseUser]);

  if (portal === 'admin') {
    const activeValidSession = adminSession ?? readAdminSession();

    // Route Guard: Unauthenticated access always renders isolated AdminLogin (/admin/login)
    if (!activeValidSession || adminView === 'login') {
      return (
        <AdminLogin
          onLoginSuccess={handleAdminLoginSuccess}
          onExitToApp={() => exitToRiderApp('home')}
        />
      );
    }

    // Unified Single Admin Portal (/admin/dashboard)
    const unifiedAdminContent = (
      <>
        <AdminDashboard
          session={activeValidSession}
          lang={lang}
          activeRide={activeRide}
          history={history}
          captains={captains}
          riders={riders}
          profile={profile}
          pricing={pricing}
          surgeMultiplier={globalControl.surgeMultiplier}
          riderProfileName={profile.name}
          globalControl={globalControl}
          promoCodes={promoCodes}
          departments={departments}
          auditLogs={auditLogs}
          safetyWsConnected={adminSafetyAudio.wsConnected}
          safetySessions={adminSafetyAudio.sessions}
          safetyLogs={adminSafetyAudio.logs}
          listeningRideId={adminSafetyAudio.listeningRideId}
          receivedAudioChunks={adminSafetyAudio.receivedChunks}
          adminSupportChat={adminSupportChat}
          syncingFirestoreRiders={syncingFirestoreRiders}
          firestoreSyncCount={firestoreSyncCount}
          firestoreSyncError={firestoreSyncError}
          hasMoreFirestoreRiders={hasMoreFirestoreRiders}
          onSyncFirestoreRiders={() => void handleSyncFirestoreRiders(false)}
          onLoadMoreFirestoreRiders={() => void handleSyncFirestoreRiders(true)}
          onRateRiderOnRide={handleRateRiderOnRide}
          onAddDirectRiderRating={handleAddDirectRiderRating}
          onToggleCaptainStatus={(id) => {
            handleToggleCaptainStatus(id);
            logAdminAction(
              'إدارة السائقين',
              `تغيير حالة حساب الكابتن (${id})`,
              `Toggled captain account status (${id})`,
              'info'
            );
          }}
          onSavePricingAndSurge={(nextPricing, nextSurge) => {
            setPricing(nextPricing);
            setGlobalControl((prev) => ({
              ...prev,
              surgeMultiplier: nextSurge,
            }));
            logAdminAction(
              'إعدادات التسعير',
              `تحديث التسعير ومعامل الذروة إلى ${nextSurge.toFixed(2)}x`,
              `Updated pricing & surge multiplier to ${nextSurge.toFixed(2)}x`,
              'success'
            );
          }}
          onSaveGlobalControl={handleSaveGlobalControl}
          onAddPromoCode={handleAddPromoCode}
          onTogglePromoCode={handleTogglePromoCode}
          onDeletePromoCode={handleDeletePromoCode}
          onClearAuditLogs={() => setAuditLogs([])}
          onToggleListenAudio={handleToggleListenAudio}
          onSendSafetyAlert={handleSendSafetyAlert}
          onResolveSafetySos={handleResolveSafetySos}
          onCreateDepartment={handleCreateDepartment}
          onUpdateDepartment={handleUpdateDepartment}
          onDeleteDepartment={handleDeleteDepartment}
          onToggleDepartmentStatus={handleToggleDepartmentStatus}
          onToggleDepartmentPermission={handleToggleDepartmentPermission}
          onToggleDepartmentModule={handleToggleDepartmentModule}
          onApplyDepartmentAccessPreset={handleApplyDepartmentAccessPreset}
          onAddDepartmentEmployee={handleAddDepartmentEmployee}
          onUpdateDepartmentEmployee={handleUpdateDepartmentEmployee}
          onToggleDepartmentEmployeeStatus={handleToggleDepartmentEmployeeStatus}
          onTransferDepartmentEmployee={handleTransferDepartmentEmployee}
          onDeleteDepartmentEmployee={handleDeleteDepartmentEmployee}
          onAddDepartmentTask={handleAddDepartmentTask}
          onToggleDepartmentTask={handleToggleDepartmentTask}
          onDeleteDepartmentTask={handleDeleteDepartmentTask}
          onExitToRiderApp={() => exitToRiderApp('home')}
          onLogout={handleAdminLogout}
        />
        <ToastContainer
          toasts={toasts}
          lang={lang}
          showTrackAction={false}
          onTrackRide={() => undefined}
          onDismiss={handleDismissToast}
        />
      </>
    );

    if (liveMapsReady) {
      return (
        <APIProvider
          apiKey={GOOGLE_MAPS_API_KEY}
          language={lang}
          libraries={MAPS_LIBRARIES}
          onError={() => setMapsAuthFailed(true)}
        >
          {unifiedAdminContent}
        </APIProvider>
      );
    }

    return unifiedAdminContent;
  }

  if (globalControl.maintenanceMode) {
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        data-testid="maintenance-mode-gate"
        className="min-h-screen bg-[#072F34] text-[#F2F6F4] flex items-center justify-center p-6"
      >
        <div className="max-w-lg w-full bg-[#0B3F45] border border-[#18646B] rounded-3xl p-8 flex flex-col gap-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-[#FBBF24]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#5EEAD4]">
              {isAr ? globalControl.appNameAr : globalControl.appNameEn}
            </p>
            <h1 className="text-2xl font-extrabold text-white mt-1">
              {isAr ? 'التطبيق في وضع الصيانة حالياً' : 'Service Temporarily Under Maintenance'}
            </h1>
            <p className="text-sm text-[#CBE0E0] mt-2 leading-relaxed">
              {isAr
                ? globalControl.maintenanceMessageAr
                : globalControl.maintenanceMessageEn}
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-[#072F34] border border-[#14545A] flex items-center justify-center gap-2 text-xs text-[#B8D4D5] font-mono-tabular">
            <Phone className="w-4 h-4 text-[#F5820D]" />
            <span>
              {isAr ? 'الخط الساخن للدعم:' : 'Support Hotline:'} {globalControl.supportPhone}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              data-testid="maintenance-open-admin-btn"
              onClick={openAdminPortal}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F5820D] hover:bg-[#E07308] text-[#072E33] font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isAr ? 'دخول المشرفين (الإدارة)' : 'Admin Sign-In'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'splash') {
    return (
      <SplashScreen
        onSelectLanguage={handleSelectSplashLanguage}
        onOpenAdminPortal={canAccessAdmin ? openAdminPortal : undefined}
      />
    );
  }

  if (screen === 'auth') {
    return (
      <AuthScreen
        lang={lang}
        initialMode={authInitialMode}
        onToggleLanguage={handleToggleLanguage}
        onAuthenticated={handleAuthenticated}
        onContinueAsGuest={() => setScreen('home')}
        onBackToSplash={() => setScreen('splash')}
        onOpenAdminPortal={canAccessAdmin ? openAdminPortal : undefined}
      />
    );
  }

  const showRouteOnMap =
    screen === 'new-ride' ||
    screen === 'active-ride' ||
    screen === 'captain-hub' ||
    activeRide !== null;
  const needsEmailVerification = Boolean(
    firebaseUser && !canWriteVerifiedProfile(firebaseUser)
  );

  const appShell = (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F5F7F6] text-[#0B2226] flex flex-col"
    >
      {mapsAuthFailed && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            {isAr
              ? 'تعذر تحميل خريطة Google Maps حالياً. يرجى التحقق من اتصال الشبكة أو إعدادات مفتاح API.'
              : 'Unable to load Google Maps right now. Please check your network connection or API key configuration.'}
          </span>
        </div>
      )}

      {needsEmailVerification && (
        <div
          role="status"
          className="bg-[#EAF6F5] border-b border-[#BFE3DF] text-[#072E33] px-4 py-2 text-xs text-center flex flex-wrap items-center justify-center gap-3 sticky top-0 z-40"
        >
          <span>
            {isAr
              ? 'تم إرسال رابط تفعيل إلى بريدك الإلكتروني. فعّل بريدك لحفظ بياناتك ومزامنتها سحابياً.'
              : 'A verification link was sent to your email. Verify it to sync your account to the cloud.'}
          </span>
          <button
            type="button"
            disabled={checkingVerification}
            onClick={() => void handleRefreshEmailVerification()}
            className="px-3 py-1 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white font-semibold disabled:opacity-60"
          >
            {checkingVerification
              ? isAr
                ? 'جاري التحقق...'
                : 'Checking...'
              : isAr
              ? 'تم التفعيل، حدّث الآن'
              : 'I verified, refresh'}
          </button>
        </div>
      )}

      {globalControl.announcementEnabled &&
        (isAr
          ? globalControl.announcementAr.trim()
          : globalControl.announcementEn.trim()) && (
          <div
            role="status"
            data-testid="global-announcement-banner"
            className="bg-[#0F172A] text-white border-b border-slate-800 px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 text-center"
          >
            <Megaphone className="w-4 h-4 text-[#FBBF24] shrink-0" />
            <span>
              {isAr ? globalControl.announcementAr : globalControl.announcementEn}
            </span>
          </div>
        )}

      <div className="flex-1 flex flex-col lg:flex-row min-w-0">
      {/* Navigation Sidebar / Mobile Drawer */}
      <AppSidebar
        lang={lang}
        activeScreen={screen}
        profile={profile}
        mobileOpen={mobileMenuOpen}
        hasActiveRide={activeRide !== null}
        isAuthenticated={firebaseUser !== null}
        canAccessAdmin={canAccessAdmin}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={(next) => {
          if (next === 'admin') {
            if (canAccessAdmin) openAdminPortal();
          } else {
            setScreen(next);
          }
        }}
        onOpenAdminPortal={canAccessAdmin ? openAdminPortal : undefined}
        onToggleLanguage={handleToggleLanguage}
        onOpenAuth={(nextMode) => {
          setAuthInitialMode(nextMode);
          setScreen('auth');
        }}
        onLogout={() => {
          void handleSignOut();
        }}
        supportUnreadCount={supportChat.unreadCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar (<= 56px + safe-area-inset-top) */}
        <header className="lg:hidden sticky top-0 z-30 min-h-14 safe-top bg-[#072F34] text-white px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={isAr ? 'فتح القائمة' : 'Open menu'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#0D464C]"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setScreen('home')}
            aria-label="Tawseela"
          >
            <TawseelaLogo size="sm" />
          </button>

          <button
            type="button"
            onClick={() => setScreen('profile')}
            aria-label={isAr ? 'الملف الشخصي' : 'Profile'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#0D464C]"
          >
            <User className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 lg:pb-8">
          {bannerMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 px-4 py-3 rounded-2xl bg-[#072E33] text-white text-sm font-medium flex items-center justify-between"
            >
              <span>{bannerMessage}</span>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="text-xs text-[#A9CCCE] hover:text-white px-2 py-1"
              >
                {isAr ? 'إغلاق' : 'Dismiss'}
              </button>
            </div>
          )}

          {screen === 'dashboard' ? (
            <DashboardView
              lang={lang}
              profile={profile}
              history={history}
              captains={captains}
              tickets={tickets}
              activeRide={activeRide}
              onNavigate={(next) => setScreen(next)}
              onRebook={(p, d) => handleStartBooking(p, d)}
              onExportSuccess={(msg) => showBanner(msg)}
            />
          ) : screen === 'company-info' ? (
            <CompanyInfoView
              lang={lang}
              companyInfo={companyInfo}
              mode="public"
              onContactSupport={() => setScreen('support')}
              onOpenAdminEditor={canAccessAdmin ? openAdminPortal : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
              {/* Primary Interactive View Column */}
              <div className="xl:col-span-7 flex flex-col">
                {screen === 'home' && (
                  <HomeHeroView
                    lang={lang}
                    profile={profile}
                    recentRide={history[0]}
                    onStartBooking={handleStartBooking}
                  />
                )}

                {screen === 'captain-hub' && (
                  <CaptainHubView
                    lang={lang}
                    profile={profile}
                    pricing={pricing}
                    onToggleOnline={() => {
                      const nextOnline = !profile.captainOnline;
                      setProfile((prev) => ({
                        ...prev,
                        captainOnline: nextOnline,
                      }));
                      if (firebaseUser) {
                        void updateUserAccountInFirestore(
                          firebaseUser,
                          profile,
                          { captainOnline: nextOnline }
                        ).catch(() => undefined);
                      }
                    }}
                    externalStage={captainTripStage}
                    onTripStageChange={setCaptainTripStage}
                    onAcceptRequest={(reqPickup, reqDest) => {
                      setPickup(reqPickup);
                      setDestination(reqDest);
                      setPickupCoords(undefined);
                      setDestCoords(undefined);
                      setLiveRouteMetrics(null);
                      setCaptainTripStage('arriving');
                      notifyRideStatus('arriving', {
                        driverName: profile.name,
                        vehicleModel:
                          profile.vehicleModel ||
                          (isAr ? 'سيارة توصيلة' : 'Tawseela Vehicle'),
                        pickup: reqPickup,
                        destination: reqDest,
                        estimate,
                      });
                    }}
                    onCompleteCaptainTrip={(entry) => {
                      setCaptainTripStage(undefined);
                      setHistory((prev) => [entry, ...prev]);
                      notifyRideStatus('completed', {
                        driverName: entry.driverName,
                        vehicleModel:
                          profile.vehicleModel ||
                          (isAr ? 'سيارة توصيلة' : 'Tawseela Vehicle'),
                        pickup: entry.pickup,
                        destination: entry.destination,
                        estimate: {
                          etaMinutes: 0,
                          durationMinutes: 0,
                          fareAmount: entry.fareAmount,
                          currency: entry.currency,
                        },
                      });
                    }}
                  />
                )}

                {screen === 'new-ride' && (
                  <NewRideView
                    lang={lang}
                    pickup={pickup}
                    destination={destination}
                    tier={tier}
                    paymentMethod={profile.preferredPayment}
                    estimate={estimate}
                    activeCountryCode={activeCountryCode}
                    locationBiasCenter={
                      userGeo && userGeo.source !== 'global-fallback'
                        ? { lat: userGeo.lat, lng: userGeo.lng }
                        : null
                    }
                    availableGateways={availableGateways}
                    pickMode={liveMapsReady ? pickMode : null}
                    hasMapsApiKey={liveMapsReady}
                    globalControl={globalControl}
                    promoCodeInput={promoCodeInput}
                    promoDiscountAmount={promoResult.discountAmount}
                    appliedPromoCode={promoResult.matchedPromo?.code ?? null}
                    onChangeCountryCode={(code) => {
                      setActiveCountryCode(code);
                      const c = findCountryByCode(code);
                      if (c) {
                        setPickupCoords(c.defaultCenter);
                      }
                    }}
                    onChangePromoCode={setPromoCodeInput}
                    onChangePickup={(val) => {
                      setPickup(val);
                      setPickupCoords(undefined);
                      setLiveRouteMetrics(null);
                    }}
                    onChangeDestination={(val) => {
                      setDestination(val);
                      setDestCoords(undefined);
                      setLiveRouteMetrics(null);
                    }}
                    onSelectPickupPlace={(address, coords, countryCode) => {
                      setPickup(address);
                      setPickupCoords(coords);
                      if (countryCode) setActiveCountryCode(countryCode);
                      setLiveRouteMetrics(null);
                      setPickMode(null);
                    }}
                    onSelectDestinationPlace={(address, coords, countryCode) => {
                      setDestination(address);
                      setDestCoords(coords);
                      if (countryCode && activeCountryCode === 'GLOBAL') {
                        setActiveCountryCode(countryCode);
                      }
                      setLiveRouteMetrics(null);
                      setPickMode(null);
                    }}
                    onTogglePickMode={(target) => {
                      setPickMode((prev) => (prev === target ? null : target));
                    }}
                    onSwapLocations={() => {
                      const prevP = pickup;
                      const prevPCoords = pickupCoords;
                      setPickup(destination);
                      setPickupCoords(destCoords);
                      setDestination(prevP);
                      setDestCoords(prevPCoords);
                      setLiveRouteMetrics(null);
                    }}
                    onChangeTier={setTier}
                    onChangePayment={(m) =>
                      setProfile((prev) => ({ ...prev, preferredPayment: m }))
                    }
                    onConfirmRide={handleConfirmRide}
                  />
                )}

                {screen === 'active-ride' && activeRide && (
                  <ActiveRideView
                    lang={lang}
                    ride={activeRide}
                    riderName={profile.name}
                    liveTelemetry={liveRideTelemetry}
                    safetyAudio={safetyAudio}
                    onToggleAudioMute={handleToggleAudioMute}
                    onRetryMicrophone={handleRetryMicrophone}
                    onTriggerSos={handleTriggerSos}
                    onAdvanceStage={handleAdvanceRideStage}
                    onVerifyPin={handleVerifyRidePin}
                    onRateAndFinish={handleRateAndFinish}
                    onCancelRide={() => handleCancelRide('home')}
                  />
                )}

                {screen === 'profile' && (
                  <ProfileView
                    lang={lang}
                    profile={profile}
                    completedCount={
                      history.filter((h) => h.status === 'completed').length
                    }
                    onSaveProfile={(patch) => {
                      setProfile((prev) => ({ ...prev, ...patch }));
                      if (firebaseUser) {
                        void updateUserAccountInFirestore(
                          firebaseUser,
                          profile,
                          patch
                        ).catch(() => undefined);
                      }
                    }}
                  />
                )}

                {screen === 'payment' && (
                  <PaymentView
                    lang={lang}
                    profile={profile}
                    onSelectPayment={(method) => {
                      setProfile((prev) => ({ ...prev, preferredPayment: method }));
                      if (firebaseUser) {
                        void updateUserAccountInFirestore(
                          firebaseUser,
                          profile,
                          { preferredPayment: method }
                        ).catch(() => undefined);
                      }
                    }}
                    onTopUpWallet={(amt) => {
                      const nextBal = topUpWalletBalance(
                        profile.walletBalance,
                        amt
                      );
                      setProfile((prev) => ({
                        ...prev,
                        walletBalance: nextBal,
                      }));
                      if (firebaseUser) {
                        void updateUserAccountInFirestore(
                          firebaseUser,
                          profile,
                          { walletBalance: nextBal }
                        ).catch(() => undefined);
                      }
                      showBanner(
                        isAr
                          ? `تم شحن ${formatCurrency(amt, activeCountryConfig?.currency ?? 'USD', lang)} في محفظة توصيلة`
                          : `Added ${formatCurrency(amt, activeCountryConfig?.currency ?? 'USD', lang)} to Tawseela Wallet`
                      );
                    }}
                  />
                )}

                {screen === 'history' && (
                  <RideHistoryView
                    lang={lang}
                    history={history}
                    onRebook={(p, d) => handleStartBooking(p, d)}
                  />
                )}

                {screen === 'support' && (
                  <SupportView
                    lang={lang}
                    tickets={tickets}
                    supportChat={supportChat}
                    supportPhone={globalControl.supportPhone}
                    userRole={profile.role}
                    activeRideId={activeRide?.id}
                    onSubmitTicket={(topic, message) => {
                      setTickets((prev) => [
                        {
                          id: `tkt-${Date.now()}`,
                          topic,
                          message,
                          createdAt: isAr ? 'الآن' : 'Just now',
                          status: 'open',
                          userName: profile.name,
                        },
                        ...prev,
                      ]);
                      showBanner(
                        isAr
                          ? 'تم إرسال طلب الدعم بنجاح'
                          : 'Support request submitted'
                      );
                    }}
                  />
                )}
              </div>

              {/* Interactive Google Maps & Route View Column */}
              <div className="xl:col-span-5 flex flex-col">
                <ErrorBoundary
                  variant="section"
                  title={isAr ? 'تعذر عرض الخريطة مؤقتاً' : 'Map temporarily unavailable'}
                  description={
                    isAr
                      ? 'يمكنك إعادة المحاولة الآن دون فقدان بيانات رحلتك الحالية.'
                      : 'Retry safely without losing your current trip details.'
                  }
                  resetKey={screen}
                >
                  <GoogleRouteMap
                    pickup={activeRide ? activeRide.pickup : pickup}
                    destination={activeRide ? activeRide.destination : destination}
                    pickupCoords={
                      activeRide
                        ? activeRide.pickup === pickup
                          ? pickupCoords
                          : undefined
                        : pickupCoords
                    }
                    destCoords={
                      activeRide
                        ? activeRide.destination === destination
                          ? destCoords
                          : undefined
                        : destCoords
                    }
                    userCenter={
                      userGeo && userGeo.source !== 'global-fallback'
                        ? { lat: userGeo.lat, lng: userGeo.lng }
                        : findCountryByCode(activeCountryCode)?.defaultCenter ?? null
                    }
                    userZoom={userGeo?.zoom}
                    hasActiveRoute={showRouteOnMap}
                    stage={
                      activeRide?.stage ??
                      (screen === 'captain-hub' ? captainTripStage : undefined)
                    }
                    rideId={activeRide?.id}
                    estimate={activeRide ? activeRide.estimate : estimate}
                    activeTier={activeRide ? activeRide.tier : tier}
                    markerConfig={markerConfig}
                    isAr={isAr}
                    captains={captains}
                    pickMode={screen === 'new-ride' && liveMapsReady ? pickMode : null}
                    hasApiKey={liveMapsReady}
                    onPickLocation={handlePickLocationOnMap}
                    onRouteComputed={handleRouteComputed}
                    onTelemetryChange={handleMapTelemetryChange}
                    onDriverArrived={handleMapDriverArrived}
                    onTripReachedDestination={handleMapTripReachedDestination}
                  />
                </ErrorBoundary>
              </div>
            </div>
          )}
        </main>

        {/* Compact Mobile Bottom Navigation (<= 56px + safe-area-inset-bottom) */}
        <nav
          aria-label={isAr ? 'التنقل السفلي' : 'Mobile Navigation'}
          className={`lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-14 safe-bottom bg-white/95 backdrop-blur-md border-t border-[#DCE5E3] grid ${
            canAccessAdmin ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {(
            [
              { id: 'home' as const, label: isAr ? 'الرئيسية' : 'Home', icon: Home },
              {
                id: 'dashboard' as const,
                label: isAr ? 'المؤشرات' : 'Dashboard',
                icon: LayoutDashboard,
              },
              {
                id: activeRide ? ('active-ride' as const) : ('new-ride' as const),
                label: isAr ? 'رحلة' : 'Ride',
                icon: Car,
              },
              {
                id: 'profile' as const,
                label: isAr ? 'حسابي' : 'Profile',
                icon: User,
              },
              ...(canAccessAdmin
                ? [
                    {
                      id: 'admin' as const,
                      label: isAr ? 'الإدارة' : 'Admin',
                      icon: ShieldCheck,
                    },
                  ]
                : []),
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'admin') {
                    openAdminPortal();
                  } else {
                    setScreen(tab.id);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                  active ? 'text-[#0E6B6D]' : 'text-[#678285]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    active ? 'text-[#F5820D]' : 'text-[#678285]'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      </div>

      {/* Real-time Ride Status Toast Notifications */}
      <ToastContainer
        toasts={toasts}
        lang={lang}
        showTrackAction={activeRide !== null && screen !== 'active-ride'}
        onTrackRide={() => setScreen('active-ride')}
        onDismiss={handleDismissToast}
      />

      {/* Floating Live Customer Support Chat Widget */}
      <LiveSupportChatWidget
        lang={lang}
        chat={supportChat}
        supportPhone={globalControl.supportPhone}
        hidden={screen === 'support' || screen === 'admin'}
      />

      {/* Offline PWA connectivity banner */}
      <OfflineIndicator lang={lang} />
    </div>
  );

  if (liveMapsReady) {
    return (
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language={lang}
        libraries={MAPS_LIBRARIES}
        onError={() => setMapsAuthFailed(true)}
      >
        {appShell}
      </APIProvider>
    );
  }

  return appShell;
}
