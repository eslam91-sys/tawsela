import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  RefreshCw,
  Search,
  Star,
  Users,
} from 'lucide-react';
import type {
  RideHistoryItem,
  RiderAccountRecord,
  RiderRatingFilter,
  RiderRatingSortKey,
  StudioLanguage,
  UserProfile,
} from '../../types/tawseela.ts';
import { computeRiderRatings } from '../../utils/tawseela.ts';

import { DEFAULT_PAGE_SIZE } from '../../utils/performance.ts';

interface AdminRiderRatingsPanelProps {
  lang: StudioLanguage;
  riders: RiderAccountRecord[];
  history: RideHistoryItem[];
  activeProfile: UserProfile;
  syncingFirestore?: boolean;
  firestoreSyncCount?: number;
  firestoreSyncError?: string | null;
  hasMoreFirestoreRiders?: boolean;
  onSyncFirestoreRiders?: () => void;
  onLoadMoreFirestoreRiders?: () => void;
  onRateRiderOnRide: (rideId: string, rating: number) => void;
  onAddDirectRiderRating: (riderId: string, rating: number) => void;
}

export const AdminRiderRatingsPanel: React.FC<AdminRiderRatingsPanelProps> = ({
  lang,
  riders,
  history,
  activeProfile,
  syncingFirestore = false,
  firestoreSyncCount = 0,
  firestoreSyncError = null,
  hasMoreFirestoreRiders = false,
  onSyncFirestoreRiders,
  onLoadMoreFirestoreRiders,
  onRateRiderOnRide,
  onAddDirectRiderRating,
}) => {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RiderRatingFilter>('all');
  const [sortBy, setSortBy] = useState<RiderRatingSortKey>('average');
  const [visibleLimit, setVisibleLimit] = useState(DEFAULT_PAGE_SIZE);
  const [expandedRiderId, setExpandedRiderId] = useState<string | null>(
    riders[0]?.id ?? 'rider-1'
  );

  const overview = useMemo(
    () =>
      computeRiderRatings(riders, history, {
        activeProfile,
        search,
        filter,
        sortBy,
      }),
    [riders, history, activeProfile, search, filter, sortBy]
  );

  const visibleEntries = useMemo(
    () => overview.entries.slice(0, visibleLimit),
    [overview.entries, visibleLimit]
  );
  const hasMoreLocal = visibleLimit < overview.entries.length;

  const tierLabelMap: Record<'excellent' | 'good' | 'watchlist' | 'new', string> = {
    excellent: isAr ? 'متميز' : 'Top Rated',
    good: isAr ? 'جيد' : 'Good Standing',
    watchlist: isAr ? 'يحتاج مراجعة' : 'Watchlist',
    new: isAr ? 'جديد' : 'Unrated',
  };

  const tierStyleMap: Record<'excellent' | 'good' | 'watchlist' | 'new', string> = {
    excellent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    good: 'bg-slate-100 text-slate-700 border-slate-200',
    watchlist: 'bg-amber-50 text-amber-800 border-amber-200',
    new: 'bg-slate-50 text-slate-500 border-slate-200',
  };

  return (
    <section
      data-testid="admin-rider-ratings-panel"
      className="flex flex-col gap-5"
      aria-label={isAr ? 'نظام تصنيف وتقييمات الركاب' : 'Rider Ratings System'}
    >
      {/* Header Row */}
      <div className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0E6B6D]">
              <Database className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? 'قاعدة بيانات المستخدمين · محسوب من الرحلات المكتملة فقط'
                  : 'Users Database · Calculated Strictly from Completed Trips'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-[#072E33] mt-1">
              {isAr ? 'تصنيف ومتوسط تقييمات الركاب' : 'Rider Ratings & Completed-Trip Averages'}
            </h2>
            <p className="text-xs text-[#537377] mt-0.5">
              {isAr
                ? 'يعرض متوسط تقييم كل راكب بدقة استناداً إلى الرحلات المكتملة، مع إمكانية تقييم الركاب ومزامنة التقييم مع قاعدة بيانات المستخدمين.'
                : 'Displays each rider average rating strictly from completed trips, with live rating updates synced to the users database.'}
            </p>
          </div>

          {onSyncFirestoreRiders && (
            <button
              type="button"
              data-testid="sync-firestore-riders-btn"
              disabled={syncingFirestore}
              onClick={onSyncFirestoreRiders}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] hover:border-[#0E6B6D] text-xs font-bold text-[#072E33] inline-flex items-center justify-center gap-2 self-start sm:self-center shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#0E6B6D] ${syncingFirestore ? 'animate-spin' : ''}`}
              />
              <span>
                {syncingFirestore
                  ? isAr
                    ? 'جاري المزامنة...'
                    : 'Syncing...'
                  : firestoreSyncCount > 0
                  ? isAr
                    ? `متزامن (${firestoreSyncCount} مستخدم)`
                    : `Synced (${firestoreSyncCount} users)`
                  : isAr
                  ? 'مزامنة قاعدة المستخدمين'
                  : 'Sync Users DB'}
              </span>
            </button>
          )}
        </div>

        {/* 4-Column Flat KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl border border-[#E5ECEA] bg-[#F8FAF9] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#537377]">
              <span>{isAr ? 'متوسط تقييم الركاب' : 'Avg Rider Rating'}</span>
              <Star className="w-4 h-4 text-[#F5820D] fill-[#F5820D]" />
            </div>
            <p
              data-testid="rider-ratings-kpi-overall"
              className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-1.5"
            >
              {overview.overallAverageRating.toFixed(2)}
              <span className="text-xs font-semibold text-[#537377] ms-1">/ 5.00</span>
            </p>
            <p className="text-[11px] text-[#537377] mt-0.5 font-mono-tabular">
              {isAr
                ? `من ${overview.totalRatedTrips} تقييم مكتمل`
                : `Across ${overview.totalRatedTrips} rated trips`}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5ECEA] bg-[#F8FAF9] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#537377]">
              <span>{isAr ? 'الرحلات المكتملة' : 'Completed Trips'}</span>
              <CheckCircle2 className="w-4 h-4 text-[#0E6B6D]" />
            </div>
            <p
              data-testid="rider-ratings-kpi-trips"
              className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-1.5"
            >
              {overview.totalCompletedTrips}
            </p>
            <p className="text-[11px] text-[#537377] mt-0.5 font-mono-tabular">
              {isAr
                ? `${overview.totalRiders} راكب مسجل`
                : `${overview.totalRiders} registered riders`}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5ECEA] bg-[#F8FAF9] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#537377]">
              <span>{isAr ? 'الأعلى تقييماً' : 'Top-Rated Rider'}</span>
              <Award className="w-4 h-4 text-emerald-700" />
            </div>
            <p
              data-testid="rider-ratings-kpi-top"
              className="text-base font-extrabold text-[#072E33] mt-1.5 truncate"
            >
              {overview.topRatedRider ? overview.topRatedRider.rider.name : '—'}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold font-mono-tabular mt-0.5">
              {overview.topRatedRider && overview.topRatedRider.averageRating !== null
                ? `${overview.topRatedRider.averageRating.toFixed(2)} ★ · ${
                    overview.topRatedRider.completedTripsCount
                  } ${isAr ? 'رحلة' : 'trips'}`
                : isAr
                ? 'بانتظار رحلات مكتملة'
                : 'Awaiting completed trips'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5ECEA] bg-[#F8FAF9] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#537377]">
              <span>{isAr ? 'تحت المراجعة (< 4.0)' : 'Watchlist (< 4.0)'}</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  overview.watchlistCount > 0 ? 'text-amber-600' : 'text-[#678285]'
                }`}
              />
            </div>
            <p
              data-testid="rider-ratings-kpi-watchlist"
              className={`text-2xl font-extrabold font-mono-tabular mt-1.5 ${
                overview.watchlistCount > 0 ? 'text-amber-700' : 'text-[#072E33]'
              }`}
            >
              {overview.watchlistCount}
            </p>
            <p className="text-[11px] text-[#537377] mt-0.5">
              {overview.watchlistCount > 0
                ? isAr
                  ? 'يتطلب متابعة جودة السلوك'
                  : 'Needs conduct review'
                : isAr
                ? 'جميع الركاب ضمن المعيار'
                : 'All riders meet standard'}
            </p>
          </div>
        </div>

        {/* Search, Filter & Sort Toolbar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-[#EBF0EF]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#678285] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              data-testid="rider-ratings-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr ? 'ابحث باسم الراكب أو رقم الهاتف...' : 'Search rider by name or phone...'
              }
              className="w-full min-h-[40px] ps-10 pe-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] placeholder:text-[#7B9598]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all' as const, label: isAr ? 'الكل' : 'All' },
                { id: 'top' as const, label: isAr ? 'متميز ≥ 4.5' : 'Top ≥ 4.5' },
                { id: 'watchlist' as const, label: isAr ? 'مراجعة < 4.0' : 'Watchlist < 4.0' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                data-testid={`rider-filter-${btn.id}`}
                onClick={() => setFilter(btn.id)}
                className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold transition-colors ${
                  filter === btn.id
                    ? 'bg-[#072E33] text-white border-[#072E33]'
                    : 'bg-white text-[#476467] border-[#D4E0DE] hover:border-[#0E6B6D]'
                }`}
              >
                {btn.label}
              </button>
            ))}

            <select
              aria-label={isAr ? 'ترتيب الركاب' : 'Sort riders'}
              data-testid="rider-ratings-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as RiderRatingSortKey)}
              className="min-h-[36px] px-3 rounded-lg border border-[#D4E0DE] bg-white text-xs font-semibold text-[#072E33]"
            >
              <option value="average">{isAr ? 'ترتيب: الأعلى تقييماً' : 'Sort: Highest Rating'}</option>
              <option value="trips">{isAr ? 'ترتيب: الأكثر رحلات' : 'Sort: Most Completed Trips'}</option>
              <option value="name">{isAr ? 'ترتيب: الاسم' : 'Sort: Name'}</option>
            </select>
          </div>
        </div>

        {/* Error state with Retry (Rule 5: Mobile-First Loading UX) */}
        {firestoreSyncError && (
          <div
            role="alert"
            data-testid="rider-sync-error-banner"
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-medium">{firestoreSyncError}</span>
            </div>
            {onSyncFirestoreRiders && (
              <button
                type="button"
                data-testid="rider-sync-retry-btn"
                disabled={syncingFirestore}
                onClick={onSyncFirestoreRiders}
                className="min-h-[32px] px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold transition-colors disabled:opacity-60"
              >
                {isAr ? 'إعادة المحاولة' : 'Retry'}
              </button>
            )}
          </div>
        )}

        {/* Riders Average Ratings Directory Table */}
        <div className="overflow-x-auto -mx-5 px-5">
          <table
            data-testid="rider-ratings-table"
            className="w-full border-collapse text-start min-w-[680px]"
          >
            <thead>
              <tr className="border-y border-[#E5ECEA] bg-[#F8FAF9] text-[11px] font-bold text-[#537377]">
                <th className="py-2.5 px-3 text-start">{isAr ? 'الراكب' : 'Rider'}</th>
                <th className="py-2.5 px-3 text-start">
                  {isAr ? 'الرحلات المكتملة' : 'Completed Trips'}
                </th>
                <th className="py-2.5 px-3 text-start">
                  {isAr ? 'متوسط التقييم' : 'Average Rating'}
                </th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'التصنيف' : 'Standing'}</th>
                <th className="py-2.5 px-3 text-end">{isAr ? 'التفاصيل والتقييم' : 'Rate & Trips'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBF0EF]">
              {syncingFirestore && visibleEntries.length === 0 ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr
                    key={`skeleton-${idx}`}
                    data-testid="rider-ratings-skeleton-row"
                    className="animate-pulse"
                  >
                    <td className="py-3.5 px-3">
                      <div className="h-4 w-32 bg-slate-200 rounded mb-1.5" />
                      <div className="h-3 w-24 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-4 w-10 bg-slate-200 rounded mb-1.5" />
                      <div className="h-3 w-16 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-4 w-24 bg-slate-200 rounded mb-1.5" />
                      <div className="h-1.5 w-32 bg-slate-100 rounded-full" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-5 w-16 bg-slate-200 rounded-md" />
                    </td>
                    <td className="py-3.5 px-3 text-end">
                      <div className="h-8 w-24 bg-slate-200 rounded-lg ms-auto" />
                    </td>
                  </tr>
                ))
              ) : visibleEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#537377]">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="w-5 h-5 text-[#7B9598]" />
                      <span>
                        {isAr
                          ? 'لا يوجد ركاب مطابقون لمعايير البحث الحالية.'
                          : 'No riders match the current search or filter.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                visibleEntries.map((entry) => {
                  const isExpanded = expandedRiderId === entry.rider.id;
                  const avg = entry.averageRating;
                  const pct = avg !== null ? Math.min(100, Math.round((avg / 5) * 100)) : 0;
                  const barColor =
                    entry.tier === 'watchlist'
                      ? 'bg-amber-500'
                      : entry.tier === 'excellent'
                      ? 'bg-[#0E6B6D]'
                      : 'bg-slate-600';

                  return (
                    <React.Fragment key={entry.rider.id}>
                      <tr
                        data-testid={`rider-rating-row-${entry.rider.id}`}
                        className="hover:bg-[#FAFDFC] transition-colors"
                      >
                        <td className="py-3.5 px-3 align-middle">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#072E33]">
                                {entry.rider.name}
                              </span>
                              <span className="text-[10px] font-semibold text-[#678285] border border-[#DCE5E3] rounded px-1.5 py-0.5">
                                {entry.rider.source === 'firestore'
                                  ? 'Firestore'
                                  : isAr
                                  ? 'قاعدة محلية'
                                  : 'Local DB'}
                              </span>
                            </div>
                            <span
                              dir="ltr"
                              className="text-xs font-mono-tabular text-[#537377] mt-0.5 text-start"
                            >
                              {entry.rider.phone}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <div className="flex flex-col">
                            <span
                              data-testid={`rider-completed-trips-${entry.rider.id}`}
                              className="text-sm font-extrabold font-mono-tabular text-[#072E33]"
                            >
                              {entry.completedTripsCount}
                            </span>
                            <span className="text-[11px] text-[#537377] font-mono-tabular">
                              {isAr
                                ? `${entry.ratedTripsCount} رحلة مُقيَّمة`
                                : `${entry.ratedTripsCount} rated`}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <div className="flex flex-col gap-1 min-w-[150px]">
                            <div className="flex items-center gap-2">
                              <span
                                data-testid={`rider-avg-rating-${entry.rider.id}`}
                                className="text-base font-extrabold font-mono-tabular text-[#072E33]"
                              >
                                {avg !== null ? avg.toFixed(2) : '—'}
                              </span>
                              <div
                                className="flex items-center gap-0.5"
                                aria-label={
                                  avg !== null
                                    ? isAr
                                      ? `متوسط التقييم ${avg.toFixed(2)} من 5`
                                      : `Average rating ${avg.toFixed(2)} out of 5`
                                    : isAr
                                    ? 'لا يوجد تقييم بعد'
                                    : 'No rating yet'
                                }
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3.5 h-3.5 ${
                                      avg !== null && star <= Math.round(avg)
                                        ? 'text-[#F5820D] fill-[#F5820D]'
                                        : 'text-slate-200 fill-slate-200'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="w-32 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                              tierStyleMap[entry.tier]
                            }`}
                          >
                            {tierLabelMap[entry.tier]}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 align-middle text-end">
                          <button
                            type="button"
                            data-testid={`rider-expand-btn-${entry.rider.id}`}
                            onClick={() =>
                              setExpandedRiderId(isExpanded ? null : entry.rider.id)
                            }
                            className="min-h-[34px] px-3 rounded-lg border border-[#D4E0DE] bg-white hover:border-[#0E6B6D] text-xs font-bold text-[#072E33] inline-flex items-center gap-1.5"
                          >
                            <span>{isAr ? 'تقييم الرحلات' : 'Rate Trips'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr
                          data-testid={`rider-rating-details-${entry.rider.id}`}
                          className="bg-[#F8FAF9]"
                        >
                          <td colSpan={5} className="p-4">
                            <div className="flex flex-col gap-3">
                              {/* Completed Trips List for This Rider */}
                              {entry.completedRides.length > 0 && (
                                <div className="flex flex-col gap-2">
                                  <p className="text-xs font-bold text-[#072E33]">
                                    {isAr
                                      ? `الرحلات المكتملة المسجلة (${entry.completedRides.length}) — اضغط على النجوم لتحديث تقييم الراكب:`
                                      : `Recorded Completed Trips (${entry.completedRides.length}) — Click stars to update rider rating:`}
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {entry.completedRides.map((ride) => (
                                      <div
                                        key={ride.id}
                                        className="rounded-xl border border-[#DCE5E3] bg-white p-3 flex items-center justify-between gap-3"
                                      >
                                        <div className="min-w-0">
                                          <p className="text-xs font-bold text-[#072E33] truncate">
                                            {ride.pickup} ← {ride.destination}
                                          </p>
                                          <p className="text-[11px] text-[#537377] mt-0.5">
                                            {isAr ? 'الكابتن:' : 'Captain:'} {ride.driverName} ·{' '}
                                            <span className="font-mono-tabular">
                                              {ride.fareAmount} {ride.currency}
                                            </span>{' '}
                                            · {ride.timestamp}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                          {[1, 2, 3, 4, 5].map((star) => {
                                            const active =
                                              typeof ride.riderRating === 'number' &&
                                              star <= ride.riderRating;
                                            return (
                                              <button
                                                key={star}
                                                type="button"
                                                data-testid={`rate-ride-${ride.id}-star-${star}`}
                                                onClick={() => onRateRiderOnRide(ride.id, star)}
                                                aria-label={
                                                  isAr
                                                    ? `تقييم الراكب ${star} نجوم على رحلة ${ride.id}`
                                                    : `Rate rider ${star} stars on ride ${ride.id}`
                                                }
                                                className="w-7 h-7 rounded-md hover:bg-amber-50 flex items-center justify-center transition-colors"
                                              >
                                                <Star
                                                  className={`w-4 h-4 ${
                                                    active
                                                      ? 'text-[#F5820D] fill-[#F5820D]'
                                                      : 'text-slate-300'
                                                  }`}
                                                />
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Direct Completed-Trip Rating Action (Updates Users DB Aggregates) */}
                              <div className="rounded-xl border border-[#DCE5E3] bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs font-bold text-[#072E33]">
                                    {isAr
                                      ? 'إضافة تقييم جديد لرحلة مكتملة في سجل الراكب'
                                      : 'Log a New Completed-Trip Rating to Users DB'}
                                  </p>
                                  <p className="text-[11px] text-[#537377] mt-0.5 font-mono-tabular">
                                    {isAr
                                      ? `الإجمالي الحالي: ${entry.ratingSum} نقطة ÷ ${entry.ratedTripsCount} رحلة مكتملة`
                                      : `Current totals: ${entry.ratingSum} pts ÷ ${entry.ratedTripsCount} completed trips`}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      data-testid={`direct-rate-rider-${entry.rider.id}-star-${star}`}
                                      onClick={() => onAddDirectRiderRating(entry.rider.id, star)}
                                      className="min-h-[34px] px-2.5 rounded-lg border border-[#D4E0DE] hover:border-[#F5820D] hover:bg-amber-50 text-xs font-bold font-mono-tabular text-[#072E33] inline-flex items-center gap-1 transition-colors"
                                    >
                                      <span>{star}</span>
                                      <Star className="w-3.5 h-3.5 text-[#F5820D] fill-[#F5820D]" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Bounded Cursor Pagination Footer (Rule 2) */}
        {(hasMoreLocal || hasMoreFirestoreRiders) && (
          <div className="pt-3 border-t border-[#EBF0EF] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono-tabular text-[#537377]">
              {isAr
                ? `عرض ${visibleEntries.length} من أصل ${overview.entries.length} راكب`
                : `Showing ${visibleEntries.length} of ${overview.entries.length} riders`}
            </span>
            <div className="flex items-center gap-2">
              {hasMoreLocal && (
                <button
                  type="button"
                  data-testid="rider-ratings-load-more-local"
                  onClick={() => setVisibleLimit((prev) => prev + DEFAULT_PAGE_SIZE)}
                  className="min-h-[36px] px-4 rounded-xl border border-[#D4E0DE] bg-white hover:border-[#0E6B6D] text-xs font-bold text-[#072E33] transition-colors"
                >
                  {isAr ? `عرض ${DEFAULT_PAGE_SIZE} إضافيين` : `Show ${DEFAULT_PAGE_SIZE} more`}
                </button>
              )}
              {hasMoreFirestoreRiders && onLoadMoreFirestoreRiders && (
                <button
                  type="button"
                  data-testid="rider-ratings-load-more-firestore"
                  disabled={syncingFirestore}
                  onClick={onLoadMoreFirestoreRiders}
                  className="min-h-[36px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-bold transition-colors disabled:opacity-60"
                >
                  {syncingFirestore
                    ? isAr
                      ? 'جاري التحميل...'
                      : 'Loading...'
                    : isAr
                    ? 'تحميل الصفحة التالية من Firestore'
                    : 'Load Next Firestore Page'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
