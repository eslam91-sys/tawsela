import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  Car,
  DollarSign,
  Headphones,
  KeyRound,
  Landmark,
  MessageCircle,
  Radio,
  Sliders,
  Users,
} from 'lucide-react';
import type {
  ActiveRide,
  AdminAuditEntry,
  AdminDepartment,
  AdminMetrics,
  AdminPortalSectionId,
  GlobalAppControlConfig,
  PromoCodeRecord,
  SafetyAudioSession,
  StudioLanguage,
} from '../../types/tawseela.ts';
import { ALL_ADMIN_PERMISSIONS, getDepartmentPermissions } from '../../utils/tawseela.ts';

interface AdminOverviewPanelProps {
  lang: StudioLanguage;
  metrics: AdminMetrics;
  departments: AdminDepartment[];
  globalControl: GlobalAppControlConfig;
  promoCodes: PromoCodeRecord[];
  auditLogs: AdminAuditEntry[];
  activeRide: ActiveRide | null;
  safetySessions: SafetyAudioSession[];
  monitorAlertCount?: number;
  unreadSupportChats?: number;
  onSelectSection: (section: AdminPortalSectionId) => void;
  onOpenDepartment: (deptId: string) => void;
  onOpenDepartmentPermissions: (deptId: string | null) => void;
}

export const AdminOverviewPanel: React.FC<AdminOverviewPanelProps> = ({
  lang,
  metrics,
  departments,
  globalControl,
  promoCodes,
  auditLogs,
  activeRide,
  safetySessions,
  monitorAlertCount = 0,
  unreadSupportChats = 0,
  onSelectSection,
  onOpenDepartment,
  onOpenDepartmentPermissions,
}) => {
  const isAr = lang === 'ar';
  const currencyLabel = isAr ? 'ج.م' : 'EGP';
  const activeDepartments = departments.filter((d) => d.status === 'active');
  const totalStaff = departments.reduce((sum, d) => sum + d.staffCount, 0);
  const totalBudget = departments.reduce((sum, d) => sum + d.monthlyBudgetEgp, 0);
  const activePromos = promoCodes.filter((p) => p.active).length;
  const activeSosCount = safetySessions.filter((s) => s.alertLevel === 'sos').length;
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;

  // Build concise, genuinely actionable attention items
  const urgentItems: Array<{
    id: string;
    label: string;
    actionLabel: string;
    tone: 'critical' | 'warning' | 'info';
    onClick: () => void;
  }> = [];

  if (activeSosCount > 0) {
    urgentItems.push({
      id: 'sos',
      label: isAr
        ? `${activeSosCount} بلاغ طوارئ SOS نشط يتطلب تدخلاً فورياً`
        : `${activeSosCount} active SOS alert requires immediate action`,
      actionLabel: isAr ? 'فتح البث الصوتي' : 'Open Safety Audio',
      tone: 'critical',
      onClick: () => onSelectSection('safety-audio'),
    });
  }
  if (globalControl.maintenanceMode) {
    urgentItems.push({
      id: 'maintenance',
      label: isAr
        ? 'وضع الصيانة مفعّل حالياً — تطبيق الركاب متوقف مؤقتاً'
        : 'Maintenance mode is active — rider app is paused',
      actionLabel: isAr ? 'إعدادات الصيانة' : 'Maintenance Settings',
      tone: 'warning',
      onClick: () => onSelectSection('global-control'),
    });
  }
  if (unreadSupportChats > 0) {
    urgentItems.push({
      id: 'unread-chat',
      label: isAr
        ? `${unreadSupportChats} رسالة جديدة في الشات المباشر بانتظار الرد`
        : `${unreadSupportChats} unread live chat messages awaiting reply`,
      actionLabel: isAr ? 'الرد الآن' : 'Reply Now',
      tone: 'info',
      onClick: () => onSelectSection('live-chat'),
    });
  }
  if (metrics.openTickets > 0) {
    urgentItems.push({
      id: 'open-tickets',
      label: isAr
        ? `${metrics.openTickets} تذكرة دعم فني مفتوحة قيد المتابعة`
        : `${metrics.openTickets} open support ticket pending review`,
      actionLabel: isAr ? 'مراجعة التذاكر' : 'Review Tickets',
      tone: 'warning',
      onClick: () => onSelectSection('tickets'),
    });
  }
  if (activeRide) {
    urgentItems.push({
      id: 'active-ride',
      label: isAr
        ? `رحلة جارية الآن: ${activeRide.pickup} ← ${activeRide.destination}`
        : `Live ride in progress: ${activeRide.pickup} → ${activeRide.destination}`,
      actionLabel: isAr ? 'متابعة الرحلة' : 'Track Ride',
      tone: 'info',
      onClick: () => onSelectSection('operations'),
    });
  }

  const quickLaunchCards: Array<{
    id: string;
    section: AdminPortalSectionId;
    title: string;
    description: string;
    metric: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'ops',
      section: 'operations',
      title: isAr ? 'الرحلات والأسطول' : 'Rides & Fleet',
      description: isAr
        ? 'إدارة الرحلات النشطة وسجل الرحلات وتوفر الكباتن'
        : 'Monitor live trips, trip logs, and captain dispatch',
      metric: isAr
        ? `${metrics.activeCaptains} كابتن متاح · ${metrics.totalRides} رحلة`
        : `${metrics.activeCaptains} active captains · ${metrics.totalRides} rides`,
      icon: Car,
    },
    {
      id: 'chat',
      section: 'live-chat',
      title: isAr ? 'الشات المباشر والدعم' : 'Live Chat & Support',
      description: isAr
        ? 'التواصل الفوري مع الركاب والكباتن ومعالجة البلاغات'
        : 'Real-time customer conversations and issue resolution',
      metric: isAr
        ? `${unreadSupportChats} غير مقروء · ${metrics.openTickets} تذكرة`
        : `${unreadSupportChats} unread · ${metrics.openTickets} open tickets`,
      icon: MessageCircle,
    },
    {
      id: 'departments',
      section: 'departments',
      title: isAr ? 'الأقسام والموظفون' : 'Departments & Staff',
      description: isAr
        ? 'تنظيم الأقسام الإدارية وإضافة الموظفين وتوزيع المهام'
        : 'Manage departments, staff rosters, and operational tasks',
      metric: isAr
        ? `${activeDepartments.length} قسم نشط · ${totalStaff} موظف`
        : `${activeDepartments.length} active depts · ${totalStaff} staff`,
      icon: Building2,
    },
    {
      id: 'permissions',
      section: 'permissions',
      title: isAr ? 'إدارة الصلاحيات (RBAC)' : 'Access Permissions (RBAC)',
      description: isAr
        ? 'تحديد صلاحيات كل قسم والتحكم في مصفوفة الوصول الشاملة'
        : 'Configure granular permissions and access matrix',
      metric: isAr
        ? `${ALL_ADMIN_PERMISSIONS.length} صلاحية تفصيلية`
        : `${ALL_ADMIN_PERMISSIONS.length} granular permissions`,
      icon: KeyRound,
    },
    {
      id: 'pricing',
      section: 'pricing',
      title: isAr ? 'التسعير والعروض' : 'Pricing & Promos',
      description: isAr
        ? 'ضبط تعريفة الكيلومتر ومعامل الذروة وأكواد الخصم'
        : 'Adjust base fares, surge multipliers, and promo codes',
      metric: isAr
        ? `ذروة ×${globalControl.surgeMultiplier} · ${activePromos} أكواد`
        : `${globalControl.surgeMultiplier}x surge · ${activePromos} promos`,
      icon: DollarSign,
    },
    {
      id: 'company',
      section: 'company-info',
      title: isAr ? 'معلومات الشركة والملف التعريفي' : 'Company Profile & PDF',
      description: isAr
        ? 'تحديث بيانات الشركة والفروع وتصدير الملف الرسمي PDF'
        : 'Update company details, branches, and branded PDF',
      metric: isAr ? 'البيانات الرسمية والفروع' : 'Official profile & branches',
      icon: Landmark,
    },
  ];

  return (
    <div className="flex flex-col gap-6" data-testid="admin-overview-panel">
      {/* Focused Executive Header (1 Primary Action + 1 Secondary Link) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr ? 'لوحة القيادة اليومية · نظام الإدارة المستقل' : 'Daily Command Hub · Standalone Admin'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight text-balance">
            {isAr
              ? `مركز إدارة ${globalControl.appNameAr}`
              : `${globalControl.appNameEn} Admin Hub`}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isAr
              ? 'وصول مباشر إلى التشغيل اليومي، خدمة العملاء، الأقسام والموظفين، وإدارة الصلاحيات.'
              : 'Direct access to live operations, customer support, departments, staff, and RBAC permissions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="overview-open-sysadmin-monitor-btn"
            onClick={() => onSelectSection('sysadmin-monitor')}
            className="min-h-[42px] px-4 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Activity className="w-4 h-4" />
            <span>{isAr ? 'متابعة مسئول النظام' : 'System Admin Monitor'}</span>
            {monitorAlertCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-white/20 text-[11px] font-mono-tabular">
                {monitorAlertCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="overview-open-permissions-btn"
            onClick={() => onOpenDepartmentPermissions(null)}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white hover:border-slate-900 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <KeyRound className="w-4 h-4 text-[#0E6B6D]" />
            <span>{isAr ? 'إدارة الصلاحيات' : 'Permissions'}</span>
          </button>
        </div>
      </div>

      {/* Actionable Attention Strip (only when live items need action) */}
      {urgentItems.length > 0 && (
        <section
          aria-label={isAr ? 'بنود تحتاج متابعة فورية' : 'Items needing attention'}
          data-testid="overview-urgent-strip"
          className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                {isAr
                  ? `بنود تحتاج متابعة الآن (${urgentItems.length})`
                  : `Needs Attention Now (${urgentItems.length})`}
              </span>
            </p>
            <button
              type="button"
              onClick={() => onSelectSection('sysadmin-monitor')}
              className="text-xs font-bold text-[#0E6B6D] hover:underline whitespace-nowrap"
            >
              {isAr ? 'عرض كل التنبيهات' : 'View All Alerts'}
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {urgentItems.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="py-2 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <p className="text-xs sm:text-sm font-medium text-slate-800 flex items-center gap-2">
                  <span
                    className={`font-bold text-xs shrink-0 ${
                      item.tone === 'critical'
                        ? 'text-red-600'
                        : item.tone === 'warning'
                        ? 'text-amber-700'
                        : 'text-[#0E6B6D]'
                    }`}
                  >
                    {item.tone === 'critical'
                      ? isAr
                        ? 'عاجل ·'
                        : 'Urgent ·'
                      : item.tone === 'warning'
                      ? isAr
                        ? 'تنبيه ·'
                        : 'Alert ·'
                      : isAr
                      ? 'نشط ·'
                      : 'Live ·'}
                  </span>
                  <span>{item.label}</span>
                </p>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="min-h-[32px] px-3 rounded-lg border border-slate-200 hover:border-slate-900 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 inline-flex items-center gap-1 whitespace-nowrap self-start sm:self-auto shrink-0"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 Interactive Clickable Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" data-testid="overview-kpi-grid">
        <button
          type="button"
          data-testid="kpi-card-fleet"
          onClick={() => onSelectSection('captains')}
          className="bg-white border border-slate-200 hover:border-[#0E6B6D] rounded-2xl p-4 text-start transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isAr ? 'الأسطول والرحلات' : 'Fleet & Rides'}</span>
            <Car className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-2">
            {metrics.activeCaptains}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums flex items-center justify-between gap-1">
            <span className="truncate">
              {activeRide
                ? isAr
                  ? 'كابتن متاح · 1 رحلة حية'
                  : 'captains · 1 live ride'
                : isAr
                ? `كابتن متاح · ${metrics.totalRides} رحلة`
                : `captains · ${metrics.totalRides} rides`}
            </span>
            <ArrowIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0E6B6D] shrink-0" />
          </p>
        </button>

        <button
          type="button"
          data-testid="kpi-card-revenue"
          onClick={() => onSelectSection('pricing')}
          className="bg-white border border-slate-200 hover:border-[#0E6B6D] rounded-2xl p-4 text-start transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-2">
            {metrics.totalRevenue} {currencyLabel}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums flex items-center justify-between gap-1">
            <span className="truncate">
              {isAr
                ? `${metrics.completedRides} مكتملة · ذروة ×${globalControl.surgeMultiplier}`
                : `${metrics.completedRides} completed · ${globalControl.surgeMultiplier}x`}
            </span>
            <ArrowIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0E6B6D] shrink-0" />
          </p>
        </button>

        <button
          type="button"
          data-testid="kpi-card-support"
          onClick={() => onSelectSection(unreadSupportChats > 0 ? 'live-chat' : 'tickets')}
          className="bg-white border border-slate-200 hover:border-[#0E6B6D] rounded-2xl p-4 text-start transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isAr ? 'الدعم والأمان الصوتي' : 'Support & Safety'}</span>
            <Headphones className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-2">
            {metrics.openTickets}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums flex items-center justify-between gap-1">
            <span className="truncate">
              {isAr
                ? `تذكرة · ${unreadSupportChats} شات · ${safetySessions.length} بث`
                : `tickets · ${unreadSupportChats} chat · ${safetySessions.length} audio`}
            </span>
            <ArrowIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0E6B6D] shrink-0" />
          </p>
        </button>

        <button
          type="button"
          data-testid="kpi-card-departments"
          onClick={() => onSelectSection('departments')}
          className="bg-white border border-slate-200 hover:border-[#0E6B6D] rounded-2xl p-4 text-start transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isAr ? 'الأقسام والموظفون' : 'Departments & Staff'}</span>
            <Building2 className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-2">
            {activeDepartments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums flex items-center justify-between gap-1">
            <span className="truncate">
              {isAr
                ? `${departments.length} إجمالي · ${totalStaff} موظف`
                : `${departments.length} total · ${totalStaff} staff`}
            </span>
            <ArrowIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0E6B6D] shrink-0" />
          </p>
        </button>
      </div>

      {/* Daily Operations Quick Launchpad */}
      <section className="flex flex-col gap-3" data-testid="overview-quick-launchpad">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">
            {isAr ? 'اختصارات العمل اليومي' : 'Daily Operations Launchpad'}
          </h2>
          <p className="text-xs text-slate-500 hidden sm:block">
            {isAr
              ? 'اضغط على أي بطاقة للانتقال الفوري إلى لوحة العمل المختصة'
              : 'Click any workspace to jump straight into action'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickLaunchCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`overview-launch-${card.id}`}
                onClick={() => onSelectSection(card.section)}
                className="bg-white border border-slate-200 hover:border-slate-900 rounded-xl p-4 text-start flex flex-col justify-between gap-3 transition-colors group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-[#0E6B6D] text-slate-700 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowIcon className="w-4 h-4 text-slate-300 group-hover:text-slate-900 shrink-0 transition-colors" />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">{card.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <p className="text-[11px] font-semibold tabular-nums text-[#0E6B6D] pt-2 border-t border-slate-100">
                  {card.metric}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Administrative Departments Directory + System State & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Departments Quick Directory */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isAr ? 'الأقسام الإدارية النشطة' : 'Administrative Departments'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'افتح ملف أي قسم وموظفيه، أو انتقل مباشرة لتعديل صلاحياته.'
                  : 'Open any department profile and staff roster, or jump directly to its RBAC permissions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('departments')}
              className="text-xs font-bold text-[#0E6B6D] hover:underline whitespace-nowrap"
            >
              {isAr ? 'إدارة كل الأقسام' : 'Manage All'}
            </button>
          </div>

          {departments.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">
                {isAr
                  ? 'لم يتم إنشاء أقسام إدارية بعد.'
                  : 'No administrative departments created yet.'}
              </p>
              <button
                type="button"
                onClick={() => onSelectSection('departments')}
                className="mt-3 min-h-[40px] px-4 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                {isAr ? 'إنشاء أول قسم إداري' : 'Create First Department'}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {departments.map((dept) => {
                const openTasks = dept.tasks.filter((t) => t.status === 'open').length;
                const permsCount = getDepartmentPermissions(dept).length;
                return (
                  <div
                    key={dept.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: dept.accentColor }}
                          aria-hidden="true"
                        />
                        <span className="font-bold text-slate-700">{dept.code}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            dept.status === 'active'
                              ? 'text-emerald-700 font-semibold'
                              : 'text-amber-700 font-semibold'
                          }
                        >
                          {dept.status === 'active'
                            ? isAr
                              ? 'نشط'
                              : 'Active'
                            : isAr
                            ? 'موقوف'
                            : 'Paused'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {dept.staffCount} {isAr ? 'موظف' : 'staff'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0E6B6D] font-semibold">
                          {permsCount}/{ALL_ADMIN_PERMISSIONS.length}{' '}
                          {isAr ? 'صلاحية' : 'perms'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">
                        {isAr ? dept.nameAr : dept.nameEn}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isAr ? 'المدير:' : 'Lead:'} {dept.managerName} · {openTasks}{' '}
                        {isAr ? 'مهام مفتوحة' : 'open tasks'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={() => onOpenDepartmentPermissions(dept.id)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 hover:border-[#0E6B6D] text-xs font-semibold text-slate-700 hover:text-[#0E6B6D] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>{isAr ? 'الصلاحيات' : 'Access'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDepartment(dept.id)}
                        className="min-h-[34px] px-3 rounded-lg bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <span>{isAr ? 'فتح القسم' : 'Open'}</span>
                        <ArrowIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Compact System Status + Recent Activity */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Global Control Snapshot */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#0E6B6D]" />
                <span>{isAr ? 'حالة التطبيق الشاملة' : 'Global App Status'}</span>
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('global-control')}
                className="text-xs font-bold text-[#0E6B6D] hover:underline whitespace-nowrap"
              >
                {isAr ? 'تعديل' : 'Configure'}
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'حالة التشغيل' : 'Service Status'}</span>
                <span
                  className={`font-bold ${
                    globalControl.maintenanceMode ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {globalControl.maintenanceMode
                    ? isAr
                      ? 'وضع الصيانة مفعّل'
                      : 'Maintenance Active'
                    : isAr
                    ? 'يعمل بشكل طبيعي'
                    : 'Operational'}
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isAr ? 'الأمان الصوتي والتسجيل' : 'Safety & Signup'}</span>
                </span>
                <span className="font-semibold text-slate-800">
                  {globalControl.safetyAudioRequired
                    ? isAr
                      ? 'صوت مفعّل'
                      : 'Audio On'
                    : isAr
                    ? 'اختياري'
                    : 'Optional'}{' '}
                  ·{' '}
                  {globalControl.allowNewRegistrations
                    ? isAr
                      ? 'التسجيل مفتوح'
                      : 'Open'
                    : isAr
                    ? 'مغلق'
                    : 'Closed'}
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isAr ? 'ميزانية الأقسام الشهرية' : 'Monthly Dept Budget'}</span>
                </span>
                <span className="font-bold font-mono-tabular text-slate-900">
                  {totalBudget.toLocaleString('en-US')} {currencyLabel}
                </span>
              </div>
            </div>
          </section>

          {/* Recent Audit Activity */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900">
                {isAr ? 'أحدث عمليات الإدارة' : 'Recent Admin Activity'}
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('audit-log')}
                className="text-xs font-bold text-[#0E6B6D] hover:underline whitespace-nowrap"
              >
                {isAr ? 'السجل الكامل' : 'Full Log'}
              </button>
            </div>

            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {isAr ? 'لا توجد عمليات مسجلة بعد.' : 'No admin events recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {auditLogs.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700 truncate">
                        {entry.departmentLabel}
                      </span>
                      <span className="font-mono-tabular shrink-0">{entry.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-800 mt-0.5 leading-relaxed">
                      {isAr ? entry.actionAr : entry.actionEn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
