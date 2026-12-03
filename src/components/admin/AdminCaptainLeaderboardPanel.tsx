import React, { useMemo, useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Download,
  PauseCircle,
  Search,
  Star,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CaptainLeaderboardSortKey,
  CaptainRecord,
  RideHistoryItem,
  StudioLanguage,
} from '../../types/tawseela.ts';
import {
  buildCaptainLeaderboard,
  buildLeaderboardCsv,
} from '../../utils/tawseela.ts';

interface AdminCaptainLeaderboardPanelProps {
  lang: StudioLanguage;
  captains: CaptainRecord[];
  history: RideHistoryItem[];
  onToggleCaptainStatus: (id: string) => void;
  onOpenFleetManagement?: () => void;
}

export const AdminCaptainLeaderboardPanel: React.FC<AdminCaptainLeaderboardPanelProps> = ({
  lang,
  captains,
  history,
  onToggleCaptainStatus,
  onOpenFleetManagement,
}) => {
  const isAr = lang === 'ar';
  const [sortBy, setSortBy] = useState<CaptainLeaderboardSortKey>('composite');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [exportedNotice, setExportedNotice] = useState(false);

  const { entries, summary } = useMemo(
    () =>
      buildCaptainLeaderboard(captains, history, {
        lang,
        sortBy,
        statusFilter,
        searchQuery,
      }),
    [captains, history, lang, sortBy, statusFilter, searchQuery]
  );

  // Top 3 podium reflects current sort order across visible entries
  const podiumEntries = entries.slice(0, 3);

  const handleExportCsv = () => {
    const csv = buildLeaderboardCsv(entries, lang);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tawseela-captain-leaderboard-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportedNotice(true);
    window.setTimeout(() => setExportedNotice(false), 2600);
  };

  const sortOptions: Array<{ id: CaptainLeaderboardSortKey; label: string }> = [
    {
      id: 'composite',
      label: isAr ? 'الأداء العام' : 'Overall',
    },
    {
      id: 'rating',
      label: isAr ? 'الأعلى تقييماً' : 'Highest Rating',
    },
    {
      id: 'trips',
      label: isAr ? 'الأكثر رحلات' : 'Most Trips',
    },
  ];

  const statusOptions: Array<{ id: 'all' | 'active' | 'suspended'; label: string }> = [
    { id: 'all', label: isAr ? 'الكل' : 'All' },
    { id: 'active', label: isAr ? 'نشط' : 'Active' },
    { id: 'suspended', label: isAr ? 'موقوف' : 'Suspended' },
  ];

  const rankLabel = (rank: number) => `#${String(rank).padStart(2, '0')}`;

  return (
    <div
      className="flex flex-col gap-6"
      data-testid="admin-captain-leaderboard-panel"
    >
      {/* 4-Column Fleet Performance KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'المتصدر الحالي' : 'Top Ranked Captain'}</span>
            <Trophy className="w-4 h-4 text-[#F5820D]" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 mt-2 truncate">
            {summary.topPerformer
              ? summary.topPerformer.displayName
              : isAr
              ? 'لا يوجد'
              : 'None'}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {summary.topPerformer
              ? `${summary.topPerformer.captain.rating.toFixed(2)} ★ · ${summary.topPerformer.totalTrips} ${
                  isAr ? 'رحلة' : 'trips'
                }`
              : isAr
              ? 'أضف كباتن لبدء الترتيب'
              : 'Add captains to rank'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'متوسط تقييم الأسطول' : 'Fleet Average Rating'}</span>
            <Star className="w-4 h-4 text-[#F5820D]" />
          </div>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-2">
            {summary.fleetAvgRating.toFixed(2)}{' '}
            <span className="text-xs font-semibold text-slate-400">/ 5.00</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isAr ? 'معيار المقارنة المرجعي للكباتن' : 'Benchmark across all registered captains'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'إجمالي الرحلات المكتملة' : 'Total Completed Trips'}</span>
            <Car className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-2">
            {summary.totalCompletedTrips.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {isAr
              ? `أعلى رصيد فردي: ${summary.maxTrips.toLocaleString('en-US')}`
              : `Top individual volume: ${summary.maxTrips.toLocaleString('en-US')}`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'جاهزية الكباتن' : 'Active Fleet Ratio'}</span>
            <Users className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-2">
            {summary.activeCount}{' '}
            <span className="text-xs font-semibold text-slate-400">
              / {summary.totalCaptains}
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {summary.suspendedCount > 0
              ? isAr
                ? `${summary.suspendedCount} كابتن موقوف مؤقتاً`
                : `${summary.suspendedCount} suspended`
              : isAr
              ? 'جميع الكباتن نشطون'
              : 'All captains active'}
          </p>
        </div>
      </div>

      {/* Top 3 Performers Spotlight Row */}
      {podiumEntries.length > 0 && (
        <section
          aria-label={isAr ? 'أفضل 3 كباتن أداءً' : 'Top 3 Performing Captains'}
          data-testid="leaderboard-podium"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {podiumEntries.map((entry) => {
            const isFirst = entry.rank === 1;
            const tripProgress =
              summary.maxTrips > 0
                ? Math.min(100, Math.round((entry.totalTrips / summary.maxTrips) * 100))
                : 0;
            return (
              <div
                key={entry.captain.id}
                data-testid={`podium-card-${entry.rank}`}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  isFirst
                    ? 'bg-slate-900 border-slate-800 text-white'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`flex items-center gap-2 text-xs font-mono-tabular ${
                        isFirst ? 'text-[#5EEAD4]' : 'text-slate-500'
                      }`}
                    >
                      <span className="font-bold">{rankLabel(entry.rank)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.captain.status === 'active'
                          ? isAr
                            ? 'نشط'
                            : 'Active'
                          : isAr
                          ? 'موقوف'
                          : 'Suspended'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.captain.plate}</span>
                    </div>
                    <h2
                      className={`text-lg font-extrabold mt-1 truncate ${
                        isFirst ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {entry.displayName}
                    </h2>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        isFirst ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {entry.vehicleLabel}
                    </p>
                  </div>

                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isFirst
                        ? 'bg-[#F5820D]/20 text-[#FBBF24]'
                        : entry.rank === 2
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {isFirst ? (
                      <Trophy className="w-4 h-4" />
                    ) : (
                      <Award className="w-4 h-4" />
                    )}
                  </div>
                </div>

                {/* Key Metrics Row */}
                <div
                  className={`grid grid-cols-3 gap-2 pt-3 border-t ${
                    isFirst ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <div>
                    <p
                      className={`text-[11px] ${
                        isFirst ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isAr ? 'التقييم' : 'Rating'}
                    </p>
                    <p className="text-base font-extrabold font-mono-tabular mt-0.5 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-[#F5820D] fill-[#F5820D]" />
                      <span>{entry.captain.rating.toFixed(2)}</span>
                    </p>
                  </div>
                  <div>
                    <p
                      className={`text-[11px] ${
                        isFirst ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isAr ? 'الرحلات' : 'Trips'}
                    </p>
                    <p className="text-base font-extrabold font-mono-tabular mt-0.5">
                      {entry.totalTrips.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`text-[11px] ${
                        isFirst ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isAr ? 'مؤشر الأداء' : 'Index'}
                    </p>
                    <p
                      className={`text-base font-extrabold font-mono-tabular mt-0.5 ${
                        isFirst ? 'text-[#5EEAD4]' : 'text-[#0E6B6D]'
                      }`}
                    >
                      {entry.performanceScore.toFixed(1)}
                    </p>
                  </div>
                </div>

                {/* Relative Volume Bar */}
                <div>
                  <div
                    className={`flex items-center justify-between text-[11px] font-mono-tabular mb-1.5 ${
                      isFirst ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <span>
                      {isAr ? 'حصة رحلات الأسطول' : 'Share of fleet trips'}
                    </span>
                    <span>{entry.tripSharePercent.toFixed(1)}%</span>
                  </div>
                  <div
                    className={`h-1.5 w-full rounded-full overflow-hidden ${
                      isFirst ? 'bg-slate-800' : 'bg-slate-100'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full ${
                        isFirst ? 'bg-[#F5820D]' : 'bg-[#0E6B6D]'
                      }`}
                      style={{ width: `${tripProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Main Ranked Table Card */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Filter, Sort & Export Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                data-testid="leaderboard-search-input"
                aria-label={
                  isAr ? 'بحث في لوحة شرف الكباتن' : 'Search captain leaderboard'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث بالاسم، المركبة، أو رقم اللوحة...'
                    : 'Search by captain, vehicle, or plate...'
                }
                className="w-full min-h-[38px] ps-9 pe-3 rounded-lg border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0E6B6D] focus:bg-white"
              />
            </div>

            {/* Status Segmented Filter */}
            <div
              role="group"
              aria-label={isAr ? 'تصفية حسب حالة الكابتن' : 'Filter by status'}
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
            >
              {statusOptions.map((opt) => {
                const active = statusFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`leaderboard-filter-${opt.id}`}
                    onClick={() => setStatusFilter(opt.id)}
                    className={`min-h-[32px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sort Mode Segmented Control */}
            <div
              role="group"
              aria-label={isAr ? 'ترتيب لوحة الشرف' : 'Sort leaderboard'}
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {sortOptions.map((opt) => {
                const active = sortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`leaderboard-sort-${opt.id}`}
                    onClick={() => setSortBy(opt.id)}
                    className={`min-h-[32px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="leaderboard-export-csv"
              onClick={handleExportCsv}
              disabled={entries.length === 0}
              className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {exportedNotice
                  ? isAr
                    ? 'تم التصدير'
                    : 'Exported'
                  : isAr
                  ? 'تصدير CSV'
                  : 'Export CSV'}
              </span>
            </button>
          </div>
        </div>

        {/* Formula Transparency Strip */}
        <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#0E6B6D] shrink-0" />
            <span>
              {isAr
                ? 'معادلة مؤشر الأداء المرجّح: 60% تقييم الركاب (من 5) + 40% حجم الرحلات المكتملة مقارنةً بالمتصدر.'
                : 'Weighted Performance Index: 60% passenger rating (out of 5.0) + 40% completed trip volume relative to top captain.'}
            </span>
          </span>
          <span className="font-mono-tabular text-slate-600">
            {isAr
              ? `عرض ${entries.length} من ${summary.totalCaptains} كابتن`
              : `Showing ${entries.length} of ${summary.totalCaptains} captains`}
          </span>
        </div>

        {/* High-Density Leaderboard Data Table */}
        {entries.length === 0 ? (
          <div className="py-14 px-6 text-center flex flex-col items-center gap-3">
            <Trophy className="w-8 h-8 text-slate-300" />
            <div>
              <p className="text-sm font-bold text-slate-800">
                {captains.length === 0
                  ? isAr
                    ? 'لا يوجد كباتن مسجلون في الأسطول حالياً'
                    : 'No captains registered in the fleet yet'
                  : isAr
                  ? 'لا توجد نتائج مطابقة لخيارات البحث أو التصفية'
                  : 'No captains match the current search or filter'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {captains.length === 0
                  ? isAr
                    ? 'أضف كباتن من قسم إدارة الأسطول ليبدأ تتبع الأداء هنا.'
                    : 'Add captains in Fleet Management to begin tracking leaderboard rankings.'
                  : isAr
                  ? 'جرّب تعديل كلمات البحث أو إعادة تعيين الفلاتر.'
                  : 'Try clearing the search box or resetting status filters.'}
              </p>
            </div>
            {captains.length === 0 && onOpenFleetManagement ? (
              <button
                type="button"
                onClick={onOpenFleetManagement}
                className="min-h-[38px] px-4 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold"
              >
                {isAr ? 'الانتقال لإدارة الأسطول' : 'Go to Fleet Management'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="min-h-[38px] px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                {isAr ? 'إعادة تعيين الفلاتر' : 'Reset Filters'}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full text-start border-collapse"
              data-testid="captain-leaderboard-table"
            >
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'الترتيب' : 'Rank'}
                  </th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'الكابتن والمركبة' : 'Captain & Vehicle'}
                  </th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'التقييم' : 'Rating'}
                  </th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'الرحلات المكتملة' : 'Completed Trips'}
                  </th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'مؤشر الأداء' : 'Performance'}
                  </th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">
                    {isAr ? 'الحالة' : 'Status'}
                  </th>
                  <th className="py-3 px-4 text-end whitespace-nowrap">
                    {isAr ? 'إجراء' : 'Action'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {entries.map((entry) => {
                  const barPct =
                    summary.maxTrips > 0
                      ? Math.max(
                          6,
                          Math.round((entry.totalTrips / summary.maxTrips) * 100)
                        )
                      : 0;
                  const deltaPositive = entry.ratingDeltaVsFleet >= 0;
                  return (
                    <tr
                      key={entry.captain.id}
                      data-testid={`leaderboard-row-${entry.captain.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                        <span
                          className={
                            entry.rank === 1
                              ? 'text-[#F5820D]'
                              : entry.rank <= 3
                              ? 'text-[#0E6B6D]'
                              : 'text-slate-500'
                          }
                        >
                          {rankLabel(entry.rank)}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 leading-tight">
                          {entry.displayName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {entry.vehicleLabel}{' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono-tabular">
                            {entry.captain.plate}
                          </span>
                        </p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono-tabular">
                          <Star className="w-3.5 h-3.5 text-[#F5820D] fill-[#F5820D] shrink-0" />
                          <span className="font-bold text-slate-900">
                            {entry.captain.rating.toFixed(2)}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] font-mono-tabular mt-0.5 ${
                            deltaPositive ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {deltaPositive ? '+' : ''}
                          {entry.ratingDeltaVsFleet.toFixed(2)}{' '}
                          {isAr ? 'عن المتوسط' : 'vs avg'}
                        </p>
                      </td>

                      <td className="py-3 px-4 min-w-[170px]">
                        <div className="flex items-baseline justify-between gap-2 font-mono-tabular">
                          <span className="font-bold text-slate-900">
                            {entry.totalTrips.toLocaleString('en-US')}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {entry.tripSharePercent.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-1.5">
                          <div
                            className="h-full rounded-full bg-[#0E6B6D]"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono-tabular font-extrabold text-slate-900">
                          {entry.performanceScore.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400 font-mono-tabular">
                          {' '}
                          / 100
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {entry.captain.status === 'active' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAr ? 'نشط' : 'Active'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAr ? 'موقوف' : 'Suspended'}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleCaptainStatus(entry.captain.id)}
                          className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:border-[#0E6B6D] hover:text-[#0E6B6D] text-xs font-semibold text-slate-700 transition-colors"
                        >
                          {entry.captain.status === 'active'
                            ? isAr
                              ? 'إيقاف مؤقت'
                              : 'Suspend'
                            : isAr
                            ? 'تفعيل'
                            : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
