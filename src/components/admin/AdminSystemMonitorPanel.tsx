import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Headphones,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ActiveRide,
  AdminAuditEntry,
  AdminDepartment,
  AdminPortalSectionId,
  CaptainRecord,
  DepartmentEmployeeRole,
  GlobalAppControlConfig,
  RideHistoryItem,
  RiderAccountRecord,
  SafetyAudioSession,
  StudioLanguage,
  SupportTicket,
  SysAdminAlertSeverity,
  SysAdminFollowUpItem,
  SysAdminFollowUpPriority,
  SysAdminFollowUpStatus,
  SysAdminMonitorAlert,
} from '../../types/tawseela.ts';
import {
  ADMIN_MODULE_CATALOG,
  ALL_ADMIN_PERMISSIONS,
  buildSystemMonitorCsv,
  buildSystemMonitorSnapshot,
  validateSysAdminFollowUpInput,
  type SysAdminFollowUpInput,
} from '../../utils/tawseela.ts';
import {
  DEPARTMENT_EMPLOYEE_ROLE_META,
  DEPT_EMPLOYEE_MAX_EMAIL,
  DEPT_EMPLOYEE_MAX_JOB_TITLE,
  DEPT_EMPLOYEE_MAX_NAME,
  DEPT_EMPLOYEE_MAX_NOTES,
  DEPT_EMPLOYEE_MAX_PHONE,
  validateDepartmentEmployeeInput,
  type DepartmentEmployeeFormInput,
} from '../../utils/departmentEmployees.ts';

interface AdminSystemMonitorPanelProps {
  lang: StudioLanguage;
  departments: AdminDepartment[];
  captains: CaptainRecord[];
  history: RideHistoryItem[];
  activeRide: ActiveRide | null;
  tickets: SupportTicket[];
  riders: RiderAccountRecord[];
  safetyWsConnected: boolean;
  safetySessions: SafetyAudioSession[];
  listeningRideId: string | null;
  globalControl: GlobalAppControlConfig;
  auditLogs: AdminAuditEntry[];
  followUps: SysAdminFollowUpItem[];
  syncingFirestoreRiders: boolean;
  onSyncFirestoreRiders: () => void;
  onSelectSection: (section: AdminPortalSectionId) => void;
  onOpenDepartment: (deptId: string) => void;
  onResolveSafetySos: (rideId: string) => void;
  onToggleListenAudio: (rideId: string) => void;
  onSendSafetyAlert: (
    rideId: string,
    severity: 'checkin' | 'warning',
    customMessage?: string
  ) => void;
  onAdminCompleteActiveRide: () => void;
  onAdminCancelActiveRide: () => void;
  onToggleTicketStatus: (ticketId: string) => void;
  onToggleDepartmentTask: (deptId: string, taskId: string) => void;
  onAddDepartmentEmployee: (deptId: string, input: DepartmentEmployeeFormInput) => void;
  onAddFollowUp: (input: SysAdminFollowUpInput) => void;
  onCycleFollowUpStatus: (id: string, explicitStatus?: SysAdminFollowUpStatus) => void;
  onDeleteFollowUp: (id: string) => void;
}

export const AdminSystemMonitorPanel: React.FC<AdminSystemMonitorPanelProps> = ({
  lang,
  departments,
  captains,
  history,
  activeRide,
  tickets,
  riders,
  safetyWsConnected,
  safetySessions,
  listeningRideId,
  globalControl,
  auditLogs,
  followUps,
  syncingFirestoreRiders,
  onSyncFirestoreRiders,
  onSelectSection,
  onOpenDepartment,
  onResolveSafetySos,
  onToggleListenAudio,
  onSendSafetyAlert,
  onAdminCompleteActiveRide,
  onAdminCancelActiveRide,
  onToggleTicketStatus,
  onToggleDepartmentTask,
  onAddDepartmentEmployee,
  onAddFollowUp,
  onCycleFollowUpStatus,
  onDeleteFollowUp,
}) => {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;
  const followUpInputRef = useRef<HTMLInputElement | null>(null);
  const quickEmpNameRef = useRef<HTMLInputElement | null>(null);

  const [alertFilter, setAlertFilter] = useState<'all' | SysAdminAlertSeverity>('all');
  const [deptSearch, setDeptSearch] = useState('');
  const [deptHealthFilter, setDeptHealthFilter] = useState<
    'all' | 'healthy' | 'attention' | 'paused'
  >('all');
  const [followUpFilter, setFollowUpFilter] = useState<'all' | SysAdminFollowUpStatus>('all');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });

  // Direct System Admin Add Employee Form State
  const [empFormOpen, setEmpFormOpen] = useState(false);
  const [empDeptId, setEmpDeptId] = useState<string>(departments[0]?.id ?? '');
  const [empFullName, setEmpFullName] = useState('');
  const [empJobTitle, setEmpJobTitle] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empRole, setEmpRole] = useState<DepartmentEmployeeRole>('operator');
  const [empNotes, setEmpNotes] = useState('');
  const [empError, setEmpError] = useState<string | null>(null);

  // New Follow-Up Form State
  const [title, setTitle] = useState('');
  const [departmentCode, setDepartmentCode] = useState<string>(
    departments[0]?.code ?? 'OPS-DSP'
  );
  const [ownerName, setOwnerName] = useState<string>(departments[0]?.managerName ?? '');
  const [priority, setPriority] = useState<SysAdminFollowUpPriority>('normal');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openQuickAddEmployee = (targetDeptId?: string) => {
    setEmpDeptId(targetDeptId || departments[0]?.id || '');
    setEmpError(null);
    setEmpFormOpen(true);
    window.setTimeout(() => {
      quickEmpNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      quickEmpNameRef.current?.focus();
    }, 40);
  };

  const handleSubmitQuickEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = empDeptId || departments[0]?.id || '';
    if (!targetId) {
      setEmpError(isAr ? 'يرجى اختيار القسم أولاً' : 'Please select a department first');
      return;
    }
    const payload: DepartmentEmployeeFormInput = {
      fullName: empFullName,
      jobTitle: empJobTitle,
      phone: empPhone,
      email: empEmail,
      role: empRole,
      status: 'active',
      notes: empNotes,
    };
    const check = validateDepartmentEmployeeInput(payload, lang);
    if (!check.valid) {
      setEmpError(check.error ?? null);
      return;
    }
    setEmpError(null);
    onAddDepartmentEmployee(targetId, payload);
    setEmpFullName('');
    setEmpJobTitle('');
    setEmpPhone('');
    setEmpEmail('');
    setEmpNotes('');
    setEmpRole('operator');
    setEmpFormOpen(false);
  };

  const snapshot = useMemo(
    () =>
      buildSystemMonitorSnapshot({
        departments,
        captains,
        history,
        activeRide,
        tickets,
        riders,
        safetySessions,
        globalControl,
        followUps,
      }),
    [
      departments,
      captains,
      history,
      activeRide,
      tickets,
      riders,
      safetySessions,
      globalControl,
      followUps,
    ]
  );

  const filteredAlerts = useMemo(() => {
    if (alertFilter === 'all') return snapshot.alerts;
    return snapshot.alerts.filter((a) => a.severity === alertFilter);
  }, [snapshot.alerts, alertFilter]);

  const filteredDepartmentRows = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return snapshot.departmentRows.filter((row) => {
      if (deptHealthFilter !== 'all' && row.healthStatus !== deptHealthFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.department.nameAr.toLowerCase().includes(q) ||
        row.department.nameEn.toLowerCase().includes(q) ||
        row.department.code.toLowerCase().includes(q) ||
        row.department.managerName.toLowerCase().includes(q)
      );
    });
  }, [snapshot.departmentRows, deptSearch, deptHealthFilter]);

  const filteredFollowUps = useMemo(() => {
    if (followUpFilter === 'all') return followUps;
    return followUps.filter((item) => item.status === followUpFilter);
  }, [followUps, followUpFilter]);

  const handleRefreshSnapshot = () => {
    const now = new Date();
    setLastRefreshedAt(
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    );
    onSyncFirestoreRiders();
  };

  const handleExportCsv = () => {
    const csv = buildSystemMonitorCsv(snapshot, followUps, lang);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tawseela-sysadmin-monitor-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectDepartmentCode = (code: string) => {
    setDepartmentCode(code);
    const matched = departments.find((d) => d.code === code);
    if (matched) {
      setOwnerName(matched.managerName);
    }
  };

  const handleCreateFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateSysAdminFollowUpInput({ title, departmentCode, ownerName }, lang);
    if (!check.valid) {
      setFormError(check.error ?? null);
      return;
    }
    setFormError(null);
    onAddFollowUp({
      title: title.trim(),
      departmentCode,
      ownerName: ownerName.trim(),
      notes: notes.trim(),
      priority,
    });
    setTitle('');
    setNotes('');
    setPriority('normal');
  };

  const handleAlertQuickAction = (alert: SysAdminMonitorAlert) => {
    if (alert.actionType === 'resolve-sos' && alert.entityId) {
      onResolveSafetySos(alert.entityId);
      return;
    }
    if (alert.actionType === 'resolve-ticket' && alert.entityId) {
      onToggleTicketStatus(alert.entityId);
      return;
    }
    if (alert.actionType === 'complete-task' && alert.entityId && alert.secondaryEntityId) {
      onToggleDepartmentTask(alert.entityId, alert.secondaryEntityId);
      return;
    }
    if (alert.actionType === 'open-department' && alert.entityId) {
      onOpenDepartment(alert.entityId);
      return;
    }
    onSelectSection(alert.targetSection);
  };

  const healthMeta =
    snapshot.systemHealth === 'critical'
      ? {
          label: isAr ? 'يتطلب تدخل فوري' : 'Critical Action Needed',
          color: 'text-red-700',
        }
      : snapshot.systemHealth === 'attention'
        ? {
            label: isAr ? 'قيد المتابعة' : 'Needs Follow-Up',
            color: 'text-amber-700',
          }
        : {
            label: isAr ? 'مستقر بالكامل' : 'All Systems Nominal',
            color: 'text-emerald-700',
          };

  const stageLabels: Record<ActiveRide['stage'], string> = {
    matching: isAr ? 'جاري مطابقة كابتن' : 'Matching Captain',
    arriving: isAr ? 'الكابتن في الطريق' : 'Captain Arriving',
    arrived: isAr ? 'وصل السائق للراكب' : 'Captain Arrived',
    'in-progress': isAr ? 'الرحلة جارية الآن' : 'Trip In Progress',
    completed: isAr ? 'الرحلة مكتملة' : 'Trip Completed',
  };

  const followUpStatusLabel = (status: SysAdminFollowUpStatus) => {
    if (status === 'open') return isAr ? 'مفتوحة' : 'Open';
    if (status === 'in-progress') return isAr ? 'قيد المتابعة' : 'In Progress';
    return isAr ? 'تمت المتابعة' : 'Resolved';
  };

  const followUpPriorityLabel = (prio: SysAdminFollowUpPriority) => {
    if (prio === 'urgent') return isAr ? 'عاجل' : 'Urgent';
    if (prio === 'normal') return isAr ? 'متوسط' : 'Normal';
    return isAr ? 'عادي' : 'Low';
  };

  const severityLabel = (severity: SysAdminAlertSeverity) => {
    if (severity === 'critical') return isAr ? 'حرج' : 'Critical';
    if (severity === 'warning') return isAr ? 'متابعة' : 'Warning';
    return isAr ? 'معلومة' : 'Info';
  };

  const quickActionLabel = (alert: SysAdminMonitorAlert) => {
    if (alert.actionType === 'resolve-sos') return isAr ? 'إغلاق SOS' : 'Resolve SOS';
    if (alert.actionType === 'resolve-ticket') return isAr ? 'إغلاق التذكرة' : 'Resolve Ticket';
    if (alert.actionType === 'complete-task') return isAr ? 'إتمام المهمة' : 'Complete Task';
    if (alert.actionType === 'open-department') return isAr ? 'فتح القسم' : 'Open Dept';
    return isAr ? 'معاينة' : 'Inspect';
  };

  return (
    <div className="flex flex-col gap-6" data-testid="admin-sysadmin-monitor-panel">
      {/* Page Header & Single Primary Action Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr
              ? `صفحة المتابعة المركزية · مسئول النظام · آخر تحديث ${lastRefreshedAt}`
              : `Central Supervision Console · System Administrator · Updated ${lastRefreshedAt}`}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight text-balance">
            {isAr ? 'متابعة مسئول النظام' : 'System Administrator Monitor'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {isAr
              ? 'رصد لحظي للرحلات الجارية، تنبيهات الأمان والدعم، التزام الأقسام الإدارية، وتوثيق توجيهات المتابعة المباشرة.'
              : 'Live operational supervision of active trips, priority escalations, department compliance, and executive follow-up directives.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="sysadmin-refresh-btn"
            onClick={handleRefreshSnapshot}
            disabled={syncingFirestoreRiders}
            className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingFirestoreRiders ? 'animate-spin' : ''}`}
            />
            <span>{isAr ? 'تحديث اللقطة' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            data-testid="sysadmin-export-csv-btn"
            onClick={handleExportCsv}
            className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            data-testid="sysadmin-focus-followup-btn"
            onClick={() => {
              followUpInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              followUpInputRef.current?.focus();
            }}
            className="min-h-[40px] px-4 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'تسجيل متابعة جديدة' : 'New Follow-Up'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Operational KPI Strip */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        data-testid="sysadmin-kpi-strip"
      >
        {/* KPI 1: System Operational State */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'حالة التشغيل العامة' : 'Operational Health'}</span>
            <Activity className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p
            data-testid="sysadmin-health-label"
            className={`text-xl font-extrabold tracking-tight ${healthMeta.color}`}
          >
            {healthMeta.label}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {isAr
              ? `${activeRide ? '1 رحلة جارية' : 'لا توجد رحلة جارية'} · بث الأمان ${safetyWsConnected ? 'متصل' : 'محلي'}`
              : `${activeRide ? '1 active ride' : '0 active rides'} · Safety WS ${safetyWsConnected ? 'Online' : 'Local'}`}
          </p>
        </div>

        {/* KPI 2: Actionable Alerts Queue */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'تنبيهات تحتاج تدخل' : 'Actionable Alerts'}</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <p
            data-testid="sysadmin-alerts-count"
            className="text-2xl font-extrabold text-slate-900 font-mono-tabular"
          >
            {snapshot.alerts.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {isAr
              ? `${snapshot.activeSosCount} طوارئ SOS · ${snapshot.openTicketsCount} تذاكر · ${snapshot.watchlistRidersCount} ركاب للمراقبة`
              : `${snapshot.activeSosCount} SOS · ${snapshot.openTicketsCount} tickets · ${snapshot.watchlistRidersCount} watchlist`}
          </p>
        </div>

        {/* KPI 3: Department Execution & Tasks */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'التزام الأقسام والمهام' : 'Departments & Tasks'}</span>
            <Building2 className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono-tabular">
            {snapshot.overallTaskCompletionRate}%
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {isAr
              ? `${snapshot.activeDepartmentsCount}/${departments.length} قسم نشط · ${snapshot.totalOpenDepartmentTasks} مهام مفتوحة`
              : `${snapshot.activeDepartmentsCount}/${departments.length} active depts · ${snapshot.totalOpenDepartmentTasks} open tasks`}
          </p>
        </div>

        {/* KPI 4: Admin Follow-Up Directives */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'توجيهات مسئول النظام' : 'Admin Follow-Ups'}</span>
            <ClipboardCheck className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p
            data-testid="sysadmin-open-followups-count"
            className="text-2xl font-extrabold text-slate-900 font-mono-tabular"
          >
            {snapshot.openFollowUpsCount}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {isAr
              ? `قيد المتابعة · ${snapshot.resolvedFollowUpsCount} مكتملة من إجمالي ${followUps.length}`
              : `Active · ${snapshot.resolvedFollowUpsCount} resolved of ${followUps.length}`}
          </p>
        </div>
      </div>

      {/* 2-Column Live Operations & Priority Escalation Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Priority Escalations Queue (7 columns) */}
        <section
          aria-labelledby="sysadmin-alerts-heading"
          data-testid="sysadmin-alerts-section"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2
                id="sysadmin-alerts-heading"
                className="text-base font-bold text-slate-900"
              >
                {isAr ? 'قائمة التنبيهات والتدخل الفوري' : 'Priority Escalation Queue'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'رصد تلقائي مرتب حسب الأولوية مع إمكانية المعالجة الفورية من هذه الصفحة.'
                  : 'Automatically assembled by severity with one-click resolution controls.'}
              </p>
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
              role="tablist"
              aria-label={isAr ? 'تصفية التنبيهات' : 'Filter alerts'}
            >
              {(
                [
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'critical', labelAr: 'حرج', labelEn: 'Critical' },
                  { id: 'warning', labelAr: 'متابعة', labelEn: 'Warning' },
                  { id: 'info', labelAr: 'معلومة', labelEn: 'Info' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={alertFilter === tab.id}
                  data-testid={`sysadmin-alert-filter-${tab.id}`}
                  onClick={() => setAlertFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    alertFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
              <p className="text-sm font-bold text-slate-900">
                {isAr
                  ? 'لا توجد تنبيهات معلقة ضمن هذا التصنيف'
                  : 'No pending alerts in this category'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {isAr
                  ? 'جميع المؤشرات التشغيلية مستقرة ولا تتطلب تدخلاً حالياً.'
                  : 'All operational indicators are healthy with no immediate intervention required.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {filteredAlerts.map((alert) => {
                const sevColor =
                  alert.severity === 'critical'
                    ? 'text-red-700'
                    : alert.severity === 'warning'
                      ? 'text-amber-700'
                      : 'text-slate-600';
                return (
                  <div
                    key={alert.id}
                    data-testid={`sysadmin-alert-row-${alert.id}`}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={`font-bold ${sevColor}`}>
                          {severityLabel(alert.severity)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {isAr ? alert.detailAr : alert.detailEn}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {isAr ? alert.titleAr : alert.titleEn}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`sysadmin-alert-action-${alert.id}`}
                        onClick={() => handleAlertQuickAction(alert)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                          alert.severity === 'critical'
                            ? 'bg-red-700 hover:bg-red-800 text-white'
                            : alert.actionType === 'resolve-ticket' ||
                                alert.actionType === 'complete-task'
                              ? 'bg-[#0E6B6D] hover:bg-[#0B5456] text-white'
                              : 'border border-slate-300 bg-white hover:border-slate-900 text-slate-800'
                        }`}
                      >
                        {(alert.actionType === 'resolve-ticket' ||
                          alert.actionType === 'complete-task' ||
                          alert.actionType === 'resolve-sos') && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>{quickActionLabel(alert)}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Operations & Safety Audio Stream Monitor (5 columns) */}
        <section
          aria-labelledby="sysadmin-live-ops-heading"
          data-testid="sysadmin-live-ops-section"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2
                  id="sysadmin-live-ops-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {isAr ? 'مراقبة الرحلة النشطة والأمان الصوتي' : 'Live Ride & Safety Monitor'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAr
                    ? 'متابعة فورية للرحلة الحالية وغرفة البث الصوتي للأمان.'
                    : 'Direct supervision of active trip state and safety audio streams.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('operations')}
                className="text-xs font-semibold text-[#0E6B6D] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>{isAr ? 'عمليات الرحلات' : 'Operations'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Active Ride Supervision Block */}
            <div className="pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-slate-600" />
                  {isAr ? 'الرحلة النشطة حالياً' : 'Current Active Ride'}
                </span>
                {activeRide && (
                  <span className="font-mono-tabular text-slate-900">
                    {activeRide.estimate.fareAmount} {activeRide.estimate.currency}
                  </span>
                )}
              </div>

              {activeRide ? (
                <div className="flex flex-col gap-2.5">
                  <p className="text-sm font-bold text-slate-900">
                    {activeRide.pickup} {isAr ? '←' : '→'} {activeRide.destination}
                  </p>
                  <p className="text-xs text-slate-600">
                    {stageLabels[activeRide.stage]} · {activeRide.driverName} ·{' '}
                    <span className="font-mono-tabular">{activeRide.vehiclePlate}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onAdminCompleteActiveRide}
                      className="min-h-[34px] px-3 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {isAr ? 'إنهاء إدارياً' : 'Force Complete'}
                    </button>
                    <button
                      type="button"
                      onClick={onAdminCancelActiveRide}
                      className="min-h-[34px] px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {isAr ? 'إلغاء الرحلة' : 'Cancel Ride'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-2">
                  {isAr
                    ? 'لا توجد رحلة نشطة في هذه اللحظة. ستظهر تفاصيل الرحلة وإجراءات التدخل المباشر فور انطلاق أي رحلة.'
                    : 'No trip is currently active. Live ride details and intervention controls appear automatically when a trip begins.'}
                </p>
              )}
            </div>

            {/* Live Safety Audio Streams */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-[#0E6B6D]" />
                  {isAr ? 'جلسات البث الصوتي للأمان' : 'Live Safety Audio Sessions'}
                </span>
                <span className="font-mono-tabular text-slate-700">
                  {safetySessions.length}
                </span>
              </div>

              {safetySessions.length === 0 ? (
                <div className="flex items-center justify-between gap-2 py-2">
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'لا يوجد بث صوتي مفتوح حالياً.'
                      : 'No live safety audio stream active.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectSection('safety-audio')}
                    className="text-xs font-semibold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0"
                  >
                    {isAr ? 'غرفة الأمان' : 'Safety Room'}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {safetySessions.map((session) => {
                    const isListening = listeningRideId === session.rideId;
                    const isSos = session.alertLevel === 'sos';
                    return (
                      <div key={session.rideId} className="py-2.5 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {session.riderName} · {session.driverName}
                          </p>
                          <span
                            className={`text-xs font-bold whitespace-nowrap ${
                              isSos ? 'text-red-700' : 'text-[#0E6B6D]'
                            }`}
                          >
                            {isSos
                              ? isAr
                                ? 'طوارئ SOS'
                                : 'SOS ALERT'
                              : isAr
                                ? 'مراقبة حية'
                                : 'Monitoring'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleListenAudio(session.rideId)}
                            className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                              isListening
                                ? 'bg-slate-900 text-white'
                                : 'border border-slate-300 bg-white text-slate-800 hover:border-slate-900'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>
                              {isListening
                                ? isAr
                                  ? 'إيقاف الاستماع'
                                  : 'Stop Listening'
                                : isAr
                                  ? 'استماع مباشر'
                                  : 'Listen Live'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendSafetyAlert(session.rideId, 'checkin')}
                            className="min-h-[32px] px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-slate-900 text-xs font-semibold whitespace-nowrap"
                          >
                            {isAr ? 'رسالة اطمئنان' : 'Send Check-In'}
                          </button>
                          {isSos && (
                            <button
                              type="button"
                              onClick={() => onResolveSafetySos(session.rideId)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap"
                            >
                              {isAr ? 'إنهاء SOS' : 'Resolve SOS'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Governance Configuration Summary Footer inside Monitor Card */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              {globalControl.maintenanceMode ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span>
                {isAr
                  ? `معامل الذروة ×${globalControl.surgeMultiplier} · التسجيل ${globalControl.allowNewRegistrations ? 'مفتوح' : 'مغلق'}`
                  : `Surge ×${globalControl.surgeMultiplier} · Signups ${globalControl.allowNewRegistrations ? 'Open' : 'Paused'}`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onSelectSection('global-control')}
              className="font-semibold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0"
            >
              {isAr ? 'التحكم الشامل' : 'Global Settings'}
            </button>
          </div>
        </section>
      </div>

      {/* Department Compliance & Execution Table */}
      <section
        aria-labelledby="sysadmin-dept-compliance-heading"
        data-testid="sysadmin-departments-table-section"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2
              id="sysadmin-dept-compliance-heading"
              className="text-base font-bold text-slate-900"
            >
              {isAr ? 'متابعة التزام وأداء الأقسام الإدارية' : 'Department Execution & Compliance'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'مراقبة المهام المفتوحة، نسبة الإنجاز، ونطاق الصلاحيات الممنوحة لكل قسم.'
                : 'Track open tasks, completion rates, and delegated permission scope per department.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="sysadmin-open-add-employee-btn"
              onClick={() => (empFormOpen ? setEmpFormOpen(false) : openQuickAddEmployee())}
              className="min-h-[36px] px-3 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {empFormOpen ? <X className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>
                {empFormOpen
                  ? isAr
                    ? 'إغلاق الإضافة'
                    : 'Close Form'
                  : isAr
                  ? 'إضافة موظف لقسم'
                  : 'Add Employee to Dept'}
              </span>
            </button>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                data-testid="sysadmin-dept-search-input"
                placeholder={isAr ? 'ابحث بالقسم أو المدير...' : 'Search dept or manager...'}
                aria-label={isAr ? 'بحث في الأقسام' : 'Search departments'}
                className="min-h-[36px] ps-8 pe-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6B6D] focus:outline-none w-52"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'attention', labelAr: 'يحتاج متابعة', labelEn: 'Attention' },
                  { id: 'healthy', labelAr: 'مستقر', labelEn: 'Healthy' },
                  { id: 'paused', labelAr: 'موقوف', labelEn: 'Paused' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDeptHealthFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    deptHealthFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Direct System Admin Full-Authority Add Employee Form */}
        {empFormOpen && (
          <form
            onSubmit={handleSubmitQuickEmployee}
            data-testid="sysadmin-quick-add-emp-form"
            className="rounded-xl border border-[#0E6B6D]/30 bg-slate-50/90 p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0E6B6D]" />
                <p className="text-xs font-extrabold text-slate-900">
                  {isAr
                    ? 'إضافة موظف جديد داخل القسم (صلاحية مسئول النظام الكاملة)'
                    : 'Direct Employee Onboarding (System Administrator Full Authority)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmpFormOpen(false)}
                aria-label={isAr ? 'إغلاق نموذج إضافة موظف' : 'Close add employee form'}
                className="min-w-[30px] min-h-[30px] rounded-lg hover:bg-slate-200/70 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label
                  htmlFor="sysadmin-emp-dept"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'القسم المستهدف *' : 'Target Department *'}
                </label>
                <select
                  id="sysadmin-emp-dept"
                  data-testid="sysadmin-emp-dept-select"
                  value={empDeptId}
                  onChange={(e) => setEmpDeptId(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {isAr ? d.nameAr : d.nameEn} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="sysadmin-emp-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'اسم الموظف الكامل *' : 'Full Name *'}
                </label>
                <input
                  id="sysadmin-emp-name"
                  ref={quickEmpNameRef}
                  data-testid="sysadmin-emp-name-input"
                  type="text"
                  maxLength={DEPT_EMPLOYEE_MAX_NAME}
                  value={empFullName}
                  onChange={(e) => {
                    setEmpError(null);
                    setEmpFullName(e.target.value);
                  }}
                  placeholder={isAr ? 'مثال: خالد منصور' : 'e.g. Khaled Mansour'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="sysadmin-emp-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'المسمى الوظيفي *' : 'Job Title *'}
                </label>
                <input
                  id="sysadmin-emp-title"
                  data-testid="sysadmin-emp-title-input"
                  type="text"
                  maxLength={DEPT_EMPLOYEE_MAX_JOB_TITLE}
                  value={empJobTitle}
                  onChange={(e) => {
                    setEmpError(null);
                    setEmpJobTitle(e.target.value);
                  }}
                  placeholder={isAr ? 'مثال: أخصائي جودة وتشغيل' : 'e.g. Quality Coordinator'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-emp-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'رقم الهاتف *' : 'Phone *'}
                </label>
                <input
                  id="sysadmin-emp-phone"
                  data-testid="sysadmin-emp-phone-input"
                  type="tel"
                  dir="ltr"
                  maxLength={DEPT_EMPLOYEE_MAX_PHONE}
                  value={empPhone}
                  onChange={(e) => {
                    setEmpError(null);
                    setEmpPhone(e.target.value);
                  }}
                  placeholder="01012345678"
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-emp-email"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  id="sysadmin-emp-email"
                  data-testid="sysadmin-emp-email-input"
                  type="email"
                  dir="ltr"
                  maxLength={DEPT_EMPLOYEE_MAX_EMAIL}
                  value={empEmail}
                  onChange={(e) => {
                    setEmpError(null);
                    setEmpEmail(e.target.value);
                  }}
                  placeholder="staff@tawseela.eg"
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-emp-role"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'الدور التشغيلي' : 'Role'}
                </label>
                <select
                  id="sysadmin-emp-role"
                  data-testid="sysadmin-emp-role-select"
                  value={empRole}
                  onChange={(e) => setEmpRole(e.target.value as DepartmentEmployeeRole)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                >
                  {DEPARTMENT_EMPLOYEE_ROLE_META.map((r) => (
                    <option key={r.id} value={r.id}>
                      {isAr ? r.labelAr : r.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-emp-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'ملاحظات' : 'Notes'}
                </label>
                <input
                  id="sysadmin-emp-notes"
                  type="text"
                  maxLength={DEPT_EMPLOYEE_MAX_NOTES}
                  value={empNotes}
                  onChange={(e) => setEmpNotes(e.target.value)}
                  placeholder={isAr ? 'اختياري...' : 'Optional...'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>
            </div>

            {empError && (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {empError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmpFormOpen(false)}
                className="min-h-[36px] px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                data-testid="sysadmin-emp-submit-btn"
                className="min-h-[36px] px-4 rounded-lg bg-[#0F172A] hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isAr ? 'اعتماد وإضافة الموظف للقسم' : 'Add Employee to Dept'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 px-3 text-start">{isAr ? 'القسم الإداري' : 'Department'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'المدير المسؤول' : 'Manager'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="py-2.5 px-3 text-end">
                  {isAr ? 'الصلاحيات / الوحدات' : 'Perms / Modules'}
                </th>
                <th className="py-2.5 px-3 text-end">
                  {isAr ? 'مهام مفتوحة' : 'Open Tasks'}
                </th>
                <th className="py-2.5 px-3 text-end">{isAr ? 'الإنجاز' : 'Completion'}</th>
                <th className="py-2.5 px-3 text-end">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredDepartmentRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {isAr
                      ? 'لا توجد أقسام مطابقة لخيارات البحث أو التصفية.'
                      : 'No departments match the current filter.'}
                  </td>
                </tr>
              ) : (
                filteredDepartmentRows.map((row) => {
                  const statusText =
                    row.healthStatus === 'paused'
                      ? isAr
                        ? 'موقوف مؤقتاً'
                        : 'Paused'
                      : row.healthStatus === 'attention'
                        ? isAr
                          ? 'مهام عاجلة'
                          : 'Urgent Tasks'
                        : isAr
                          ? 'مستقر'
                          : 'Healthy';
                  const statusColor =
                    row.healthStatus === 'paused'
                      ? 'text-slate-500'
                      : row.healthStatus === 'attention'
                        ? 'text-amber-700'
                        : 'text-emerald-700';

                  return (
                    <tr
                      key={row.department.id}
                      data-testid={`sysadmin-dept-row-${row.department.code}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">
                          {isAr ? row.department.nameAr : row.department.nameEn}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          <span className="font-mono-tabular">{row.department.code}</span> ·{' '}
                          {row.department.staffCount} {isAr ? 'موظف' : 'staff'}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {row.department.managerName}
                      </td>
                      <td className={`py-3 px-3 font-bold ${statusColor}`}>{statusText}</td>
                      <td className="py-3 px-3 text-end font-mono-tabular text-slate-700">
                        {row.permissionsCount}/{ALL_ADMIN_PERMISSIONS.length} · {row.modulesCount}/
                        {ADMIN_MODULE_CATALOG.length}
                      </td>
                      <td className="py-3 px-3 text-end tabular-nums">
                        <span
                          className={
                            row.highPriorityOpenTasks > 0
                              ? 'font-bold text-amber-700'
                              : 'text-slate-700'
                          }
                        >
                          {row.openTasks}
                          {row.highPriorityOpenTasks > 0
                            ? isAr
                              ? ` (${row.highPriorityOpenTasks} عاجل)`
                              : ` (${row.highPriorityOpenTasks} urgent)`
                            : ''}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-end font-mono-tabular font-bold text-slate-900">
                        {row.completionRate}%
                      </td>
                      <td className="py-3 px-3 text-end">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            data-testid={`sysadmin-add-emp-${row.department.code}`}
                            onClick={() => openQuickAddEmployee(row.department.id)}
                            className="min-h-[30px] px-2.5 rounded-md border border-[#0E6B6D]/30 bg-[#0E6B6D]/5 hover:bg-[#0E6B6D] hover:text-white text-[#0E6B6D] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>{isAr ? 'إضافة موظف' : 'Add Staff'}</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`sysadmin-open-dept-${row.department.code}`}
                            onClick={() => onOpenDepartment(row.department.id)}
                            className="text-xs font-semibold text-slate-700 hover:text-[#0E6B6D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <span>{isAr ? 'فتح القسم' : 'Open Dept'}</span>
                            <ArrowIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-Column Section: System Administrator Follow-Up Directives + Recent Governance Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Follow-Up Directives Log & Create Form (8 columns) */}
        <section
          aria-labelledby="sysadmin-followups-heading"
          data-testid="sysadmin-followups-section"
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="sysadmin-followups-heading"
                className="text-base font-bold text-slate-900"
              >
                {isAr ? 'دفتر متابعة وتوجيهات مسئول النظام' : 'System Admin Follow-Up Directives'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'سجل توجيهات المتابعة الموجهة للأقسام وتحديث حالة التنفيذ أولاً بأول.'
                  : 'Log official follow-up directives to departments and track execution status.'}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              {(
                [
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'open', labelAr: 'مفتوحة', labelEn: 'Open' },
                  { id: 'in-progress', labelAr: 'قيد المتابعة', labelEn: 'In Progress' },
                  { id: 'resolved', labelAr: 'مكتملة', labelEn: 'Resolved' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`sysadmin-followup-filter-${tab.id}`}
                  onClick={() => setFollowUpFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    followUpFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Inline Create Follow-Up Form */}
          <form
            onSubmit={handleCreateFollowUp}
            data-testid="sysadmin-followup-form"
            className="bg-slate-50/75 rounded-lg p-4 flex flex-col gap-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6">
                <label
                  htmlFor="sysadmin-followup-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'عنوان المتابعة أو التوجيه' : 'Follow-Up Title / Directive'}
                </label>
                <input
                  id="sysadmin-followup-title"
                  ref={followUpInputRef}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  data-testid="sysadmin-followup-title-input"
                  placeholder={
                    isAr
                      ? 'مثال: مراجعة تأخر وصول الكباتن في منطقة المعادي'
                      : 'e.g. Audit peak-hour captain arrival times in Maadi'
                  }
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-followup-dept"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'القسم المعني' : 'Target Department'}
                </label>
                <select
                  id="sysadmin-followup-dept"
                  value={departmentCode}
                  onChange={(e) => handleSelectDepartmentCode(e.target.value)}
                  data-testid="sysadmin-followup-dept-select"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.code}>
                      {d.code} — {isAr ? d.nameAr : d.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="sysadmin-followup-priority"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'الأولوية' : 'Priority'}
                </label>
                <select
                  id="sysadmin-followup-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as SysAdminFollowUpPriority)}
                  data-testid="sysadmin-followup-priority-select"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                >
                  <option value="urgent">{isAr ? 'عاجل' : 'Urgent'}</option>
                  <option value="normal">{isAr ? 'متوسط' : 'Normal'}</option>
                  <option value="low">{isAr ? 'عادي' : 'Low'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <label
                  htmlFor="sysadmin-followup-owner"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'المسؤول المكلف' : 'Assigned Owner'}
                </label>
                <input
                  id="sysadmin-followup-owner"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  data-testid="sysadmin-followup-owner-input"
                  placeholder={isAr ? 'اسم المدير أو المشرف' : 'Manager or supervisor name'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-6">
                <label
                  htmlFor="sysadmin-followup-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isAr ? 'ملاحظات المتابعة (اختياري)' : 'Follow-Up Notes (Optional)'}
                </label>
                <input
                  id="sysadmin-followup-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  data-testid="sysadmin-followup-notes-input"
                  placeholder={
                    isAr
                      ? 'تفاصيل إضافية أو موعد التسليم المطلوب...'
                      : 'Additional instructions or target turnaround...'
                  }
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  data-testid="sysadmin-followup-submit-btn"
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة' : 'Log'}</span>
                </button>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {formError}
              </p>
            )}
          </form>

          {/* Follow-Ups List */}
          {filteredFollowUps.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              {isAr
                ? 'لا توجد متابعات ضمن هذا التصنيف حالياً.'
                : 'No follow-up directives match this status filter.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100" data-testid="sysadmin-followups-list">
              {filteredFollowUps.map((item) => {
                const statusColor =
                  item.status === 'resolved'
                    ? 'text-emerald-700'
                    : item.status === 'in-progress'
                      ? 'text-[#0E6B6D]'
                      : 'text-amber-700';
                const prioColor =
                  item.priority === 'urgent'
                    ? 'text-red-700'
                    : item.priority === 'normal'
                      ? 'text-slate-700'
                      : 'text-slate-500';
                return (
                  <div
                    key={item.id}
                    data-testid={`sysadmin-followup-row-${item.id}`}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono-tabular font-bold text-slate-800">
                          {item.departmentCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-bold ${prioColor}`}>
                          {followUpPriorityLabel(item.priority)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          data-testid={`sysadmin-followup-status-${item.id}`}
                          className={`font-bold ${statusColor}`}
                        >
                          {followUpStatusLabel(item.status)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.ownerName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.updatedAt}</span>
                      </div>
                      <p
                        className={`text-sm font-bold mt-1 ${
                          item.status === 'resolved'
                            ? 'text-slate-500 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.notes && (
                        <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`sysadmin-followup-cycle-${item.id}`}
                        onClick={() => onCycleFollowUpStatus(item.id)}
                        className="min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {item.status === 'open'
                          ? isAr
                            ? 'بدء المتابعة'
                            : 'Start'
                          : item.status === 'in-progress'
                            ? isAr
                              ? 'تأكيد الإنجاز'
                              : 'Mark Resolved'
                            : isAr
                              ? 'إعادة فتح'
                              : 'Reopen'}
                      </button>

                      <button
                        type="button"
                        data-testid={`sysadmin-followup-delete-${item.id}`}
                        onClick={() => onDeleteFollowUp(item.id)}
                        aria-label={
                          isAr ? `حذف المتابعة ${item.title}` : `Delete follow-up ${item.title}`
                        }
                        className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 hover:border-red-300 hover:text-red-700 text-slate-500 inline-flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Governance & Audit Activity Feed (4 columns) */}
        <section
          aria-labelledby="sysadmin-recent-audit-heading"
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2
                id="sysadmin-recent-audit-heading"
                className="text-base font-bold text-slate-900"
              >
                {isAr ? 'آخر حركات الرقابة والتغييرات' : 'Recent Governance Feed'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr ? 'أحدث التعديلات المسجلة في النظام.' : 'Latest audited admin actions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('audit-log')}
              className="text-xs font-semibold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0"
            >
              {isAr ? 'السجل الكامل' : 'Full Log'}
            </button>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {isAr ? 'لا توجد حركات مسجلة في السجل حالياً.' : 'No audit entries recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.slice(0, 6).map((entry) => (
                <div key={entry.id} className="py-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700 truncate">
                      {entry.departmentLabel}
                    </span>
                    <span className="font-mono-tabular shrink-0">{entry.timestamp}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 mt-1">
                    {isAr ? entry.actionAr : entry.actionEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Quick Jump to Support Desk */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <Headphones className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {isAr
                  ? `${snapshot.openTicketsCount} تذكرة دعم مفتوحة`
                  : `${snapshot.openTicketsCount} open support tickets`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onSelectSection('tickets')}
              className="font-semibold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0"
            >
              {isAr ? 'تذاكر الدعم' : 'Support Desk'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
