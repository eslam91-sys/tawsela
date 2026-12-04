import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Banknote,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Globe,
  Headphones,
  LogOut,
  MapPin,
  Menu,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Star,
  TrendingUp,
  Trophy,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  ActiveRide,
  AdminAuditEntry,
  AdminDepartment,
  AdminPermissionId,
  AdminPortalSectionId,
  CaptainRecord,
  DepartmentAccessLevel,
  GlobalAppControlConfig,
  PricingConfig,
  PromoCodeRecord,
  RideHistoryItem,
  RiderAccountRecord,
  SafetyAudioEventLog,
  SafetyAudioSession,
  StudioLanguage,
  UserProfile,
} from '../../types/tawseela.ts';
import type { DepartmentFormInput } from '../../utils/tawseela.ts';
import type { DepartmentEmployeeFormInput } from '../../utils/departmentEmployees.ts';
import {
  buildAdminLiveRideRows,
  buildOrdersChartSeries,
  computeAdminDashboardKpis,
  computeAverageRiderRating,
  countVerifiedDrivers,
  filterAdminRides,
  formatKwd,
  mapKwdFormToPricingConfig,
  mapPricingConfigToKwdForm,
  validateAdminPricingForm,
  type AdminAuthSession,
  type AdminDashboardTab,
  type AdminPricingFormState,
  type AdminRideStatusFilter,
} from '../../utils/adminAuth.ts';
import { AdminSidebar } from './AdminSidebar.tsx';
import { LiveFleetMap } from './LiveFleetMap.tsx';
import { EgyptianPaymentsManager } from './EgyptianPaymentsManager.tsx';
import { PromosAndQuestsManager } from './PromosAndQuestsManager.tsx';
import { DisputesAndSupportManager } from './DisputesAndSupportManager.tsx';
import { NotificationsAndUpdatesCenter } from './NotificationsAndUpdatesCenter.tsx';
import { AdminKycAndSosPanel } from './AdminKycAndSosPanel.tsx';
import { AdminCaptainLeaderboardPanel } from './AdminCaptainLeaderboardPanel.tsx';
import { AdminRiderRatingsPanel } from './AdminRiderRatingsPanel.tsx';
import { SafetyAudioAdminPanel } from './SafetyAudioAdminPanel.tsx';
import { AdminLiveSupportPanel } from './AdminLiveSupportPanel.tsx';
import { AdminGlobalControlPanel } from './AdminGlobalControlPanel.tsx';
import { AdminAuditLogPanel } from './AdminAuditLogPanel.tsx';
import { AdminDepartmentsPanel } from './AdminDepartmentsPanel.tsx';
import { AdminPermissionsPanel } from './AdminPermissionsPanel.tsx';
import { ErrorBoundary } from '../app/ErrorBoundary.tsx';
import { Can } from '../../config/permissions.ts';
import { pricingApi } from '../../services/api.ts';
import {
  platformApi,
  type CountryServiceConfigDto,
} from '../../services/platformApi.ts';
import { downloadRideInvoicePdf } from '../../utils/rideInvoicePdf.ts';
import type { AdminSupportChatApi } from '../../hooks/useSupportChat.ts';
import { formatCurrency } from '../../i18n/index.ts';

export interface AdminDashboardProps {
  session: AdminAuthSession;
  lang?: StudioLanguage;
  activeRide: ActiveRide | null;
  history: RideHistoryItem[];
  captains: CaptainRecord[];
  riders: RiderAccountRecord[];
  profile?: UserProfile;
  pricing: PricingConfig;
  surgeMultiplier: number;
  riderProfileName: string;
  // Global control & governance
  globalControl?: GlobalAppControlConfig;
  promoCodes?: PromoCodeRecord[];
  departments?: AdminDepartment[];
  auditLogs?: AdminAuditEntry[];
  // Safety audio live monitor
  safetyWsConnected?: boolean;
  safetySessions?: SafetyAudioSession[];
  safetyLogs?: SafetyAudioEventLog[];
  listeningRideId?: string | null;
  receivedAudioChunks?: number;
  // Support live chat
  adminSupportChat?: AdminSupportChatApi;
  // Firestore riders sync
  syncingFirestoreRiders?: boolean;
  firestoreSyncCount?: number;
  firestoreSyncError?: string | null;
  hasMoreFirestoreRiders?: boolean;
  onSyncFirestoreRiders?: () => void;
  onLoadMoreFirestoreRiders?: () => void;
  onRateRiderOnRide?: (rideId: string, rating: number) => void;
  onAddDirectRiderRating?: (riderId: string, rating: number) => void;
  // Actions
  onToggleCaptainStatus: (captainId: string) => void;
  onSavePricingAndSurge: (nextPricing: PricingConfig, nextSurgeMultiplier: number) => void;
  onSaveGlobalControl?: (next: GlobalAppControlConfig) => void;
  onAddPromoCode?: (code: string, discountPercent: number, maxDiscountEgp: number) => void;
  onTogglePromoCode?: (id: string) => void;
  onDeletePromoCode?: (id: string) => void;
  onClearAuditLogs?: () => void;
  onToggleListenAudio?: (rideId: string) => void;
  onSendSafetyAlert?: (
    rideId: string,
    severity: 'checkin' | 'warning',
    customMessage?: string
  ) => void;
  onResolveSafetySos?: (rideId: string) => void;
  // Departments & Permissions
  onCreateDepartment?: (input: DepartmentFormInput) => void;
  onUpdateDepartment?: (id: string, input: DepartmentFormInput) => void;
  onDeleteDepartment?: (id: string) => void;
  onToggleDepartmentStatus?: (id: string) => void;
  onToggleDepartmentPermission?: (deptId: string, permissionId: AdminPermissionId) => void;
  onToggleDepartmentModule?: (deptId: string, moduleId: AdminPortalSectionId) => void;
  onApplyDepartmentAccessPreset?: (deptId: string, accessLevel: DepartmentAccessLevel) => void;
  onAddDepartmentEmployee?: (deptId: string, input: DepartmentEmployeeFormInput) => void;
  onUpdateDepartmentEmployee?: (
    deptId: string,
    employeeId: string,
    input: DepartmentEmployeeFormInput
  ) => void;
  onToggleDepartmentEmployeeStatus?: (deptId: string, employeeId: string) => void;
  onTransferDepartmentEmployee?: (
    fromDeptId: string,
    toDeptId: string,
    employeeId: string
  ) => void;
  onDeleteDepartmentEmployee?: (deptId: string, employeeId: string) => void;
  onAddDepartmentTask?: (
    deptId: string,
    title: string,
    assignee: string,
    priority: 'normal' | 'high'
  ) => void;
  onToggleDepartmentTask?: (deptId: string, taskId: string) => void;
  onDeleteDepartmentTask?: (deptId: string, taskId: string) => void;
  onExitToRiderApp: () => void;
  onLogout: () => void;
}

const TAB_TITLES: Record<AdminDashboardTab, { title: string; subtitle: string }> = {
  'live-ops': {
    title: 'العمليات الحية ومؤشرات الأداء',
    subtitle: 'المؤشرات اللحظية، خريطة الأسطول المباشرة (WS)، وصحة المنظومة في مكان واحد',
  },
  'drivers-kyc': {
    title: 'السائقون ووثائق التحقق (KYC)',
    subtitle: 'مراجعة واعتماد أو رفض وثائق الكباتن، إدارة حالة الحسابات، ولوحة المتصدرين',
  },
  'riders-trips': {
    title: 'الركاب والرحلات والفواتير',
    subtitle: 'متابعة الرحلات الجارية والتاريخية، تنزيل فواتير PDF، تقييمات الركاب، والمدفوعات',
  },
  'pricing-zones': {
    title: 'التسعير والمناطق والخصومات',
    subtitle: 'التحكم بالتعرفة ومعامل الذروة (Surge)، إعدادات الدول والعملات، وأكواد الخصم',
  },
  'safety-support': {
    title: 'الأمان والدعم وإعدادات النظام',
    subtitle: 'بلاغات طوارئ SOS، البث الصوتي الآمن، الدعم المباشر، النزاعات، والإعدادات الشاملة',
  },
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  lang = 'ar',
  activeRide,
  history,
  captains,
  riders,
  profile,
  pricing,
  surgeMultiplier,
  riderProfileName,
  globalControl,
  promoCodes = [],
  departments = [],
  auditLogs = [],
  safetyWsConnected = false,
  safetySessions = [],
  safetyLogs = [],
  listeningRideId = null,
  receivedAudioChunks = 0,
  adminSupportChat,
  syncingFirestoreRiders = false,
  firestoreSyncCount = 0,
  firestoreSyncError = null,
  hasMoreFirestoreRiders = false,
  onSyncFirestoreRiders,
  onLoadMoreFirestoreRiders,
  onRateRiderOnRide,
  onAddDirectRiderRating,
  onToggleCaptainStatus,
  onSavePricingAndSurge,
  onSaveGlobalControl,
  onAddPromoCode,
  onTogglePromoCode,
  onDeletePromoCode,
  onClearAuditLogs,
  onToggleListenAudio,
  onSendSafetyAlert,
  onResolveSafetySos,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onToggleDepartmentStatus,
  onToggleDepartmentPermission,
  onToggleDepartmentModule,
  onApplyDepartmentAccessPreset,
  onAddDepartmentEmployee,
  onUpdateDepartmentEmployee,
  onToggleDepartmentEmployeeStatus,
  onTransferDepartmentEmployee,
  onDeleteDepartmentEmployee,
  onAddDepartmentTask,
  onToggleDepartmentTask,
  onDeleteDepartmentTask,
  onExitToRiderApp,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>('live-ops');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Sub-tabs per unified section
  const [liveOpsSubTab, setLiveOpsSubTab] = useState<'overview' | 'fleet-map' | 'health'>(
    'overview'
  );
  const [driversSubTab, setDriversSubTab] = useState<'kyc' | 'directory' | 'leaderboard'>(
    'kyc'
  );
  const [ridersSubTab, setRidersSubTab] = useState<'rides' | 'riders' | 'payments'>(
    'rides'
  );
  const [pricingSubTab, setPricingSubTab] = useState<'tariff' | 'zones' | 'promos'>(
    'tariff'
  );
  const [safetySubTab, setSafetySubTab] = useState<
    'sos' | 'support' | 'system' | 'governance'
  >('sos');

  // Shared SOS open badge count
  const [openSosCount, setOpenSosCount] = useState<number>(0);

  // Overview chart state
  const [chartTimeframe, setChartTimeframe] = useState<'today' | '7d'>('today');
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);

  // Live rides filter state
  const [rideStatusFilter, setRideStatusFilter] =
    useState<AdminRideStatusFilter>('all');
  const [rideSearch, setRideSearch] = useState('');
  const [invoiceNotice, setInvoiceNotice] = useState<string | null>(null);

  // Drivers directory search & guarded toggle
  const [directorySearch, setDirectorySearch] = useState('');
  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);
  const toggleLockRef = useRef<string | null>(null);

  // Pricing & Surge form state
  const [pricingForm, setPricingForm] = useState<AdminPricingFormState>(() =>
    mapPricingConfigToKwdForm(pricing, surgeMultiplier)
  );
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingSavedAt, setPricingSavedAt] = useState<string | null>(null);
  const [isSavingPricing, setIsSavingPricing] = useState(false);
  const pricingLockRef = useRef(false);

  // Dynamic global country configs (service_zones / country_configs)
  const [countryConfigs, setCountryConfigs] = useState<CountryServiceConfigDto[]>([]);
  const [loadingZones, setLoadingZones] = useState(false);

  // Selected department for governance sub-tab
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [governanceSubView, setGovernanceSubView] = useState<
    'departments' | 'permissions' | 'audit'
  >('departments');

  const loadCountryZones = async () => {
    setLoadingZones(true);
    const res = await platformApi.listCountryConfigs();
    if (res.ok) {
      setCountryConfigs(res.data.configs);
    }
    setLoadingZones(false);
  };

  useEffect(() => {
    void platformApi.listAdminSos().then((res) => {
      if (res.ok) {
        setOpenSosCount(res.data.alerts.filter((a) => a.status === 'open').length);
      }
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'pricing-zones' && pricingSubTab === 'zones' && countryConfigs.length === 0) {
      void loadCountryZones();
    }
  }, [activeTab, pricingSubTab, countryConfigs.length]);

  // Derived data (memoized, deterministic, bounded)
  const allRideRows = useMemo(
    () => buildAdminLiveRideRows(activeRide, history, riderProfileName),
    [activeRide, history, riderProfileName]
  );

  const kpis = useMemo(
    () => computeAdminDashboardKpis(allRideRows, captains),
    [allRideRows, captains]
  );

  const filteredRides = useMemo(
    () => filterAdminRides(allRideRows, rideStatusFilter, rideSearch, 30),
    [allRideRows, rideStatusFilter, rideSearch]
  );

  const chartSeries = useMemo(
    () => buildOrdersChartSeries(chartTimeframe, kpis.totalRidesToday),
    [chartTimeframe, kpis.totalRidesToday]
  );

  const filteredCaptains = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return captains
      .filter((c) => {
        if (!q) return true;
        return (
          c.nameAr.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q) ||
          c.vehicleAr.toLowerCase().includes(q) ||
          c.plate.toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [captains, directorySearch]);

  const verifiedDriversCount = useMemo(
    () => countVerifiedDrivers(captains),
    [captains]
  );
  const avgRiderRating = useMemo(() => computeAverageRiderRating(riders), [riders]);

  const activeSafetySosCount = useMemo(
    () => safetySessions.filter((s) => s.alertLevel === 'sos').length + openSosCount,
    [safetySessions, openSosCount]
  );

  const handleGuardedToggleCaptain = (captainId: string) => {
    if (toggleLockRef.current === captainId) return;
    toggleLockRef.current = captainId;
    setPendingToggleId(captainId);
    onToggleCaptainStatus(captainId);
    window.setTimeout(() => {
      toggleLockRef.current = null;
      setPendingToggleId(null);
    }, 400);
  };

  const handleSavePricingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pricingLockRef.current) return;
    setPricingError(null);

    const check = validateAdminPricingForm(pricingForm);
    if (!check.valid) {
      setPricingError(check.errorAr ?? 'يرجى التحقق من القيم المدخلة.');
      return;
    }

    pricingLockRef.current = true;
    setIsSavingPricing(true);

    const nextConfig = mapKwdFormToPricingConfig(pricingForm, pricing);
    onSavePricingAndSurge(nextConfig, pricingForm.surgeMultiplier);
    void pricingApi.savePricing(nextConfig, pricingForm.surgeMultiplier);
    void platformApi.savePricing(nextConfig, pricingForm.surgeMultiplier);

    const nowLabel = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setPricingSavedAt(nowLabel);

    window.setTimeout(() => {
      pricingLockRef.current = false;
      setIsSavingPricing(false);
    }, 450);
  };

  const handleDownloadRidePdf = (rideId: string, code: string) => {
    const matchedActive = activeRide && activeRide.id === rideId ? activeRide : null;
    const matchedHistory = history.find((h) => h.id === rideId) ?? null;
    const row = allRideRows.find((r) => r.id === rideId);
    const target: ActiveRide | RideHistoryItem =
      matchedActive ??
      matchedHistory ?? {
        id: rideId,
        code,
        countryCode: 'GLOBAL',
        pickup: row?.pickup ?? 'Pickup',
        destination: row?.destination ?? 'Destination',
        fareAmount: row?.costKwd ?? 0,
        currency: 'USD',
        distanceKm: row?.distanceKm ?? 5,
        distanceUnit: 'km',
        tier: 'standard',
        paymentMethod: 'card',
        driverName: row?.driverName ?? 'Captain',
        riderName: row?.riderName ?? riderProfileName,
        timestamp: row?.timestamp ?? '',
        createdAtUtc: new Date().toISOString(),
        status: 'completed',
      };
    const resolvedRider =
      'riderName' in target && target.riderName ? target.riderName : riderProfileName;
    const file = downloadRideInvoicePdf(target, lang, resolvedRider);
    setInvoiceNotice(`تم تنزيل الفاتورة: ${file}`);
    window.setTimeout(() => setInvoiceNotice(null), 3500);
  };

  // Chart SVG math
  const chartMaxOrders = Math.max(10, ...chartSeries.map((pt) => pt.orders));
  const chartWidth = 760;
  const chartHeight = 230;
  const padX = 36;
  const padTop = 20;
  const padBottom = 34;
  const innerW = chartWidth - padX * 2;
  const innerH = chartHeight - padTop - padBottom;

  const chartPoints = chartSeries.map((item, idx) => {
    const x =
      chartSeries.length > 1
        ? padX + (idx / (chartSeries.length - 1)) * innerW
        : padX + innerW / 2;
    const y = padTop + innerH - (item.orders / chartMaxOrders) * innerH;
    return { ...item, x, y };
  });

  const linePathD = chartPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPathD =
    chartPoints.length > 0
      ? `${linePathD} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(
          padTop + innerH
        ).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const activeChartPoint =
    hoveredChartIdx !== null && chartPoints[hoveredChartIdx]
      ? chartPoints[hoveredChartIdx]
      : chartPoints[chartPoints.length - 1];

  const renderRideStatusLabel = (status: 'in-progress' | 'completed' | 'cancelled') => {
    if (status === 'in-progress') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>قيد التنفيذ</span>
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>مكتملة</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>ملغاة</span>
      </span>
    );
  };

  const tabMeta = TAB_TITLES[activeTab];

  return (
    <div
      dir="rtl"
      data-testid="admin-dashboard-screen"
      className="min-h-screen w-full bg-zinc-950 text-zinc-100 flex"
    >
      {/* Unified Right RTL Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        adminRole={session.role}
        liveRidesCount={kpis.inProgressCount}
        activeDriversCount={kpis.activeDriversCount}
        openSosCount={activeSafetySosCount}
        mobileOpen={mobileSidebarOpen}
        onSelectTab={setActiveTab}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onExitToRiderApp={onExitToRiderApp}
      />

      {/* Full-Width Desktop Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-zinc-950/92 backdrop-blur-md border-b border-zinc-800 px-5 lg:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 whitespace-nowrap hidden sm:inline">
                إدارة توصيلة الموحدة
              </span>
              <span aria-hidden="true" className="text-zinc-700 hidden sm:inline">
                /
              </span>
              <span className="font-bold text-zinc-100 truncate">{tabMeta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200" data-testid="admin-header-name">
                {session.name}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono-tabular text-emerald-400">
                {session.role}
              </span>
            </div>

            <button
              type="button"
              data-testid="admin-logout-btn"
              onClick={onLogout}
              className="min-h-[38px] px-3.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-red-500/10 hover:border-red-500/40 hover:text-red-300 text-xs font-semibold text-zinc-200 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 lg:px-8 py-7 space-y-6">
          {/* Page Header */}
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-zinc-50 tracking-tight">
              {tabMeta.title}
            </h1>
            <p className="text-sm text-zinc-400">{tabMeta.subtitle}</p>
          </div>

          {/* ================================================================= */}
          {/* SECTION 1: LIVE OPERATIONS (العمليات الحية)                       */}
          {/* ================================================================= */}
          {activeTab === 'live-ops' && (
            <div className="space-y-6" data-testid="admin-tab-live-ops">
              {/* Sub-navigation */}
              <div
                role="tablist"
                aria-label="أقسام العمليات الحية"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
              >
                {(
                  [
                    { id: 'overview', label: 'نظرة عامة ومؤشرات KPIs', icon: Activity },
                    { id: 'fleet-map', label: 'خريطة الأسطول المباشرة (WS)', icon: MapPin },
                    { id: 'health', label: 'مراقب صحة النظام', icon: Radio },
                  ] as const
                ).map((sub) => {
                  const Icon = sub.icon;
                  const active = liveOpsSubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      data-testid={`live-ops-sub-${sub.id}`}
                      aria-selected={active}
                      onClick={() => setLiveOpsSubTab(sub.id)}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>

              {liveOpsSubTab === 'overview' && (
                <div className="space-y-7">
                  {/* 4 KPI Cards */}
                  <section
                    aria-label="المؤشرات الرئيسية"
                    className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
                  >
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-zinc-400">
                        <span className="text-xs font-semibold">إجمالي الرحلات اليوم</span>
                        <Car className="w-4 h-4 text-zinc-500" />
                      </div>
                      <div className="space-y-1">
                        <p
                          data-testid="kpi-total-rides"
                          className="text-3xl font-bold font-mono-tabular text-zinc-50"
                        >
                          {kpis.totalRidesToday}
                        </p>
                        <p className="text-xs text-zinc-400">
                          <span className="font-mono-tabular text-amber-400 font-semibold">
                            {kpis.inProgressCount}
                          </span>{' '}
                          قيد التنفيذ الآن ·{' '}
                          <span className="font-mono-tabular text-emerald-400 font-semibold">
                            {kpis.completedCount}
                          </span>{' '}
                          مكتملة
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-zinc-400">
                        <span className="text-xs font-semibold">السائقون النشطون</span>
                        <Users className="w-4 h-4 text-zinc-500" />
                      </div>
                      <div className="space-y-1">
                        <p
                          data-testid="kpi-active-drivers"
                          dir="ltr"
                          className="text-3xl font-bold font-mono-tabular text-zinc-50 inline-block"
                        >
                          {kpis.activeDriversCount}
                          <span className="text-base font-normal text-zinc-500">
                            {' '}
                            / {kpis.totalDriversCount}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-400">
                          <span className="font-mono-tabular text-emerald-400 font-semibold">
                            {verifiedDriversCount}
                          </span>{' '}
                          سائق موثّق بتقييم فوق 4.5 ★
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-zinc-400">
                        <span className="text-xs font-semibold">الإيرادات اليومية</span>
                        <Banknote className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="space-y-1">
                        <p
                          dir="ltr"
                          data-testid="kpi-revenue-kwd"
                          className="text-3xl font-bold font-mono-tabular text-emerald-400 text-right"
                        >
                          {formatKwd(kpis.revenueKwd)}
                        </p>
                        <p className="text-xs text-zinc-400">
                          معامل الذروة الحالي{' '}
                          <span
                            dir="ltr"
                            className="font-mono-tabular text-amber-400 font-semibold"
                          >
                            {pricingForm.surgeMultiplier.toFixed(2)}x
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-zinc-400">
                        <span className="text-xs font-semibold">نسبة إتمام الطلبات</span>
                        <Activity className="w-4 h-4 text-zinc-500" />
                      </div>
                      <div className="space-y-1">
                        <p
                          data-testid="kpi-completion-rate"
                          className="text-3xl font-bold font-mono-tabular text-zinc-50"
                        >
                          {kpis.completionRatePercent}%
                        </p>
                        <p className="text-xs text-zinc-400">
                          ملغاة:{' '}
                          <span className="font-mono-tabular text-red-400 font-semibold">
                            {kpis.cancelledCount}
                          </span>{' '}
                          · متوسط تقييم العملاء{' '}
                          <span className="font-mono-tabular text-zinc-200 font-semibold">
                            {avgRiderRating}
                          </span>
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Orders Movement Interactive SVG Chart */}
                  <section
                    aria-label="رسم بياني لحركة الطلبات"
                    className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          <h2 className="text-base font-bold text-zinc-100">
                            حركة الطلبات والإيرادات
                          </h2>
                        </div>
                        {activeChartPoint && (
                          <p className="text-xs text-zinc-400">
                            الفترة:{' '}
                            <span className="text-zinc-200 font-semibold">
                              {activeChartPoint.label}
                            </span>{' '}
                            ·{' '}
                            <span className="font-mono-tabular text-emerald-400 font-semibold">
                              {activeChartPoint.orders}
                            </span>{' '}
                            طلب ·{' '}
                            <span
                              dir="ltr"
                              className="font-mono-tabular text-zinc-200 font-semibold"
                            >
                              {formatKwd(activeChartPoint.revenueKwd)}
                            </span>
                          </p>
                        )}
                      </div>

                      <div
                        role="tablist"
                        aria-label="الفترة الزمنية للرسم البياني"
                        className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-950 border border-zinc-800"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={chartTimeframe === 'today'}
                          onClick={() => {
                            setChartTimeframe('today');
                            setHoveredChartIdx(null);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            chartTimeframe === 'today'
                              ? 'bg-zinc-800 text-zinc-50'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          اليوم (بالساعة)
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={chartTimeframe === '7d'}
                          onClick={() => {
                            setChartTimeframe('7d');
                            setHoveredChartIdx(null);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            chartTimeframe === '7d'
                              ? 'bg-zinc-800 text-zinc-50'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          آخر 7 أيام
                        </button>
                      </div>
                    </div>

                    <div dir="ltr" className="w-full overflow-x-auto">
                      <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        className="w-full min-w-[540px] h-[230px] block"
                        role="img"
                        aria-label="مخطط حركة الطلبات في توصيلة"
                      >
                        <defs>
                          <linearGradient id="adminOrdersGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                          </linearGradient>
                        </defs>
                        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                          const y = padTop + innerH * (1 - step);
                          const tickVal = Math.round(chartMaxOrders * step);
                          return (
                            <g key={step}>
                              <line
                                x1={padX}
                                y1={y}
                                x2={chartWidth - padX}
                                y2={y}
                                stroke="#27272A"
                                strokeWidth="1"
                                strokeDasharray={step === 0 ? undefined : '4 4'}
                              />
                              <text
                                x={padX - 8}
                                y={y + 4}
                                textAnchor="end"
                                fill="#71717A"
                                fontSize="11"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {tickVal}
                              </text>
                            </g>
                          );
                        })}
                        {areaPathD && <path d={areaPathD} fill="url(#adminOrdersGrad)" />}
                        {linePathD && (
                          <path
                            d={linePathD}
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {chartPoints.map((pt, idx) => {
                          const isSelected =
                            hoveredChartIdx === idx ||
                            (hoveredChartIdx === null && idx === chartPoints.length - 1);
                          return (
                            <g
                              key={pt.label}
                              onMouseEnter={() => setHoveredChartIdx(idx)}
                              onClick={() => setHoveredChartIdx(idx)}
                              className="cursor-pointer"
                            >
                              <rect
                                x={pt.x - 28}
                                y={padTop}
                                width={56}
                                height={innerH + padBottom}
                                fill="transparent"
                              />
                              {isSelected && (
                                <line
                                  x1={pt.x}
                                  y1={pt.y}
                                  x2={pt.x}
                                  y2={padTop + innerH}
                                  stroke="#10B981"
                                  strokeOpacity="0.35"
                                  strokeDasharray="3 3"
                                />
                              )}
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isSelected ? 5.5 : 3.5}
                                fill={isSelected ? '#34D399' : '#09090B'}
                                stroke="#10B981"
                                strokeWidth="2"
                              />
                              <text
                                x={pt.x}
                                y={chartHeight - 10}
                                textAnchor="middle"
                                fill={isSelected ? '#F4F4F5' : '#71717A'}
                                fontSize="11"
                                fontWeight={isSelected ? '700' : '500'}
                              >
                                {pt.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </section>

                  {/* Quick Snapshot of Latest Live Rides */}
                  <section className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
                      <h2 className="text-sm font-bold text-zinc-100">
                        أحدث الرحلات المباشرة
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('riders-trips');
                          setRidersSubTab('rides');
                        }}
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                      >
                        عرض كافة الرحلات والفواتير
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-right">
                        <thead className="bg-zinc-950/60 border-b border-zinc-800 text-xs text-zinc-400">
                          <tr>
                            <th className="py-3 px-5 font-semibold">رقم الرحلة</th>
                            <th className="py-3 px-5 font-semibold">العميل</th>
                            <th className="py-3 px-5 font-semibold">السائق</th>
                            <th className="py-3 px-5 font-semibold">الحالة</th>
                            <th className="py-3 px-5 font-semibold text-left">التكلفة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/80">
                          {allRideRows.slice(0, 4).map((ride) => (
                            <tr
                              key={ride.id}
                              className="hover:bg-zinc-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-5 font-mono-tabular text-xs font-semibold text-zinc-200">
                                {ride.code}
                              </td>
                              <td className="py-3.5 px-5 text-zinc-200">{ride.riderName}</td>
                              <td className="py-3.5 px-5 text-zinc-300">{ride.driverName}</td>
                              <td className="py-3.5 px-5">
                                {renderRideStatusLabel(ride.status)}
                              </td>
                              <td
                                dir="ltr"
                                className="py-3.5 px-5 font-mono-tabular text-xs font-semibold text-zinc-100 text-left"
                              >
                                {formatKwd(ride.costKwd)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {liveOpsSubTab === 'fleet-map' && (
                <Can role={session.role} permission="view_live_fleet">
                  <ErrorBoundary
                    variant="section"
                    title="تعذر تحميل خريطة الأسطول المباشرة"
                    description="يمكنك إعادة المحاولة الآن دون مغادرة لوحة التحكم."
                    resetKey={`${activeTab}-${liveOpsSubTab}`}
                  >
                    <LiveFleetMap />
                  </ErrorBoundary>
                </Can>
              )}

              {liveOpsSubTab === 'health' && (
                <section
                  data-testid="admin-system-health-panel"
                  className="grid grid-cols-1 md:grid-cols-3 gap-4"
                >
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">
                        بث الصوت الآمن (WebSocket)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          safetyWsConnected
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {safetyWsConnected ? 'متصل' : 'جاهز'}
                      </span>
                    </div>
                    <p className="text-2xl font-bold font-mono-tabular text-zinc-50">
                      {safetySessions.length} جلسة
                    </p>
                    <p className="text-xs text-zinc-500">
                      بلاغات SOS النشطة: {activeSafetySosCount}
                    </p>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">
                        الأقسام والحوكمة الإدارية
                      </span>
                      <Building2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <p className="text-2xl font-bold font-mono-tabular text-zinc-50">
                      {departments.length} قسم
                    </p>
                    <p className="text-xs text-zinc-500">
                      سجل العمليات المدققة: {auditLogs.length} إجراء
                    </p>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">
                        وضع التشغيل العالمي
                      </span>
                      <Globe className="w-4 h-4 text-emerald-400" />
                    </div>
                    <p className="text-2xl font-bold text-zinc-50">
                      {globalControl?.maintenanceMode ? 'وضع الصيانة' : 'تشغيل عالمي نشط'}
                    </p>
                    <p className="text-xs text-zinc-500">
                      أكواد الخصم النشطة:{' '}
                      {promoCodes.filter((p) => p.active).length} / {promoCodes.length}
                    </p>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 2: DRIVERS & KYC (السائقون والوثائق)                      */}
          {/* ================================================================= */}
          {activeTab === 'drivers-kyc' && (
            <div className="space-y-5" data-testid="admin-tab-drivers-kyc">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="أقسام السائقين والوثائق"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
                >
                  {(
                    [
                      { id: 'kyc', label: 'وثائق التحقق (KYC)', icon: FileCheck2 },
                      {
                        id: 'directory',
                        label: `دليل السائقين (${captains.length})`,
                        icon: Users,
                      },
                      { id: 'leaderboard', label: 'قائمة المتصدرين', icon: Trophy },
                    ] as const
                  ).map((sub) => {
                    const Icon = sub.icon;
                    const active = driversSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        data-testid={`drivers-sub-${sub.id}`}
                        aria-selected={active}
                        onClick={() => setDriversSubTab(sub.id)}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>

                {driversSubTab === 'directory' && (
                  <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
                    <input
                      type="search"
                      value={directorySearch}
                      onChange={(e) => setDirectorySearch(e.target.value)}
                      placeholder="بحث باسم السائق، المركبة، أو اللوحة..."
                      className="w-full min-h-[42px] pr-10 pl-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>

              {driversSubTab === 'kyc' && <AdminKycAndSosPanel section="kyc" />}

              {driversSubTab === 'directory' && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table
                      data-testid="admin-drivers-table"
                      className="w-full text-sm text-right"
                    >
                      <thead className="bg-zinc-950/70 border-b border-zinc-800 text-xs text-zinc-400">
                        <tr>
                          <th className="py-3.5 px-5 font-semibold">السائق والمركبة</th>
                          <th className="py-3.5 px-5 font-semibold">رقم اللوحة</th>
                          <th className="py-3.5 px-5 font-semibold">التحقق</th>
                          <th className="py-3.5 px-5 font-semibold">التقييم والرحلات</th>
                          <th className="py-3.5 px-5 font-semibold">حالة الحساب</th>
                          <th className="py-3.5 px-5 font-semibold text-left">الإجراء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/80">
                        {filteredCaptains.map((cap) => {
                          const isActive = cap.status === 'active';
                          const isPending = pendingToggleId === cap.id;
                          return (
                            <tr
                              key={cap.id}
                              data-testid={`driver-row-${cap.id}`}
                              data-status={cap.status}
                              className="hover:bg-zinc-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-5">
                                <p className="font-semibold text-zinc-100">{cap.nameAr}</p>
                                <p className="text-xs text-zinc-500 mt-0.5">
                                  {cap.vehicleAr}
                                </p>
                              </td>
                              <td className="py-3.5 px-5 font-mono-tabular text-xs text-zinc-300">
                                {cap.plate}
                              </td>
                              <td className="py-3.5 px-5">
                                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                                  <ShieldCheck
                                    className={`w-3.5 h-3.5 ${
                                      cap.rating >= 4.5
                                        ? 'text-emerald-400'
                                        : 'text-amber-400'
                                    }`}
                                  />
                                  <span>
                                    {cap.rating >= 4.5 ? 'موثّق' : 'قيد المراجعة'}
                                  </span>
                                </span>
                              </td>
                              <td className="py-3.5 px-5">
                                <div className="flex items-center gap-1.5 text-xs">
                                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                  <span className="font-mono-tabular font-bold text-zinc-100">
                                    {cap.rating.toFixed(2)}
                                  </span>
                                  <span className="text-zinc-500">
                                    · {cap.completedTrips} رحلة
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-5">
                                <span
                                  className={`text-xs font-semibold ${
                                    isActive ? 'text-emerald-400' : 'text-red-400'
                                  }`}
                                >
                                  {isActive ? 'نشط' : 'موقوف'}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-left">
                                <button
                                  type="button"
                                  data-testid={`toggle-driver-${cap.id}`}
                                  disabled={isPending}
                                  onClick={() => handleGuardedToggleCaptain(cap.id)}
                                  className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                                    isActive
                                      ? 'border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                  }`}
                                >
                                  {isActive ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5" />
                                      <span>إيقاف الحساب</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />
                                      <span>تفعيل الحساب</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {driversSubTab === 'leaderboard' && (
                <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                  <AdminCaptainLeaderboardPanel
                    lang={lang}
                    captains={captains}
                    history={history}
                    onToggleCaptainStatus={handleGuardedToggleCaptain}
                    onOpenFleetManagement={() => setDriversSubTab('directory')}
                  />
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 3: RIDERS & TRIPS (الركاب والرحلات)                       */}
          {/* ================================================================= */}
          {activeTab === 'riders-trips' && (
            <div className="space-y-5" data-testid="admin-tab-riders-trips">
              <div
                role="tablist"
                aria-label="أقسام الركاب والرحلات"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
              >
                {(
                  [
                    { id: 'rides', label: `سجل الرحلات والفواتير (${allRideRows.length})` },
                    { id: 'riders', label: `الركاب والتقييمات (${riders.length})` },
                    { id: 'payments', label: 'المدفوعات والتسويات' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    data-testid={`riders-sub-${sub.id}`}
                    aria-selected={ridersSubTab === sub.id}
                    onClick={() => setRidersSubTab(sub.id)}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      ridersSubTab === sub.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {invoiceNotice && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{invoiceNotice}</span>
                </div>
              )}

              {ridersSubTab === 'rides' && (
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="تصفية الرحلات حسب الحالة"
                      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
                    >
                      {(
                        [
                          { id: 'all', label: `الكل (${allRideRows.length})` },
                          {
                            id: 'in-progress',
                            label: `قيد التنفيذ (${kpis.inProgressCount})`,
                          },
                          { id: 'completed', label: `مكتملة (${kpis.completedCount})` },
                          { id: 'cancelled', label: `ملغاة (${kpis.cancelledCount})` },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          data-testid={`rides-filter-${item.id}`}
                          aria-selected={rideStatusFilter === item.id}
                          onClick={() => setRideStatusFilter(item.id)}
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            rideStatusFilter === item.id
                              ? 'bg-emerald-600 text-white'
                              : 'text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full md:w-72">
                      <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
                      <input
                        type="search"
                        data-testid="rides-search-input"
                        value={rideSearch}
                        onChange={(e) => setRideSearch(e.target.value)}
                        placeholder="بحث برقم الرحلة، العميل، أو السائق..."
                        className="w-full min-h-[42px] pr-10 pl-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                    {filteredRides.length === 0 ? (
                      <div className="py-14 px-6 text-center space-y-3">
                        <p className="text-sm font-semibold text-zinc-200">
                          لا توجد رحلات مطابقة لمعايير التصفية الحالية
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setRideStatusFilter('all');
                            setRideSearch('');
                          }}
                          className="min-h-[38px] px-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 inline-flex items-center gap-2 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>إعادة تعيين التصفية</span>
                        </button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table
                          data-testid="admin-live-rides-table"
                          className="w-full text-sm text-right"
                        >
                          <thead className="bg-zinc-950/70 border-b border-zinc-800 text-xs text-zinc-400">
                            <tr>
                              <th className="py-3.5 px-5 font-semibold">رقم الرحلة</th>
                              <th className="py-3.5 px-5 font-semibold">العميل</th>
                              <th className="py-3.5 px-5 font-semibold">السائق</th>
                              <th className="py-3.5 px-5 font-semibold">المسار</th>
                              <th className="py-3.5 px-5 font-semibold">الحالة</th>
                              <th className="py-3.5 px-5 font-semibold">التكلفة</th>
                              <th className="py-3.5 px-5 font-semibold text-left">
                                الفاتورة
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/80">
                            {filteredRides.map((ride) => (
                              <tr
                                key={ride.id}
                                data-testid={`ride-row-${ride.code}`}
                                className="hover:bg-zinc-800/40 transition-colors"
                              >
                                <td className="py-3.5 px-5">
                                  <p className="font-mono-tabular text-xs font-bold text-zinc-100">
                                    {ride.code}
                                  </p>
                                  <p className="text-[11px] text-zinc-500 mt-0.5">
                                    {ride.timestamp}
                                  </p>
                                </td>
                                <td className="py-3.5 px-5 font-medium text-zinc-200">
                                  {ride.riderName}
                                </td>
                                <td className="py-3.5 px-5 text-zinc-300">
                                  {ride.driverName}
                                </td>
                                <td className="py-3.5 px-5 max-w-[260px]">
                                  <p className="text-xs text-zinc-200 truncate">
                                    {ride.pickup}
                                  </p>
                                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                                    ← {ride.destination} · {ride.distanceKm} كم
                                  </p>
                                </td>
                                <td className="py-3.5 px-5">
                                  {renderRideStatusLabel(ride.status)}
                                </td>
                                <td
                                  dir="ltr"
                                  className="py-3.5 px-5 font-mono-tabular text-xs font-bold text-zinc-100 text-right"
                                >
                                  {formatKwd(ride.costKwd)}
                                </td>
                                <td className="py-3.5 px-5 text-left">
                                  <button
                                    type="button"
                                    data-testid={`ride-invoice-btn-${ride.code}`}
                                    onClick={() =>
                                      handleDownloadRidePdf(ride.id, ride.code)
                                    }
                                    className="min-h-[32px] px-3 rounded-lg bg-zinc-950 border border-zinc-700 hover:border-emerald-500/60 hover:text-emerald-300 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>PDF</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {ridersSubTab === 'riders' &&
                (profile && onRateRiderOnRide && onAddDirectRiderRating ? (
                  <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                    <AdminRiderRatingsPanel
                      lang={lang}
                      riders={riders}
                      history={history}
                      activeProfile={profile}
                      syncingFirestore={syncingFirestoreRiders}
                      firestoreSyncCount={firestoreSyncCount}
                      firestoreSyncError={firestoreSyncError}
                      hasMoreFirestoreRiders={hasMoreFirestoreRiders}
                      onSyncFirestoreRiders={onSyncFirestoreRiders}
                      onLoadMoreFirestoreRiders={onLoadMoreFirestoreRiders}
                      onRateRiderOnRide={onRateRiderOnRide}
                      onAddDirectRiderRating={onAddDirectRiderRating}
                    />
                  </div>
                ) : (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table
                        data-testid="admin-riders-table"
                        className="w-full text-sm text-right"
                      >
                        <thead className="bg-zinc-950/70 border-b border-zinc-800 text-xs text-zinc-400">
                          <tr>
                            <th className="py-3.5 px-5 font-semibold">اسم العميل</th>
                            <th className="py-3.5 px-5 font-semibold">رقم الهاتف</th>
                            <th className="py-3.5 px-5 font-semibold">متوسط التقييم</th>
                            <th className="py-3.5 px-5 font-semibold">الرحلات المقيّمة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/80">
                          {riders.map((rider) => (
                            <tr key={rider.id} className="hover:bg-zinc-800/40">
                              <td className="py-3.5 px-5 font-semibold text-zinc-100">
                                {rider.name}
                              </td>
                              <td
                                dir="ltr"
                                className="py-3.5 px-5 font-mono-tabular text-xs text-zinc-300 text-right"
                              >
                                {rider.phone}
                              </td>
                              <td className="py-3.5 px-5 font-mono-tabular text-xs text-amber-400 font-bold">
                                ★ {rider.riderRatingAverage.toFixed(2)}
                              </td>
                              <td className="py-3.5 px-5 font-mono-tabular text-xs text-zinc-300">
                                {rider.riderRatingCount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

              {ridersSubTab === 'payments' && (
                <Can role={session.role} permission="manage_payments">
                  <EgyptianPaymentsManager adminRole={session.role} />
                </Can>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 4: PRICING, ZONES & PROMOS (التسعير والمناطق والخصومات)   */}
          {/* ================================================================= */}
          {activeTab === 'pricing-zones' && (
            <div className="space-y-5" data-testid="admin-tab-pricing-zones">
              <div
                role="tablist"
                aria-label="أقسام التسعير والمناطق والخصومات"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
              >
                {(
                  [
                    { id: 'tariff', label: 'التعرفة ومعامل الذروة (Surge)' },
                    { id: 'zones', label: 'مناطق الدول والعملات العالمية' },
                    { id: 'promos', label: 'أكواد الخصم ومهام الكباتن' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    data-testid={`pricing-sub-${sub.id}`}
                    aria-selected={pricingSubTab === sub.id}
                    onClick={() => setPricingSubTab(sub.id)}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      pricingSubTab === sub.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {pricingSubTab === 'tariff' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSavePricingSubmit}
                    className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5"
                  >
                    <div className="space-y-1">
                      <h2 className="text-base font-bold text-zinc-100">
                        قواعد التسعير الأساسية والذروة
                      </h2>
                      <p className="text-xs text-zinc-400">
                        تُطبّق التعديلات فور الحفظ على تسعيرة الرحلات الجديدة داخل التطبيق والخادم.
                      </p>
                    </div>

                    {pricingError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{pricingError}</span>
                      </div>
                    )}

                    {pricingSavedAt && (
                      <div
                        role="status"
                        data-testid="pricing-saved-banner"
                        className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          تم حفظ وتحديث إعدادات التسعير ومعامل الذروة بنجاح ({pricingSavedAt}).
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="pricing-base-fare"
                          className="block text-xs font-semibold text-zinc-300"
                        >
                          سعر فتح العداد (KWD)
                        </label>
                        <input
                          id="pricing-base-fare"
                          data-testid="pricing-base-fare-input"
                          type="number"
                          step="0.05"
                          min="0.25"
                          max="25"
                          dir="ltr"
                          value={pricingForm.baseFareKwd}
                          onChange={(e) => {
                            setPricingSavedAt(null);
                            setPricingForm((prev) => ({
                              ...prev,
                              baseFareKwd: parseFloat(e.target.value) || 0,
                            }));
                          }}
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500 text-left"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="pricing-per-km"
                          className="block text-xs font-semibold text-zinc-300"
                        >
                          سعر الكيلومتر (KWD)
                        </label>
                        <input
                          id="pricing-per-km"
                          data-testid="pricing-per-km-input"
                          type="number"
                          step="0.05"
                          min="0.05"
                          max="10"
                          dir="ltr"
                          value={pricingForm.perKmRateKwd}
                          onChange={(e) => {
                            setPricingSavedAt(null);
                            setPricingForm((prev) => ({
                              ...prev,
                              perKmRateKwd: parseFloat(e.target.value) || 0,
                            }));
                          }}
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500 text-left"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-zinc-800">
                      <div className="flex items-center justify-between gap-3">
                        <label
                          htmlFor="pricing-surge"
                          className="text-xs font-semibold text-zinc-300"
                        >
                          معامل الذروة (Surge Multiplier)
                        </label>
                        <span
                          dir="ltr"
                          data-testid="pricing-surge-display"
                          className="text-sm font-bold font-mono-tabular text-amber-400"
                        >
                          {pricingForm.surgeMultiplier.toFixed(2)}x
                        </span>
                      </div>

                      <input
                        id="pricing-surge"
                        data-testid="pricing-surge-input"
                        type="range"
                        min="1"
                        max="3"
                        step="0.05"
                        value={pricingForm.surgeMultiplier}
                        onChange={(e) => {
                          setPricingSavedAt(null);
                          setPricingForm((prev) => ({
                            ...prev,
                            surgeMultiplier: parseFloat(e.target.value) || 1,
                          }));
                        }}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        {[1.0, 1.25, 1.5, 2.0].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setPricingSavedAt(null);
                              setPricingForm((prev) => ({
                                ...prev,
                                surgeMultiplier: preset,
                              }));
                            }}
                            className={`min-h-[34px] px-3 rounded-lg border text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                              Math.abs(pricingForm.surgeMultiplier - preset) < 0.01
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {preset.toFixed(2)}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="submit"
                        data-testid="pricing-save-btn"
                        disabled={isSavingPricing}
                        className="min-h-[46px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {isSavingPricing ? 'جاري الحفظ...' : 'حفظ إعدادات التسعير'}
                        </span>
                      </button>
                    </div>
                  </form>

                  <aside className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-zinc-100">
                        معاينة فورية للأجرة
                      </h3>
                      <p className="text-xs text-zinc-400">
                        حساب تلقائي لتكلفة الرحلة بناءً على الإعدادات الحالية ومعامل الذروة
                      </p>
                    </div>

                    <div className="divide-y divide-zinc-800">
                      {[
                        { label: 'مشوار قصير داخل المدينة', km: 5 },
                        { label: 'مشوار متوسط', km: 12 },
                        { label: 'مشوار المطار الدولي', km: 22 },
                      ].map((sample) => {
                        const estKwd =
                          (pricingForm.baseFareKwd +
                            sample.km * pricingForm.perKmRateKwd) *
                          pricingForm.surgeMultiplier;
                        return (
                          <div
                            key={sample.km}
                            className="py-3.5 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-xs font-semibold text-zinc-200">
                                {sample.label}
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-0.5">
                                المسافة: {sample.km} كم
                              </p>
                            </div>
                            <span
                              dir="ltr"
                              className="font-mono-tabular text-sm font-bold text-emerald-400 shrink-0"
                            >
                              {formatKwd(estKwd)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </aside>
                </div>
              )}

              {pricingSubTab === 'zones' && (
                <section
                  data-testid="admin-country-zones-panel"
                  className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-zinc-100">
                        مناطق التشغيل العالمية (Service Zones & Currencies)
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        التسعيرة الديناميكية، العملة (ISO 4217)، وحدة المسافة، والضريبة لكل دولة مع إعداد GLOBAL الافتراضي
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadCountryZones()}
                      className="min-h-[34px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingZones ? 'animate-spin' : ''}`}
                      />
                      <span>تحديث</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                      <thead className="bg-zinc-950/70 border-b border-zinc-800 text-xs text-zinc-400">
                        <tr>
                          <th className="py-3 px-5 font-semibold">المنطقة / الدولة</th>
                          <th className="py-3 px-5 font-semibold">العملة</th>
                          <th className="py-3 px-5 font-semibold">وحدة المسافة</th>
                          <th className="py-3 px-5 font-semibold">فتح العداد</th>
                          <th className="py-3 px-5 font-semibold">سعر الكيلومتر</th>
                          <th className="py-3 px-5 font-semibold">الضريبة / العمولة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/80">
                        {countryConfigs.map((zone) => (
                          <tr key={zone.countryCode} className="hover:bg-zinc-800/40">
                            <td className="py-3 px-5">
                              <span className="font-bold text-zinc-100">
                                {zone.zoneName}
                              </span>{' '}
                              <span className="text-xs font-mono-tabular text-zinc-500">
                                ({zone.countryCode})
                              </span>
                            </td>
                            <td className="py-3 px-5 font-mono-tabular text-xs text-emerald-400 font-bold">
                              {zone.currency}
                            </td>
                            <td className="py-3 px-5 font-mono-tabular text-xs text-zinc-300">
                              {zone.distanceUnit}
                            </td>
                            <td className="py-3 px-5 font-mono-tabular text-xs text-zinc-200">
                              {formatCurrency(zone.baseFare, zone.currency, lang)}
                            </td>
                            <td className="py-3 px-5 font-mono-tabular text-xs text-zinc-200">
                              {formatCurrency(
                                zone.perDistanceUnitRate,
                                zone.currency,
                                lang
                              )}
                            </td>
                            <td className="py-3 px-5 font-mono-tabular text-xs text-zinc-400">
                              {(zone.taxRate * 100).toFixed(0)}% /{' '}
                              {(zone.commissionRate * 100).toFixed(0)}%
                            </td>
                          </tr>
                        ))}
                        {countryConfigs.length === 0 && !loadingZones && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-8 text-center text-xs text-zinc-500"
                            >
                              جاري تحميل إعدادات المناطق العالمية...
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {pricingSubTab === 'promos' && (
                <Can role={session.role} permission="manage_promos">
                  <PromosAndQuestsManager adminRole={session.role} />
                </Can>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 5: SAFETY, SUPPORT & SYSTEM (الأمان والدعم والنظام)       */}
          {/* ================================================================= */}
          {activeTab === 'safety-support' && (
            <div className="space-y-5" data-testid="admin-tab-safety-support">
              <div
                role="tablist"
                aria-label="أقسام الأمان والدعم والنظام"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
              >
                {(
                  [
                    {
                      id: 'sos',
                      label: `طوارئ SOS والصوت الحي (${activeSafetySosCount})`,
                      icon: ShieldAlert,
                    },
                    { id: 'support', label: 'الشات المباشر والنزاعات', icon: Headphones },
                    { id: 'system', label: 'إعدادات النظام والإشعارات', icon: Sliders },
                    { id: 'governance', label: 'الأقسام والصلاحيات والسجل', icon: Building2 },
                  ] as const
                ).map((sub) => {
                  const Icon = sub.icon;
                  const active = safetySubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      data-testid={`safety-sub-${sub.id}`}
                      aria-selected={active}
                      onClick={() => setSafetySubTab(sub.id)}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>

              {safetySubTab === 'sos' && (
                <div className="space-y-6">
                  <AdminKycAndSosPanel
                    section="sos"
                    onOpenSosCountChange={setOpenSosCount}
                  />
                  {onToggleListenAudio && onSendSafetyAlert && onResolveSafetySos && (
                    <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                      <SafetyAudioAdminPanel
                        lang={lang}
                        wsConnected={safetyWsConnected}
                        sessions={safetySessions}
                        logs={safetyLogs}
                        listeningRideId={listeningRideId}
                        receivedChunks={receivedAudioChunks}
                        onToggleListen={onToggleListenAudio}
                        onSendAlert={onSendSafetyAlert}
                        onResolveSos={onResolveSafetySos}
                        onOpenOperations={() => {
                          setActiveTab('live-ops');
                          setLiveOpsSubTab('overview');
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {safetySubTab === 'support' && (
                <div className="space-y-6">
                  {adminSupportChat && (
                    <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                      <AdminLiveSupportPanel lang={lang} adminChat={adminSupportChat} />
                    </div>
                  )}
                  <Can role={session.role} permission="manage_disputes">
                    <DisputesAndSupportManager adminRole={session.role} />
                  </Can>
                </div>
              )}

              {safetySubTab === 'system' && (
                <div className="space-y-6">
                  {globalControl &&
                    onSaveGlobalControl &&
                    onAddPromoCode &&
                    onTogglePromoCode &&
                    onDeletePromoCode && (
                      <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                        <AdminGlobalControlPanel
                          lang={lang}
                          config={globalControl}
                          promoCodes={promoCodes}
                          onSaveGlobalControl={onSaveGlobalControl}
                          onAddPromoCode={onAddPromoCode}
                          onTogglePromoCode={onTogglePromoCode}
                          onDeletePromoCode={onDeletePromoCode}
                        />
                      </div>
                    )}
                  <Can role={session.role} permission="send_notifications">
                    <NotificationsAndUpdatesCenter adminRole={session.role} />
                  </Can>
                </div>
              )}

              {safetySubTab === 'governance' && (
                <div className="space-y-4">
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                    {(
                      [
                        { id: 'departments', label: `الأقسام (${departments.length})` },
                        { id: 'permissions', label: 'مصفوفة الصلاحيات' },
                        { id: 'audit', label: `سجل التغييرات (${auditLogs.length})` },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGovernanceSubView(g.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          governanceSubView === g.id
                            ? 'bg-zinc-800 text-zinc-50'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>

                  <div className="bg-[#F8FAFC] text-slate-900 rounded-2xl p-5 border border-zinc-800">
                    {governanceSubView === 'departments' &&
                      onCreateDepartment &&
                      onUpdateDepartment &&
                      onDeleteDepartment &&
                      onToggleDepartmentStatus &&
                      onAddDepartmentEmployee &&
                      onUpdateDepartmentEmployee &&
                      onToggleDepartmentEmployeeStatus &&
                      onTransferDepartmentEmployee &&
                      onDeleteDepartmentEmployee &&
                      onAddDepartmentTask &&
                      onToggleDepartmentTask &&
                      onDeleteDepartmentTask && (
                        <AdminDepartmentsPanel
                          lang={lang}
                          departments={departments}
                          selectedDepartmentId={selectedDeptId}
                          onSelectDepartment={setSelectedDeptId}
                          onCreateDepartment={onCreateDepartment}
                          onUpdateDepartment={onUpdateDepartment}
                          onDeleteDepartment={onDeleteDepartment}
                          onToggleDepartmentStatus={onToggleDepartmentStatus}
                          onAddDepartmentEmployee={onAddDepartmentEmployee}
                          onUpdateDepartmentEmployee={onUpdateDepartmentEmployee}
                          onToggleDepartmentEmployeeStatus={
                            onToggleDepartmentEmployeeStatus
                          }
                          onTransferDepartmentEmployee={onTransferDepartmentEmployee}
                          onDeleteDepartmentEmployee={onDeleteDepartmentEmployee}
                          onAddDepartmentTask={onAddDepartmentTask}
                          onToggleDepartmentTask={onToggleDepartmentTask}
                          onDeleteDepartmentTask={onDeleteDepartmentTask}
                          onOpenDepartmentPermissions={(deptId) => {
                            setSelectedDeptId(deptId);
                            setGovernanceSubView('permissions');
                          }}
                          onNavigateModule={(moduleId) => {
                            if (moduleId === 'pricing') setActiveTab('pricing-zones');
                            else if (
                              moduleId === 'captains' ||
                              moduleId === 'leaderboard'
                            )
                              setActiveTab('drivers-kyc');
                            else if (
                              moduleId === 'operations' ||
                              moduleId === 'rider'
                            )
                              setActiveTab('riders-trips');
                            else if (
                              moduleId === 'safety-audio' ||
                              moduleId === 'live-chat' ||
                              moduleId === 'tickets' ||
                              moduleId === 'global-control'
                            )
                              setActiveTab('safety-support');
                            else setActiveTab('live-ops');
                          }}
                        />
                      )}

                    {governanceSubView === 'permissions' &&
                      onToggleDepartmentPermission &&
                      onToggleDepartmentModule &&
                      onApplyDepartmentAccessPreset && (
                        <AdminPermissionsPanel
                          lang={lang}
                          departments={departments}
                          selectedDepartmentId={selectedDeptId}
                          onSelectDepartment={setSelectedDeptId}
                          onToggleDepartmentPermission={onToggleDepartmentPermission}
                          onToggleDepartmentModule={onToggleDepartmentModule}
                          onApplyDepartmentAccessPreset={onApplyDepartmentAccessPreset}
                          onOpenDepartmentWorkspace={(deptId) => {
                            setSelectedDeptId(deptId);
                            setGovernanceSubView('departments');
                          }}
                          onOpenDepartmentsPage={() => setGovernanceSubView('departments')}
                        />
                      )}

                    {governanceSubView === 'audit' && onClearAuditLogs && (
                      <AdminAuditLogPanel
                        lang={lang}
                        logs={auditLogs}
                        onClearLogs={onClearAuditLogs}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
