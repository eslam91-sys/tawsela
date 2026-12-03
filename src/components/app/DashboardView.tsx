import React, { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Car,
  Download,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import type {
  ActiveRide,
  AppScreen,
  CaptainRecord,
  DashboardTimeframe,
  RideHistoryItem,
  StudioLanguage,
  SupportTicket,
  UserProfile,
} from '../../types/tawseela.ts';
import {
  buildDashboardCsv,
  computeDashboardAnalytics,
  filterDashboardRides,
} from '../../utils/tawseela.ts';
import { DEFAULT_PAGE_SIZE } from '../../utils/performance.ts';

interface DashboardViewProps {
  lang: StudioLanguage;
  profile: UserProfile;
  history: RideHistoryItem[];
  captains: CaptainRecord[];
  tickets: SupportTicket[];
  activeRide: ActiveRide | null;
  onNavigate: (screen: AppScreen) => void;
  onRebook: (pickup: string, destination: string) => void;
  onExportSuccess: (message: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  profile,
  history,
  captains,
  tickets,
  activeRide,
  onNavigate,
  onRebook,
  onExportSuccess,
}) => {
  const isAr = lang === 'ar';
  const currency = isAr ? 'ج.م' : 'EGP';

  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('7d');
  const [chartMetric, setChartMetric] = useState<'revenue' | 'rides'>('revenue');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'cancelled'
  >('all');
  const [visibleTripsLimit, setVisibleTripsLimit] = useState(DEFAULT_PAGE_SIZE);

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics(
        history,
        captains,
        tickets,
        activeRide,
        timeframe,
        lang
      ),
    [history, captains, tickets, activeRide, timeframe, lang]
  );

  const filteredRides = useMemo(
    () => filterDashboardRides(history, searchQuery, statusFilter),
    [history, searchQuery, statusFilter]
  );

  const visibleRides = useMemo(
    () => filteredRides.slice(0, visibleTripsLimit),
    [filteredRides, visibleTripsLimit]
  );
  const hasMoreRides = visibleTripsLimit < filteredRides.length;

  const maxChartValue = useMemo(() => {
    const vals = analytics.series.map((p) =>
      chartMetric === 'revenue' ? p.revenue : p.rides
    );
    return Math.max(1, ...vals);
  }, [analytics.series, chartMetric]);

  const highlightedPoint = useMemo(() => {
    if (hoveredKey) {
      const found = analytics.series.find((p) => p.key === hoveredKey);
      if (found) return found;
    }
    return analytics.series[analytics.series.length - 1] ?? null;
  }, [analytics.series, hoveredKey]);

  const handleExportCsv = () => {
    const csv = buildDashboardCsv(filteredRides.length > 0 ? filteredRides : history);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tawseela-dashboard-${timeframe}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportSuccess(
      isAr
        ? 'تم تصدير تقرير لوحة التحكم بصيغة CSV.'
        : 'Dashboard report exported as CSV.'
    );
  };

  const tierLabel = (tier: RideHistoryItem['tier']) => {
    if (tier === 'flash') return isAr ? 'فلاش' : 'Flash';
    if (tier === 'comfort') return isAr ? 'مريح' : 'Comfort';
    return isAr ? 'اقتصادي' : 'Standard';
  };

  const timeframeOptions: Array<{ id: DashboardTimeframe; label: string }> = [
    { id: 'today', label: isAr ? 'اليوم' : 'Today' },
    { id: '7d', label: isAr ? '7 أيام' : '7 Days' },
    { id: '30d', label: isAr ? '30 يوماً' : '30 Days' },
  ];

  // Chart SVG coordinate math
  const chartWidth = 640;
  const chartHeight = 228;
  const padTop = 20;
  const padBottom = 34;
  const padLeft = 18;
  const padRight = 18;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;
  const barSlot = innerWidth / Math.max(1, analytics.series.length);
  const barWidth = Math.min(48, Math.max(22, barSlot * 0.48));

  const trendPolylinePoints = analytics.series
    .map((pt, idx) => {
      const value = chartMetric === 'revenue' ? pt.revenue : pt.rides;
      const cx = padLeft + idx * barSlot + barSlot / 2;
      const cy = padTop + innerHeight - (value / maxChartValue) * innerHeight;
      return `${cx.toFixed(1)},${cy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Top Workspace Header: Breadcrumb + Timeframe Control + Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <nav
            aria-label={isAr ? 'مسار الصفحة' : 'Breadcrumb'}
            className="text-xs font-medium text-[#5A7A7E] flex items-center gap-1.5 mb-1"
          >
            <span>{isAr ? 'توصيلة' : 'Tawseela'}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#0E6B6D] font-semibold">
              {isAr ? 'لوحة التحكم والمؤشرات' : 'Operations Dashboard'}
            </span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#072E33] tracking-tight text-balance">
            {isAr ? 'لوحة التحكم التشغيلية' : 'Operations & Revenue Dashboard'}
          </h1>
          <p className="text-sm text-[#557377] mt-1">
            {isAr
              ? `مرحباً ${profile.name} · متابعة حية للإيرادات، كفاءة الأسطول، وحركة الرحلات.`
              : `Welcome ${profile.name} · Live view of revenue, fleet utilization, and ride flow.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timeframe segmented filter */}
          <div
            role="tablist"
            aria-label={isAr ? 'الفترة الزمنية' : 'Timeframe'}
            className="inline-flex items-center p-1 rounded-xl bg-[#E8EFEF] border border-[#D8E4E2]"
          >
            {timeframeOptions.map((opt) => {
              const active = timeframe === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTimeframe(opt.id);
                    setHoveredKey(null);
                  }}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#072F34] text-white'
                      : 'text-[#4B6A6E] hover:text-[#072E33]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-4 rounded-xl border border-[#CEDCD9] bg-white hover:bg-[#F2F7F6] text-xs font-semibold text-[#072E33] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-[#0E6B6D]" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(activeRide ? 'active-ride' : 'new-ride')}
            className="min-h-[42px] px-4 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5A5C] text-xs font-bold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Car className="w-4 h-4 text-[#FBBF24]" />
            <span>
              {activeRide
                ? isAr
                  ? 'متابعة الرحلة'
                  : 'Track Ride'
                : isAr
                ? 'حجز رحلة جديدة'
                : 'New Ride'}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Metric Strip (Flat single-elevation surfaces, tabular numerals, zero pills) */}
      <section
        aria-label={isAr ? 'المؤشرات الرئيسية' : 'Key Performance Indicators'}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-[#DCE6E4] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A7A7E]">
            <span>{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
            <span className="font-mono-tabular text-[#0E6B6D]">
              {isAr ? 'متوسط' : 'Avg'} {analytics.averageFare} {currency}
            </span>
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#072E33] font-mono-tabular">
            {analytics.totalRevenue.toLocaleString('en-US')}{' '}
            <span className="text-base font-bold text-[#0E6B6D]">{currency}</span>
          </p>
          <p className="mt-2 text-xs text-[#648185] font-mono-tabular">
            {analytics.completedRides}{' '}
            {isAr ? 'رحلة مكتملة' : 'completed'} · {isAr ? 'الرصيد' : 'Wallet'}{' '}
            {profile.walletBalance} {currency}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6E4] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A7A7E]">
            <span>{isAr ? 'إجمالي الرحلات' : 'Total Rides'}</span>
            <span className="font-mono-tabular text-[#16A34A]">
              {analytics.completionRate}% {isAr ? 'إتمام' : 'completed'}
            </span>
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#072E33] font-mono-tabular">
            {analytics.totalRides.toLocaleString('en-US')}
          </p>
          <p className="mt-2 text-xs text-[#648185] font-mono-tabular">
            {analytics.activeRidesCount} {isAr ? 'نشطة الآن' : 'live now'} ·{' '}
            {analytics.cancelledRides} {isAr ? 'ملغاة' : 'cancelled'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6E4] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A7A7E]">
            <span>{isAr ? 'الأسطول والكباتن' : 'Active Fleet'}</span>
            <span className="font-mono-tabular text-[#D97706] inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[#F5820D] text-[#F5820D]" />
              {analytics.averageCaptainRating.toFixed(2)}
            </span>
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#072E33] font-mono-tabular">
            {analytics.activeCaptains}
            <span className="text-base font-semibold text-[#6E8B8F]">
              {' '}
              / {analytics.totalCaptains}
            </span>
          </p>
          <p className="mt-2 text-xs text-[#648185]">
            {isAr ? 'كباتن متاحون على الخريطة الآن' : 'Captains currently active on map'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6E4] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A7A7E]">
            <span>{isAr ? 'المسافة والدعم' : 'Distance & Support'}</span>
            <span
              className={`font-mono-tabular ${
                analytics.openTickets > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
            >
              {analytics.openTickets} {isAr ? 'مفتوحة' : 'open'}
            </span>
          </div>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#072E33] font-mono-tabular">
            {analytics.totalDistanceKm.toLocaleString('en-US')}{' '}
            <span className="text-base font-bold text-[#0E6B6D]">
              {isAr ? 'كم' : 'km'}
            </span>
          </p>
          <p className="mt-2 text-xs text-[#648185] font-mono-tabular">
            {isAr ? 'متوسط' : 'Avg'} {analytics.averageDistanceKm}{' '}
            {isAr ? 'كم/رحلة' : 'km/ride'} · {analytics.resolvedTickets}{' '}
            {isAr ? 'تذكرة محلولة' : 'resolved'}
          </p>
        </div>
      </section>

      {/* Primary Analytics Focal Row: Interactive Chart (8 cols) + Breakdowns (4 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Revenue & Rides Chart Panel */}
        <div className="xl:col-span-8 bg-white border border-[#DCE6E4] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EEF3F2]">
            <div>
              <h2 className="text-base font-bold text-[#072E33]">
                {chartMetric === 'revenue'
                  ? isAr
                    ? 'حركة الإيرادات حسب الفترة'
                    : 'Revenue Trend by Period'
                  : isAr
                  ? 'حجم الرحلات حسب الفترة'
                  : 'Ride Volume by Period'}
              </h2>
              {highlightedPoint && (
                <p className="text-xs text-[#5A7A7E] mt-1 font-mono-tabular">
                  {highlightedPoint.label} ·{' '}
                  <span className="font-bold text-[#072E33]">
                    {highlightedPoint.revenue.toLocaleString('en-US')}{' '}
                    {currency}
                  </span>{' '}
                  · {highlightedPoint.rides}{' '}
                  {isAr
                    ? 'رحلات'
                    : highlightedPoint.rides === 1
                    ? 'ride'
                    : 'rides'}
                </p>
              )}
            </div>

            <div
              role="tablist"
              aria-label={isAr ? 'مقياس الرسم البياني' : 'Chart Metric'}
              className="inline-flex items-center p-1 rounded-xl bg-[#F1F5F4] border border-[#DCE6E4] self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={chartMetric === 'revenue'}
                onClick={() => setChartMetric('revenue')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  chartMetric === 'revenue'
                    ? 'bg-white text-[#072E33] shadow-xs'
                    : 'text-[#5A7A7E] hover:text-[#072E33]'
                }`}
              >
                {isAr ? 'الإيرادات' : 'Revenue'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chartMetric === 'rides'}
                onClick={() => setChartMetric('rides')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  chartMetric === 'rides'
                    ? 'bg-white text-[#072E33] shadow-xs'
                    : 'text-[#5A7A7E] hover:text-[#072E33]'
                }`}
              >
                {isAr ? 'عدد الرحلات' : 'Rides'}
              </button>
            </div>
          </div>

          <div className="pt-4 w-full">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label={
                isAr
                  ? 'مخطط الإيرادات والرحلات'
                  : 'Revenue and ride volume chart'
              }
              className="w-full h-auto max-h-[240px] select-none"
            >
              {/* Horizontal hairline gridlines */}
              {[0, 0.33, 0.66, 1].map((ratio) => {
                const y = padTop + innerHeight * (1 - ratio);
                return (
                  <line
                    key={ratio}
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="#E7EFEF"
                    strokeWidth="1"
                    strokeDasharray={ratio === 0 ? undefined : '4 4'}
                  />
                );
              })}

              {/* Bars */}
              {analytics.series.map((pt, idx) => {
                const value = chartMetric === 'revenue' ? pt.revenue : pt.rides;
                const height = Math.max(8, (value / maxChartValue) * innerHeight);
                const x = padLeft + idx * barSlot + (barSlot - barWidth) / 2;
                const y = padTop + innerHeight - height;
                const isSelected = highlightedPoint?.key === pt.key;
                return (
                  <g
                    key={pt.key}
                    onMouseEnter={() => setHoveredKey(pt.key)}
                    onFocus={() => setHoveredKey(pt.key)}
                    tabIndex={0}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx={8}
                      fill={
                        isSelected
                          ? chartMetric === 'revenue'
                            ? '#0E6B6D'
                            : '#F5820D'
                          : chartMetric === 'revenue'
                          ? '#CFE5E3'
                          : '#FDE1BE'
                      }
                      className="transition-colors duration-150"
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? '700' : '600'}
                      fill={isSelected ? '#072E33' : '#648185'}
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {value}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? '700' : '500'}
                      fill={isSelected ? '#072E33' : '#5A7A7E'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}

              {/* Connecting trend line */}
              <polyline
                fill="none"
                stroke={chartMetric === 'revenue' ? '#F5820D' : '#072F34'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={trendPolylinePoints}
                opacity="0.85"
                pointerEvents="none"
              />
            </svg>
          </div>
        </div>

        {/* Tier & Payment Mix Panel (Flat container with hairline separator) */}
        <div className="xl:col-span-4 bg-white border border-[#DCE6E4] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-bold text-[#072E33]">
              {isAr ? 'توزيع فئات الرحلات' : 'Ride Tier Breakdown'}
            </h2>
            <p className="text-xs text-[#648185] mt-0.5">
              {isAr
                ? 'نسبة الطلب والإيرادات لكل فئة'
                : 'Share of demand and revenue by tier'}
            </p>
            <div className="mt-4 space-y-3.5">
              {analytics.tierBreakdown.map((item) => (
                <div key={item.id}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#072E33]">
                      {item.label}
                    </span>
                    <span className="text-[#5A7A7E] font-mono-tabular">
                      {item.revenue} {currency} · {item.sharePercent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDF3F2] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        item.id === 'flash'
                          ? 'bg-[#F5820D]'
                          : item.id === 'comfort'
                          ? 'bg-[#0E6B6D]'
                          : 'bg-[#072F34]'
                      }`}
                      style={{ width: `${Math.max(4, item.sharePercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#EEF3F2]">
            <h3 className="text-sm font-bold text-[#072E33]">
              {isAr ? 'طرق الدفع المستخدمة' : 'Payment Method Mix'}
            </h3>
            <div className="mt-3.5 space-y-2.5">
              {analytics.paymentBreakdown.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span className="font-medium text-[#345458]">{item.label}</span>
                  <span className="font-mono-tabular text-[#072E33] font-semibold">
                    {item.count}{' '}
                    {isAr ? 'رحلة' : item.count === 1 ? 'ride' : 'rides'} ·{' '}
                    {item.sharePercent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Operational Split: Recent Trips Table (7 cols) + Top Captains Leaderboard (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent & Live Trips Table */}
        <div className="xl:col-span-7 bg-white border border-[#DCE6E4] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#EEF3F2] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#072E33]">
                {isAr ? 'سجل التشغيل وأحدث الرحلات' : 'Live & Recent Trips'}
              </h2>
              <p className="text-xs text-[#648185] mt-0.5 font-mono-tabular">
                {filteredRides.length} {isAr ? 'من أصل' : 'of'} {history.length}{' '}
                {isAr ? 'رحلات مسجلة' : 'recorded trips'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-auto">
                <Search className="w-3.5 h-3.5 text-[#6E8B8F] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث بالوجهة أو الكابتن...' : 'Search route or captain...'}
                  aria-label={isAr ? 'بحث في الرحلات' : 'Search trips'}
                  className="min-h-[38px] w-full sm:w-52 ps-8 pe-3 rounded-xl bg-[#F6F9F8] border border-[#D8E4E2] text-xs text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              <div
                role="tablist"
                aria-label={isAr ? 'تصفية حالة الرحلات' : 'Filter trip status'}
                className="inline-flex items-center p-1 rounded-xl bg-[#F1F5F4] border border-[#DCE6E4]"
              >
                {(
                  [
                    { id: 'all', label: isAr ? 'الكل' : 'All' },
                    { id: 'completed', label: isAr ? 'مكتملة' : 'Completed' },
                    { id: 'cancelled', label: isAr ? 'ملغاة' : 'Cancelled' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-white text-[#072E33] shadow-xs'
                        : 'text-[#5A7A7E] hover:text-[#072E33]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active live ride row notice (only if a trip is in progress) */}
          {activeRide && (
            <div className="px-5 py-3 bg-[#EDF6F5] border-b border-[#D4E6E4] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-bold text-[#0E6B6D]">
                  {isAr ? 'رحلة جارية الآن' : 'Active Trip Live'}
                </span>
                <span className="text-[#5A7A7E] mx-1.5">·</span>
                <span className="text-[#072E33] font-medium">
                  {activeRide.pickup} ← {activeRide.destination}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('active-ride')}
                className="font-bold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0"
              >
                {isAr ? 'عرض التتبع الحي' : 'Open Live Tracking'}
              </button>
            </div>
          )}

          {filteredRides.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#072E33]">
                {isAr
                  ? 'لا توجد رحلات مطابقة للبحث الحالي'
                  : 'No trips match the current filter'}
              </p>
              <p className="text-xs text-[#648185] mt-1">
                {isAr
                  ? 'جرّب تغيير كلمة البحث أو إعادة ضبط حالة التصفية.'
                  : 'Try adjusting your search query or resetting the status filter.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="mt-4 min-h-[38px] px-4 rounded-xl bg-[#072F34] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0B4148] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة تعيين الفلتر' : 'Reset Filter'}</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EEF3F2] text-[#5A7A7E] bg-[#FAFDFC]">
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? 'المسار والكابتن' : 'Route & Captain'}
                    </th>
                    <th className="py-3 px-3 text-start font-semibold whitespace-nowrap">
                      {isAr ? 'الفئة' : 'Tier'}
                    </th>
                    <th className="py-3 px-3 text-end font-semibold whitespace-nowrap">
                      {isAr ? 'التكلفة' : 'Fare'}
                    </th>
                    <th className="py-3 px-3 text-start font-semibold whitespace-nowrap">
                      {isAr ? 'الحالة' : 'Status'}
                    </th>
                    <th className="py-3 px-4 text-end font-semibold whitespace-nowrap">
                      {isAr ? 'إجراء' : 'Action'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F2]">
                  {visibleRides.map((ride) => (
                    <tr
                      key={ride.id}
                      className="hover:bg-[#F7FAFA] transition-colors"
                    >
                      <td className="py-3 px-4 min-w-[200px]">
                        <p className="font-semibold text-[#072E33] truncate max-w-[260px]">
                          {ride.pickup} {isAr ? '←' : '→'} {ride.destination}
                        </p>
                        <p className="text-[11px] text-[#648185] mt-0.5 font-mono-tabular">
                          {ride.driverName} · {ride.distanceKm}{' '}
                          {isAr ? 'كم' : 'km'} · {ride.timestamp}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-[#345458] font-medium whitespace-nowrap">
                        {tierLabel(ride.tier)}
                      </td>
                      <td className="py-3 px-3 text-end font-bold text-[#072E33] font-mono-tabular whitespace-nowrap">
                        {ride.fareAmount} {isAr ? 'ج.م' : ride.currency}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            ride.status === 'completed'
                              ? 'text-[#16A34A]'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {ride.status === 'completed'
                            ? isAr
                              ? 'مكتملة'
                              : 'Completed'
                            : isAr
                            ? 'ملغاة'
                            : 'Cancelled'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRebook(ride.pickup, ride.destination)}
                          className="min-h-[32px] px-2.5 rounded-lg text-[#0E6B6D] hover:bg-[#EBF4F3] font-semibold transition-colors"
                        >
                          {isAr ? 'إعادة حجز' : 'Rebook'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hasMoreRides && (
                <div className="px-5 py-3 border-t border-[#EEF3F2] flex items-center justify-between text-xs bg-[#FAFDFC]">
                  <span className="font-mono-tabular text-[#648185]">
                    {isAr
                      ? `عرض ${visibleRides.length} من أصل ${filteredRides.length}`
                      : `Showing ${visibleRides.length} of ${filteredRides.length}`}
                  </span>
                  <button
                    type="button"
                    data-testid="dashboard-rides-load-more"
                    onClick={() => setVisibleTripsLimit((prev) => prev + DEFAULT_PAGE_SIZE)}
                    className="min-h-[34px] px-3.5 rounded-xl bg-[#072F34] hover:bg-[#0B4148] text-white font-semibold transition-colors"
                  >
                    {isAr ? `تحميل ${DEFAULT_PAGE_SIZE} إضافية` : `Load ${DEFAULT_PAGE_SIZE} more`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top Captains Performance Leaderboard */}
        <div className="xl:col-span-5 bg-white border border-[#DCE6E4] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#EEF3F2] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#072E33]">
                {isAr ? 'أداء الكباتن والأسطول' : 'Captain Fleet Performance'}
              </h2>
              <p className="text-xs text-[#648185] mt-0.5">
                {isAr
                  ? 'ترتيب الكباتن حسب عدد الرحلات والتقييم'
                  : 'Ranked by completed trips and passenger rating'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="min-h-[34px] px-3 rounded-lg text-xs font-semibold text-[#0E6B6D] hover:bg-[#EBF4F3] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{isAr ? 'إدارة الأسطول' : 'Manage Fleet'}</span>
              {isAr ? (
                <ArrowUpLeft className="w-3.5 h-3.5" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF3F2] text-[#5A7A7E] bg-[#FAFDFC]">
                  <th className="py-3 px-4 text-start font-semibold">
                    {isAr ? 'الكابتن والسيارة' : 'Captain & Vehicle'}
                  </th>
                  <th className="py-3 px-3 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'الرحلات' : 'Trips'}
                  </th>
                  <th className="py-3 px-3 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'التقييم' : 'Rating'}
                  </th>
                  <th className="py-3 px-4 text-end font-semibold whitespace-nowrap">
                    {isAr ? 'الحالة' : 'Status'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F2]">
                {analytics.topCaptains.map((cap) => (
                  <tr
                    key={cap.id}
                    className="hover:bg-[#F7FAFA] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#072E33]">
                        {isAr ? cap.nameAr : cap.nameEn}
                      </p>
                      <p className="text-[11px] text-[#648185] mt-0.5">
                        {isAr ? cap.vehicleAr : cap.vehicleEn} · {cap.plate}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-end font-bold text-[#072E33] font-mono-tabular whitespace-nowrap">
                      {cap.completedTrips}
                    </td>
                    <td className="py-3 px-3 text-end font-semibold text-[#D97706] font-mono-tabular whitespace-nowrap">
                      ★ {cap.rating.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          cap.status === 'active'
                            ? 'text-[#16A34A]'
                            : 'text-[#D97706]'
                        }`}
                      >
                        {cap.status === 'active'
                          ? isAr
                            ? 'نشط'
                            : 'Active'
                          : isAr
                          ? 'موقوف'
                          : 'Suspended'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
