import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  LogOut,
  Menu,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  ActiveRide,
  CaptainRecord,
  PricingConfig,
  RideHistoryItem,
  RiderAccountRecord,
} from '../../types/tawseela.ts';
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
import { ErrorBoundary } from '../app/ErrorBoundary.tsx';
import { Can } from '../../config/permissions.ts';
import { pricingApi } from '../../services/api.ts';

export interface AdminDashboardProps {
  session: AdminAuthSession;
  activeRide: ActiveRide | null;
  history: RideHistoryItem[];
  captains: CaptainRecord[];
  riders: RiderAccountRecord[];
  pricing: PricingConfig;
  surgeMultiplier: number;
  riderProfileName: string;
  onToggleCaptainStatus: (captainId: string) => void;
  onSavePricingAndSurge: (nextPricing: PricingConfig, nextSurgeMultiplier: number) => void;
  onOpenEnterprisePortal: () => void;
  onExitToRiderApp: () => void;
  onLogout: () => void;
}

const TAB_TITLES: Record<AdminDashboardTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'نظرة عامة على العمليات',
    subtitle: 'مؤشرات الأداء اليومي وحركة الطلبات المباشرة في منصة توصيلة',
  },
  rides: {
    title: 'إدارة الرحلات المباشرة',
    subtitle: 'متابعة الرحلات الجارية، المكتملة، والملغاة مع التصفية والبحث الفوري',
  },
  users: {
    title: 'إدارة السائقين والعملاء',
    subtitle: 'التحقق من حسابات الكباتن، تفعيل أو إيقاف الحسابات، ومراجعة التقييمات',
  },
  pricing: {
    title: 'إعدادات التسعير والذروة',
    subtitle: 'التحكم المباشر في سعر فتح العداد، تسعيرة الكيلومتر، ومعامل الذروة (Surge)',
  },
  fleet: {
    title: 'خريطة الأسطول المباشرة',
    subtitle: 'تتبع توزيع المركبات، مناطق الذروة، وإحداثيات PostGIS عبر خادم NestJS',
  },
  payments: {
    title: 'إدارة المدفوعات المصرية',
    subtitle: 'مراجعة واعتماد تحويلات فودافون كاش، إنستاباي، فوري، وبطاقات ميزة',
  },
  promos: {
    title: 'العروض الترويجية ومهام الكباتن',
    subtitle: 'إصدار أكواد الخصم للعملاء ومتابعة حوافز ومكافآت إنجاز الكباتن',
  },
  disputes: {
    title: 'إدارة النزاعات والدعم الفني',
    subtitle: 'معالجة شكاوى الرحلات، فروقات الأجرة، والمفقودات مع سجل قرارات التسوية',
  },
  notifications: {
    title: 'مركز الإشعارات وتحديثات التطبيق',
    subtitle: 'بث إشعارات Push الفورية والتحكم في إصدارات Android و iOS والتحديث الإجباري',
  },
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  activeRide,
  history,
  captains,
  riders,
  pricing,
  surgeMultiplier,
  riderProfileName,
  onToggleCaptainStatus,
  onSavePricingAndSurge,
  onOpenEnterprisePortal,
  onExitToRiderApp,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Overview chart state
  const [chartTimeframe, setChartTimeframe] = useState<'today' | '7d'>('today');
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);

  // Live rides filter state
  const [rideStatusFilter, setRideStatusFilter] =
    useState<AdminRideStatusFilter>('all');
  const [rideSearch, setRideSearch] = useState('');

  // Users & Drivers tab state
  const [directorySegment, setDirectorySegment] = useState<'drivers' | 'riders'>(
    'drivers'
  );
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
    () => filterAdminRides(allRideRows, rideStatusFilter, rideSearch, 20),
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
      .slice(0, 20);
  }, [captains, directorySearch]);

  const filteredRiders = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return riders
      .filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          (r.email ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [riders, directorySearch]);

  const verifiedDriversCount = useMemo(
    () => countVerifiedDrivers(captains),
    [captains]
  );
  const avgRiderRating = useMemo(() => computeAverageRiderRating(riders), [riders]);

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

  // Chart SVG math
  const chartMaxOrders = Math.max(
    10,
    ...chartSeries.map((pt) => pt.orders)
  );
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
      {/* Fixed Right RTL Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        adminRole={session.role}
        liveRidesCount={kpis.inProgressCount}
        activeDriversCount={kpis.activeDriversCount}
        mobileOpen={mobileSidebarOpen}
        onSelectTab={setActiveTab}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenEnterprisePortal={onOpenEnterprisePortal}
        onExitToRiderApp={onExitToRiderApp}
      />

      {/* Full-Width Desktop Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header (Clean 3-Zone Contract) */}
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
                بوابة الإدارة
              </span>
              <span aria-hidden="true" className="text-zinc-700 hidden sm:inline">
                /
              </span>
              <span className="font-bold text-zinc-100 truncate">
                {tabMeta.title}
              </span>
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
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 lg:px-8 py-7 space-y-7">
          {/* Page Header */}
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-zinc-50 tracking-tight">
              {tabMeta.title}
            </h1>
            <p className="text-sm text-zinc-400">{tabMeta.subtitle}</p>
          </div>

          {/* ================= TAB 1: OVERVIEW ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-7" data-testid="admin-tab-overview">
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
                    <span className="text-xs font-semibold">الإيرادات (KWD)</span>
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
                      <span dir="ltr" className="font-mono-tabular text-amber-400 font-semibold">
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
                        <span dir="ltr" className="font-mono-tabular text-zinc-200 font-semibold">
                          {formatKwd(activeChartPoint.revenueKwd)}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Interactive Segmented Timeframe Control */}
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

                {/* Responsive Vector Chart */}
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

                    {/* Horizontal Gridlines */}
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

                    {/* Subtle Gradient Area & Crisp Stroke */}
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

                    {/* Interactive Data Points */}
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
                    onClick={() => setActiveTab('rides')}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    عرض كافة الرحلات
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

          {/* ================= TAB 2: LIVE RIDES ================= */}
          {activeTab === 'rides' && (
            <div className="space-y-5" data-testid="admin-tab-rides">
              {/* Toolbar: Status Filters & Search */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="تصفية الرحلات حسب الحالة"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
                >
                  {(
                    [
                      { id: 'all', label: `الكل (${allRideRows.length})` },
                      { id: 'in-progress', label: `قيد التنفيذ (${kpis.inProgressCount})` },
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
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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

              {/* Live Rides Data Table */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                {filteredRides.length === 0 ? (
                  <div className="py-14 px-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-zinc-200">
                      لا توجد رحلات مطابقة لمعايير التصفية الحالية
                    </p>
                    <p className="text-xs text-zinc-500">
                      جرّب تغيير حالة التصفية أو مسح نص البحث لعرض جميع الطلبات.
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
                          <th className="py-3.5 px-5 font-semibold text-left">
                            التكلفة (KWD)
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
                            <td className="py-3.5 px-5 max-w-[280px]">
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
                              className="py-3.5 px-5 font-mono-tabular text-xs font-bold text-zinc-100 text-left"
                            >
                              {formatKwd(ride.costKwd)}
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

          {/* ================= TAB 3: USERS & DRIVERS ================= */}
          {activeTab === 'users' && (
            <div className="space-y-5" data-testid="admin-tab-users">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="اختيار السائقين أو العملاء"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="users-segment-drivers"
                    aria-selected={directorySegment === 'drivers'}
                    onClick={() => setDirectorySegment('drivers')}
                    className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      directorySegment === 'drivers'
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    السائقون ({captains.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="users-segment-riders"
                    aria-selected={directorySegment === 'riders'}
                    onClick={() => setDirectorySegment('riders')}
                    className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      directorySegment === 'riders'
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    العملاء ({riders.length})
                  </button>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    placeholder={
                      directorySegment === 'drivers'
                        ? 'بحث باسم السائق، المركبة، أو اللوحة...'
                        : 'بحث باسم العميل أو رقم الهاتف...'
                    }
                    className="w-full min-h-[42px] pr-10 pl-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {directorySegment === 'drivers' ? (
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
                                <p className="text-xs text-zinc-500 mt-0.5">{cap.vehicleAr}</p>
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
                          <th className="py-3.5 px-5 font-semibold text-left">
                            الرصيد التقديري
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/80">
                        {filteredRiders.map((rider) => (
                          <tr
                            key={rider.id}
                            className="hover:bg-zinc-800/40 transition-colors"
                          >
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-zinc-100">{rider.name}</p>
                              {rider.email && (
                                <p dir="ltr" className="text-xs text-zinc-500 text-right mt-0.5">
                                  {rider.email}
                                </p>
                              )}
                            </td>
                            <td
                              dir="ltr"
                              className="py-3.5 px-5 font-mono-tabular text-xs text-zinc-300 text-right"
                            >
                              {rider.phone}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="inline-flex items-center gap-1.5 text-xs">
                                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                <span className="font-mono-tabular font-bold text-zinc-100">
                                  {rider.riderRatingAverage.toFixed(2)}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-5 font-mono-tabular text-xs text-zinc-300">
                              {rider.riderRatingCount}
                            </td>
                            <td
                              dir="ltr"
                              className="py-3.5 px-5 font-mono-tabular text-xs font-semibold text-emerald-400 text-left"
                            >
                              {formatKwd(rider.walletBalance * 0.0065)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 4: PRICING & SURGE ================= */}
          {activeTab === 'pricing' && (
            <div
              data-testid="admin-tab-pricing"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* Pricing Form */}
              <form
                onSubmit={handleSavePricingSubmit}
                className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-zinc-100">
                    قواعد التسعير الأساسية (KWD)
                  </h2>
                  <p className="text-xs text-zinc-400">
                    تُطبّق التعديلات فور الحفظ على تسعيرة الرحلات الجديدة داخل التطبيق.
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

                {/* Surge Multiplier Control */}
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

              {/* Live Fare Simulation Preview */}
              <aside className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-zinc-100">
                    معاينة فورية للأجرة (KWD)
                  </h3>
                  <p className="text-xs text-zinc-400">
                    حساب تلقائي لتكلفة الرحلة بناءً على الإعدادات الحالية قبل وبعد معامل الذروة
                  </p>
                </div>

                <div className="divide-y divide-zinc-800">
                  {[
                    { label: 'مشوار قصير داخل المدينة', km: 5 },
                    { label: 'مشوار متوسط (السالمية ← الديرة)', km: 12 },
                    { label: 'مشوار المطار الدولي', km: 22 },
                  ].map((sample) => {
                    const estKwd =
                      (pricingForm.baseFareKwd + sample.km * pricingForm.perKmRateKwd) *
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

          {/* TAB 5: LIVE FLEET MAP */}
          {activeTab === 'fleet' && (
            <Can role={session.role} permission="view_live_fleet">
              <ErrorBoundary
                variant="section"
                title="تعذر تحميل خريطة الأسطول المباشرة"
                description="يمكنك إعادة المحاولة الآن دون مغادرة لوحة التحكم."
                resetKey={activeTab}
              >
                <LiveFleetMap />
              </ErrorBoundary>
            </Can>
          )}

          {/* TAB 6: EGYPTIAN PAYMENTS MANAGER */}
          {activeTab === 'payments' && (
            <Can role={session.role} permission="manage_payments">
              <EgyptianPaymentsManager adminRole={session.role} />
            </Can>
          )}

          {/* TAB 7: PROMOS & CAPTAIN QUESTS MANAGER */}
          {activeTab === 'promos' && (
            <Can role={session.role} permission="manage_promos">
              <PromosAndQuestsManager adminRole={session.role} />
            </Can>
          )}

          {/* TAB 8: DISPUTES & SUPPORT MANAGER */}
          {activeTab === 'disputes' && (
            <Can role={session.role} permission="manage_disputes">
              <DisputesAndSupportManager adminRole={session.role} />
            </Can>
          )}

          {/* TAB 9: NOTIFICATIONS & APP UPDATES CENTER */}
          {activeTab === 'notifications' && (
            <Can role={session.role} permission="send_notifications">
              <NotificationsAndUpdatesCenter adminRole={session.role} />
            </Can>
          )}
        </main>
      </div>
    </div>
  );
};
