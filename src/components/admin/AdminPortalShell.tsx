import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DollarSign,
  ExternalLink,
  Globe,
  Headphones,
  KeyRound,
  Landmark,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ActiveRide,
  AdminAuditEntry,
  AdminDepartment,
  AdminMetrics,
  AdminOperationalModuleId,
  AdminPermissionId,
  AdminPortalSectionId,
  CaptainRecord,
  CompanyInfoConfig,
  DepartmentAccessLevel,
  GlobalAppControlConfig,
  PricingConfig,
  PromoCodeRecord,
  RideHistoryItem,
  RiderAccountRecord,
  SafetyAudioEventLog,
  SafetyAudioSession,
  StudioLanguage,
  SupportTicket,
  SysAdminFollowUpItem,
  SysAdminFollowUpStatus,
  UserProfile,
  VehicleMarkerConfig,
} from '../../types/tawseela.ts';
import {
  ALL_ADMIN_PERMISSIONS,
  buildSystemMonitorSnapshot,
  type CaptainPatch,
  type DepartmentFormInput,
  type RideHistoryPatch,
  type SysAdminFollowUpInput,
} from '../../utils/tawseela.ts';
import {
  buildAdminQuickJumpCatalog,
  filterAdminQuickJumpItems,
  type AdminQuickJumpItem,
} from '../../utils/adminPortalSearch.ts';
import type { DepartmentEmployeeFormInput } from '../../utils/departmentEmployees.ts';
import { AdminOverviewPanel } from './AdminOverviewPanel.tsx';
import { AdminDepartmentsPanel } from './AdminDepartmentsPanel.tsx';
import { AdminPermissionsPanel } from './AdminPermissionsPanel.tsx';
import { AdminGlobalControlPanel } from './AdminGlobalControlPanel.tsx';
import { AdminAuditLogPanel } from './AdminAuditLogPanel.tsx';
import { AdminSystemMonitorPanel } from './AdminSystemMonitorPanel.tsx';
import { CompanyInfoView } from '../app/CompanyInfoView.tsx';
import { AdminView } from './AdminView.tsx';
import type { AdminSupportChatApi } from '../../hooks/useSupportChat.ts';

interface AdminPortalShellProps {
  lang: StudioLanguage;
  metrics: AdminMetrics;
  departments: AdminDepartment[];
  globalControl: GlobalAppControlConfig;
  promoCodes: PromoCodeRecord[];
  auditLogs: AdminAuditEntry[];
  captains: CaptainRecord[];
  pricing: PricingConfig;
  history: RideHistoryItem[];
  activeRide: ActiveRide | null;
  tickets: SupportTicket[];
  profile: UserProfile;
  markerConfig: VehicleMarkerConfig;
  safetyWsConnected: boolean;
  safetySessions: SafetyAudioSession[];
  safetyLogs: SafetyAudioEventLog[];
  listeningRideId: string | null;
  receivedAudioChunks: number;
  bannerMessage: string | null;
  onDismissBanner: () => void;
  onToggleLanguage: () => void;
  onExitToRiderApp: (targetScreen?: 'home' | 'new-ride') => void;
  onCreateDepartment: (input: DepartmentFormInput) => void;
  onUpdateDepartment: (id: string, input: DepartmentFormInput) => void;
  onDeleteDepartment: (id: string) => void;
  onToggleDepartmentStatus: (id: string) => void;
  onToggleDepartmentPermission: (deptId: string, permissionId: AdminPermissionId) => void;
  onToggleDepartmentModule: (deptId: string, moduleId: AdminPortalSectionId) => void;
  onApplyDepartmentAccessPreset: (deptId: string, accessLevel: DepartmentAccessLevel) => void;
  onAddDepartmentEmployee: (deptId: string, input: DepartmentEmployeeFormInput) => void;
  onUpdateDepartmentEmployee: (
    deptId: string,
    employeeId: string,
    input: DepartmentEmployeeFormInput
  ) => void;
  onToggleDepartmentEmployeeStatus: (deptId: string, employeeId: string) => void;
  onTransferDepartmentEmployee: (
    fromDeptId: string,
    toDeptId: string,
    employeeId: string
  ) => void;
  onDeleteDepartmentEmployee: (deptId: string, employeeId: string) => void;
  onAddDepartmentTask: (
    deptId: string,
    title: string,
    assignee: string,
    priority: 'normal' | 'high'
  ) => void;
  onToggleDepartmentTask: (deptId: string, taskId: string) => void;
  onDeleteDepartmentTask: (deptId: string, taskId: string) => void;
  onSaveGlobalControl: (next: GlobalAppControlConfig) => void;
  onAddPromoCode: (code: string, discountPercent: number, maxDiscountEgp: number) => void;
  onTogglePromoCode: (id: string) => void;
  onDeletePromoCode: (id: string) => void;
  onClearAuditLogs: () => void;
  onAddCaptain: (name: string, vehicle: string, plate: string) => void;
  onEditCaptain: (id: string, patch: CaptainPatch) => void;
  onDeleteCaptain: (id: string) => void;
  onToggleCaptainStatus: (id: string) => void;
  onSavePricing: (next: PricingConfig) => void;
  onAdminCompleteActiveRide: () => void;
  onAdminCancelActiveRide: () => void;
  onEditActiveRide: (patch: { pickup: string; destination: string; fareAmount: number }) => void;
  onDiscardActiveRide: () => void;
  onEditRideHistory: (id: string, patch: RideHistoryPatch) => void;
  onDeleteRideHistory: (id: string) => void;
  onToggleTicketStatus: (id: string) => void;
  onEditTicket: (
    id: string,
    patch: {
      topic: string;
      message: string;
      userName: string;
      status: 'open' | 'resolved';
    }
  ) => void;
  onDeleteTicket: (id: string) => void;
  onAdminUpdateProfile: (patch: Partial<UserProfile>, message?: string) => void;
  onSaveMarkerConfig: (next: VehicleMarkerConfig) => void;
  onToggleListenAudio: (rideId: string) => void;
  onSendSafetyAlert: (
    rideId: string,
    severity: 'checkin' | 'warning',
    customMessage?: string
  ) => void;
  onResolveSafetySos: (rideId: string) => void;
  onResetAllData: () => void;
  riders: RiderAccountRecord[];
  syncingFirestoreRiders: boolean;
  firestoreSyncCount: number;
  firestoreSyncError?: string | null;
  hasMoreFirestoreRiders?: boolean;
  onSyncFirestoreRiders: () => void;
  onLoadMoreFirestoreRiders?: () => void;
  onRateRiderOnRide: (rideId: string, rating: number) => void;
  onAddDirectRiderRating: (riderId: string, rating: number) => void;
  initialSection?: AdminPortalSectionId;
  followUps: SysAdminFollowUpItem[];
  onAddFollowUp: (input: SysAdminFollowUpInput) => void;
  onCycleFollowUpStatus: (id: string, explicitStatus?: SysAdminFollowUpStatus) => void;
  onDeleteFollowUp: (id: string) => void;
  companyInfo: CompanyInfoConfig;
  onSaveCompanyInfo: (next: CompanyInfoConfig) => void;
  adminSupportChat?: AdminSupportChatApi;
}

type NavGroupId = 'command' | 'operations' | 'customers' | 'governance';

interface NavItemDef {
  id: AdminPortalSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  counter?: number;
  urgent?: boolean;
}

const OPERATIONAL_SECTIONS: AdminOperationalModuleId[] = [
  'captains',
  'leaderboard',
  'operations',
  'pricing',
  'map-markers',
  'safety-audio',
  'live-chat',
  'tickets',
  'rider',
];

function isOperationalSection(
  section: AdminPortalSectionId
): section is AdminOperationalModuleId {
  return (OPERATIONAL_SECTIONS as string[]).includes(section);
}

export const AdminPortalShell: React.FC<AdminPortalShellProps> = ({
  lang,
  metrics,
  departments,
  globalControl,
  promoCodes,
  auditLogs,
  captains,
  pricing,
  history,
  activeRide,
  tickets,
  profile,
  markerConfig,
  safetyWsConnected,
  safetySessions,
  safetyLogs,
  listeningRideId,
  receivedAudioChunks,
  bannerMessage,
  onDismissBanner,
  onToggleLanguage,
  onExitToRiderApp,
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
  onSaveGlobalControl,
  onAddPromoCode,
  onTogglePromoCode,
  onDeletePromoCode,
  onClearAuditLogs,
  onAddCaptain,
  onEditCaptain,
  onDeleteCaptain,
  onToggleCaptainStatus,
  onSavePricing,
  onAdminCompleteActiveRide,
  onAdminCancelActiveRide,
  onEditActiveRide,
  onDiscardActiveRide,
  onEditRideHistory,
  onDeleteRideHistory,
  onToggleTicketStatus,
  onEditTicket,
  onDeleteTicket,
  onAdminUpdateProfile,
  onSaveMarkerConfig,
  onToggleListenAudio,
  onSendSafetyAlert,
  onResolveSafetySos,
  onResetAllData,
  riders,
  syncingFirestoreRiders,
  firestoreSyncCount,
  firestoreSyncError = null,
  hasMoreFirestoreRiders = false,
  onSyncFirestoreRiders,
  onLoadMoreFirestoreRiders,
  onRateRiderOnRide,
  onAddDirectRiderRating,
  initialSection = 'overview',
  followUps,
  onAddFollowUp,
  onCycleFollowUpStatus,
  onDeleteFollowUp,
  companyInfo,
  onSaveCompanyInfo,
  adminSupportChat,
}) => {
  const isAr = lang === 'ar';
  const [activeSection, setActiveSection] = useState<AdminPortalSectionId>(initialSection);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [departmentsTrayOpen, setDepartmentsTrayOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<NavGroupId, boolean>>({
    command: false,
    operations: false,
    customers: false,
    governance: false,
  });

  // Quick-Jump Command Palette (Ctrl+K / Cmd+K)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');
  const [quickJumpCursor, setQuickJumpCursor] = useState(0);
  const quickJumpInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  // Global keyboard shortcut (Ctrl+K / Cmd+K) for instant admin navigation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickJumpOpen((open) => !open);
        setQuickJumpQuery('');
        setQuickJumpCursor(0);
      } else if (event.key === 'Escape' && quickJumpOpen) {
        setQuickJumpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickJumpOpen]);

  useEffect(() => {
    if (quickJumpOpen) {
      const id = window.setTimeout(() => quickJumpInputRef.current?.focus(), 30);
      return () => window.clearTimeout(id);
    }
  }, [quickJumpOpen]);

  const monitorAlertCount = useMemo(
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
      }).alerts.length,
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

  const unreadSupportChats = adminSupportChat?.totalUnread ?? 0;

  const selectedDepartment =
    departments.find((d) => d.id === selectedDepartmentId) ?? null;

  const quickJumpCatalog = useMemo(
    () => buildAdminQuickJumpCatalog(departments),
    [departments]
  );

  const quickJumpResults = useMemo(
    () => filterAdminQuickJumpItems(quickJumpCatalog, quickJumpQuery, lang, 10),
    [quickJumpCatalog, quickJumpQuery, lang]
  );

  const navGroups: Array<{
    id: NavGroupId;
    label: string;
    items: NavItemDef[];
  }> = [
    {
      id: 'command',
      label: isAr ? 'القيادة والمتابعة' : 'Command & Monitoring',
      items: [
        {
          id: 'overview',
          label: isAr ? 'نظرة عامة' : 'Overview',
          icon: LayoutGrid,
        },
        {
          id: 'sysadmin-monitor',
          label: isAr ? 'متابعة مسئول النظام' : 'System Monitor',
          icon: Activity,
          counter: monitorAlertCount > 0 ? monitorAlertCount : undefined,
          urgent: monitorAlertCount > 0,
        },
      ],
    },
    {
      id: 'operations',
      label: isAr ? 'التشغيل والأسطول' : 'Fleet & Operations',
      items: [
        {
          id: 'operations',
          label: isAr ? 'عمليات الرحلات' : 'Ride Operations',
          icon: Car,
          counter: activeRide ? 1 : undefined,
        },
        {
          id: 'captains',
          label: isAr ? 'الكباتن والأسطول' : 'Fleet & Captains',
          icon: Users,
          counter: captains.length,
        },
        {
          id: 'leaderboard',
          label: isAr ? 'لوحة شرف الكباتن' : 'Leaderboard',
          icon: Trophy,
        },
        {
          id: 'safety-audio',
          label: isAr ? 'البث الصوتي والأمان' : 'Safety Audio',
          icon: Radio,
          counter: safetySessions.length > 0 ? safetySessions.length : undefined,
          urgent: safetySessions.some((s) => s.alertLevel === 'sos'),
        },
        {
          id: 'map-markers',
          label: isAr ? 'أيقونات الخريطة' : 'Map Icons',
          icon: MapPin,
        },
      ],
    },
    {
      id: 'customers',
      label: isAr ? 'العملاء والمالية' : 'Customers & Finance',
      items: [
        {
          id: 'live-chat',
          label: isAr ? 'الشات المباشر' : 'Live Chat',
          icon: MessageCircle,
          counter: unreadSupportChats > 0 ? unreadSupportChats : undefined,
          urgent: unreadSupportChats > 0,
        },
        {
          id: 'tickets',
          label: isAr ? 'تذاكر الدعم' : 'Support Desk',
          icon: Headphones,
          counter: metrics.openTickets > 0 ? metrics.openTickets : undefined,
        },
        {
          id: 'rider',
          label: isAr ? 'الركاب والتقييمات' : 'Riders & Ratings',
          icon: Wallet,
          counter: riders.length,
        },
        {
          id: 'pricing',
          label: isAr ? 'التسعير والتعريفة' : 'Pricing Rules',
          icon: DollarSign,
        },
      ],
    },
    {
      id: 'governance',
      label: isAr ? 'التنظيم والحوكمة' : 'Organization & Access',
      items: [
        {
          id: 'departments',
          label: isAr ? 'الأقسام الإدارية' : 'Departments',
          icon: Building2,
          counter: departments.length,
        },
        {
          id: 'permissions',
          label: isAr ? 'إدارة الصلاحيات' : 'Permissions',
          icon: KeyRound,
          counter: ALL_ADMIN_PERMISSIONS.length,
        },
        {
          id: 'company-info',
          label: isAr ? 'معلومات الشركة' : 'Company Info',
          icon: Landmark,
        },
        {
          id: 'global-control',
          label: isAr ? 'التحكم الشامل' : 'Global Control',
          icon: Sliders,
        },
        {
          id: 'audit-log',
          label: isAr ? 'سجل التغييرات' : 'Audit Log',
          icon: ClipboardList,
          counter: auditLogs.length,
        },
      ],
    },
  ];

  const handleSelectSection = (section: AdminPortalSectionId) => {
    setActiveSection(section);
    if (section !== 'departments' && section !== 'permissions') {
      setSelectedDepartmentId(null);
    }
    if (typeof window !== 'undefined') {
      const targetPath =
        section === 'sysadmin-monitor'
          ? '/admin/monitor'
          : section === 'permissions'
            ? '/admin/permissions'
            : section === 'company-info'
              ? '/admin/company'
              : section === 'live-chat'
                ? '/admin/live-chat'
                : '/admin';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath);
      }
    }
    setMobileDrawerOpen(false);
  };

  const handleOpenDepartment = (deptId: string) => {
    setActiveSection('departments');
    setSelectedDepartmentId(deptId);
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
      window.history.replaceState({}, '', '/admin');
    }
    setMobileDrawerOpen(false);
  };

  const handleOpenDepartmentPermissions = (deptId: string | null) => {
    setActiveSection('permissions');
    setSelectedDepartmentId(deptId);
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin/permissions') {
      window.history.replaceState({}, '', '/admin/permissions');
    }
    setMobileDrawerOpen(false);
  };

  const handleExecuteQuickJump = (item: AdminQuickJumpItem) => {
    if (item.kind === 'department' && item.departmentId) {
      handleOpenDepartment(item.departmentId);
    } else {
      handleSelectSection(item.sectionId);
    }
    setQuickJumpOpen(false);
    setQuickJumpQuery('');
    setQuickJumpCursor(0);
  };

  const toggleGroup = (groupId: NavGroupId) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const sectionLabelMap: Record<AdminPortalSectionId, string> = {
    overview: isAr ? 'نظرة عامة' : 'Executive Overview',
    'sysadmin-monitor': isAr ? 'متابعة مسئول النظام' : 'System Admin Monitor',
    departments: isAr ? 'الأقسام الإدارية' : 'Admin Departments',
    permissions: isAr ? 'التحكم في الصلاحيات (RBAC)' : 'Access Permissions (RBAC)',
    'company-info': isAr ? 'معلومات الشركة' : 'Company Information',
    'global-control': isAr ? 'التحكم الشامل في التطبيق' : 'Global App Control',
    'audit-log': isAr ? 'سجل التغييرات' : 'Audit Log',
    captains: isAr ? 'الكباتن والأسطول' : 'Fleet & Captains',
    leaderboard: isAr ? 'لوحة شرف الكباتن' : 'Captain Leaderboard',
    operations: isAr ? 'عمليات الرحلات' : 'Ride Operations',
    pricing: isAr ? 'التسعير والتعريفة' : 'Pricing Rules',
    'map-markers': isAr ? 'أيقونات الخريطة' : 'Map Vehicle Icons',
    'safety-audio': isAr ? 'البث الصوتي والأمان' : 'Live Safety Audio',
    'live-chat': isAr ? 'الشات المباشر مع العملاء' : 'Live Customer Chat',
    tickets: isAr ? 'تذاكر الدعم' : 'Support Desk',
    rider: isAr ? 'تقييمات الركاب والمحفظة' : 'Rider Ratings & Wallet',
  };

  const GroupChevronClosed = isAr ? ChevronLeft : ChevronRight;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 select-none">
      {/* Standalone Admin Brand Header */}
      <div className="px-4 py-3.5 border-b border-slate-800/90 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleSelectSection('overview')}
          className="flex items-center gap-2.5 text-start focus:outline-none min-w-0"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0E6B6D] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white truncate">
              {isAr ? 'إدارة توصيلة' : 'Tawseela Admin'}
            </p>
            <p className="text-[11px] text-slate-400 truncate flex items-center gap-1">
              <span>{isAr ? 'النظام المستقل' : 'Standalone OS'}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono-tabular">/admin</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label={isAr ? 'إغلاق القائمة' : 'Close sidebar'}
          className="lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Compact 4-Group Navigation */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 flex flex-col gap-3.5">
        {navGroups.map((group) => {
          const isCollapsed = collapsedGroups[group.id];
          return (
            <div key={group.id} data-testid={`admin-nav-group-${group.id}`}>
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={!isCollapsed}
                className="w-full px-2.5 py-1 mb-0.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors"
              >
                <span>{group.label}</span>
                {isCollapsed ? (
                  <GroupChevronClosed className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>

              {!isCollapsed && (
                <nav className="flex flex-col gap-0.5" aria-label={group.label}>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      activeSection === item.id &&
                      (item.id !== 'departments' || selectedDepartmentId === null);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`admin-nav-${item.id}`}
                        onClick={() => {
                          if (item.id === 'departments') {
                            setSelectedDepartmentId(null);
                          }
                          handleSelectSection(item.id);
                        }}
                        className={`w-full min-h-[34px] px-2.5 rounded-lg flex items-center justify-between gap-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#0E6B6D] text-white font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? 'text-[#FBBF24]' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.counter !== undefined && (
                          <span
                            className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded shrink-0 ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : item.urgent
                                ? 'bg-amber-500/20 text-amber-300 font-bold'
                                : 'bg-slate-800/90 text-slate-400'
                            }`}
                          >
                            {item.counter}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>
          );
        })}

        {/* Compact Collapsible Departments Quick-Jump Accordion */}
        <div className="pt-2 border-t border-slate-800/80">
          <button
            type="button"
            data-testid="sidebar-departments-accordion-btn"
            aria-expanded={departmentsTrayOpen}
            onClick={() => setDepartmentsTrayOpen((open) => !open)}
            className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            <span className="flex items-center gap-2">
              <span>{isAr ? 'اختصارات الأقسام' : 'Department Shortcuts'}</span>
              <span className="font-mono-tabular text-slate-500">({departments.length})</span>
            </span>
            {departmentsTrayOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <GroupChevronClosed className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>

          {departmentsTrayOpen && (
            <nav
              className="mt-1 flex flex-col gap-0.5"
              data-testid="admin-sidebar-departments"
              aria-label={isAr ? 'قائمة الأقسام الإدارية' : 'Departments Navigation'}
            >
              {departments.length === 0 ? (
                <p className="px-2.5 py-1.5 text-xs text-slate-500">
                  {isAr ? 'لا توجد أقسام مسجلة حالياً' : 'No departments yet'}
                </p>
              ) : (
                departments.map((dept) => {
                  const isSelected =
                    activeSection === 'departments' && selectedDepartmentId === dept.id;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      data-testid={`sidebar-dept-${dept.code}`}
                      onClick={() => handleOpenDepartment(dept.id)}
                      className={`w-full min-h-[32px] px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-slate-800 text-white font-semibold'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                      } ${dept.status === 'paused' ? 'opacity-65' : ''}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: dept.accentColor }}
                        />
                        <span className="truncate">
                          {isAr ? dept.nameAr : dept.nameEn}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                        {dept.code}
                      </span>
                    </button>
                  );
                })
              )}
            </nav>
          )}
        </div>
      </div>

      {/* Compact Footer Actions */}
      <div className="p-2.5 border-t border-slate-800/90 flex flex-col gap-1.5">
        {confirmReset ? (
          <div className="p-2.5 rounded-lg bg-slate-900 border border-red-900/60 flex flex-col gap-2">
            <p className="text-xs text-red-300 font-semibold">
              {isAr ? 'تأكيد استعادة كافة البيانات الافتراضية؟' : 'Reset all demo data?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="flex-1 min-h-[30px] rounded bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                {isAr ? 'تأكيد' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 min-h-[30px] rounded border border-slate-700 text-slate-300 text-xs font-semibold"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="admin-open-rider-app"
              onClick={() => onExitToRiderApp('home')}
              className="flex-1 min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
            >
              <span className="truncate">{isAr ? 'تطبيق الركاب' : 'Rider App'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              aria-label={isAr ? 'استعادة البيانات الافتراضية' : 'Reset system data'}
              title={isAr ? 'استعادة البيانات الافتراضية' : 'Reset system data'}
              className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="standalone-admin-portal"
      className="min-h-screen bg-[#F4F6F8] text-slate-900 flex"
    >
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 border-e border-slate-800">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[84vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Quick-Jump Command Palette Overlay (Ctrl+K) */}
      {quickJumpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'البحث والانتقال السريع' : 'Quick Jump Search'}
          data-testid="admin-quick-search-modal"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setQuickJumpOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={quickJumpInputRef}
                type="text"
                value={quickJumpQuery}
                data-testid="admin-quick-search-input"
                onChange={(e) => {
                  setQuickJumpQuery(e.target.value);
                  setQuickJumpCursor(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setQuickJumpCursor((c) =>
                      quickJumpResults.length > 0 ? (c + 1) % quickJumpResults.length : 0
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setQuickJumpCursor((c) =>
                      quickJumpResults.length > 0
                        ? (c - 1 + quickJumpResults.length) % quickJumpResults.length
                        : 0
                    );
                  } else if (e.key === 'Enter' && quickJumpResults[quickJumpCursor]) {
                    e.preventDefault();
                    handleExecuteQuickJump(quickJumpResults[quickJumpCursor]);
                  }
                }}
                placeholder={
                  isAr
                    ? 'ابحث عن قسم، صفحة، صلاحيات، تسعير، أو كود قسم...'
                    : 'Jump to any section, permissions, pricing, or department...'
                }
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuickJumpOpen(false)}
                aria-label={isAr ? 'إغلاق البحث السريع' : 'Close quick search'}
                className="min-w-[30px] min-h-[30px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2 flex flex-col gap-1">
              {quickJumpResults.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  {isAr
                    ? 'لا توجد نتائج مطابقة لبحثك. جرّب: الصلاحيات، الشات، التسعير، أو كود قسم.'
                    : 'No matches found. Try permissions, live chat, pricing, or a department code.'}
                </p>
              ) : (
                quickJumpResults.map((item, idx) => {
                  const highlighted = idx === quickJumpCursor;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`quick-jump-item-${item.id}`}
                      onMouseEnter={() => setQuickJumpCursor(idx)}
                      onClick={() => handleExecuteQuickJump(item)}
                      className={`w-full px-3 py-2.5 rounded-xl text-start flex items-center justify-between gap-3 transition-colors ${
                        highlighted ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {item.accentColor && (
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: item.accentColor }}
                            />
                          )}
                          <p className="text-xs sm:text-sm font-bold truncate">
                            {isAr ? item.titleAr : item.titleEn}
                          </p>
                        </div>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            highlighted ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {isAr ? item.subtitleAr : item.subtitleEn}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-semibold shrink-0 whitespace-nowrap ${
                          highlighted ? 'text-[#5EEAD4]' : 'text-slate-400'
                        }`}
                      >
                        {isAr ? item.groupAr : item.groupEn}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Enterprise SaaS Top Bar: Breadcrumb + Quick Jump + Concise Actions */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-testid="admin-mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label={isAr ? 'فتح قائمة الإدارة' : 'Open admin menu'}
              className="lg:hidden min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav
              aria-label={isAr ? 'مسار الصفحة' : 'Breadcrumb'}
              className="flex items-center gap-2 text-xs sm:text-sm min-w-0"
            >
              <button
                type="button"
                onClick={() => handleSelectSection('overview')}
                className="hidden sm:inline text-slate-500 hover:text-slate-900 font-medium whitespace-nowrap"
              >
                {isAr ? 'إدارة توصيلة' : 'Tawseela Admin'}
              </button>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-bold sm:font-semibold text-slate-900 truncate">
                {activeSection === 'departments' && selectedDepartment
                  ? isAr
                    ? selectedDepartment.nameAr
                    : selectedDepartment.nameEn
                  : sectionLabelMap[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {globalControl.maintenanceMode && (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                {isAr ? 'وضع الصيانة مفعّل' : 'Maintenance Active'}
              </span>
            )}

            <button
              type="button"
              data-testid="admin-quick-search-trigger"
              onClick={() => {
                setQuickJumpOpen(true);
                setQuickJumpQuery('');
                setQuickJumpCursor(0);
              }}
              aria-label={isAr ? 'البحث والانتقال السريع' : 'Quick search and jump'}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-400 text-xs font-medium text-slate-600 inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden sm:inline">
                {isAr ? 'انتقال سريع...' : 'Quick jump...'}
              </span>
              <kbd
                dir="ltr"
                className="hidden md:inline-block text-[10px] font-mono-tabular text-slate-400 border border-slate-200 bg-white rounded px-1.5 py-0.5"
              >
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{isAr ? 'English' : 'العربية'}</span>
            </button>

            <button
              type="button"
              onClick={() => onExitToRiderApp('home')}
              className="min-h-[36px] px-3.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{isAr ? 'تطبيق الركاب' : 'Rider App'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Main Enterprise Workspace */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {bannerMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium flex items-center justify-between gap-3"
            >
              <span>{bannerMessage}</span>
              <button
                type="button"
                onClick={onDismissBanner}
                className="text-xs text-slate-300 hover:text-white px-2 py-1"
              >
                {isAr ? 'إغلاق' : 'Dismiss'}
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <AdminOverviewPanel
              lang={lang}
              metrics={metrics}
              departments={departments}
              globalControl={globalControl}
              promoCodes={promoCodes}
              auditLogs={auditLogs}
              activeRide={activeRide}
              safetySessions={safetySessions}
              monitorAlertCount={monitorAlertCount}
              unreadSupportChats={unreadSupportChats}
              onSelectSection={handleSelectSection}
              onOpenDepartment={handleOpenDepartment}
              onOpenDepartmentPermissions={handleOpenDepartmentPermissions}
            />
          )}

          {activeSection === 'sysadmin-monitor' && (
            <AdminSystemMonitorPanel
              lang={lang}
              departments={departments}
              captains={captains}
              history={history}
              activeRide={activeRide}
              tickets={tickets}
              riders={riders}
              safetyWsConnected={safetyWsConnected}
              safetySessions={safetySessions}
              listeningRideId={listeningRideId}
              globalControl={globalControl}
              auditLogs={auditLogs}
              followUps={followUps}
              syncingFirestoreRiders={syncingFirestoreRiders}
              onSyncFirestoreRiders={onSyncFirestoreRiders}
              onSelectSection={handleSelectSection}
              onOpenDepartment={handleOpenDepartment}
              onResolveSafetySos={onResolveSafetySos}
              onToggleListenAudio={onToggleListenAudio}
              onSendSafetyAlert={onSendSafetyAlert}
              onAdminCompleteActiveRide={onAdminCompleteActiveRide}
              onAdminCancelActiveRide={onAdminCancelActiveRide}
              onToggleTicketStatus={onToggleTicketStatus}
              onToggleDepartmentTask={onToggleDepartmentTask}
              onAddDepartmentEmployee={onAddDepartmentEmployee}
              onAddFollowUp={onAddFollowUp}
              onCycleFollowUpStatus={onCycleFollowUpStatus}
              onDeleteFollowUp={onDeleteFollowUp}
            />
          )}

          {activeSection === 'departments' && (
            <AdminDepartmentsPanel
              lang={lang}
              departments={departments}
              selectedDepartmentId={selectedDepartmentId}
              onSelectDepartment={setSelectedDepartmentId}
              onCreateDepartment={onCreateDepartment}
              onUpdateDepartment={onUpdateDepartment}
              onDeleteDepartment={onDeleteDepartment}
              onToggleDepartmentStatus={onToggleDepartmentStatus}
              onAddDepartmentEmployee={onAddDepartmentEmployee}
              onUpdateDepartmentEmployee={onUpdateDepartmentEmployee}
              onToggleDepartmentEmployeeStatus={onToggleDepartmentEmployeeStatus}
              onTransferDepartmentEmployee={onTransferDepartmentEmployee}
              onDeleteDepartmentEmployee={onDeleteDepartmentEmployee}
              onAddDepartmentTask={onAddDepartmentTask}
              onToggleDepartmentTask={onToggleDepartmentTask}
              onDeleteDepartmentTask={onDeleteDepartmentTask}
              onNavigateModule={(mod) => handleSelectSection(mod)}
              onOpenDepartmentPermissions={handleOpenDepartmentPermissions}
            />
          )}

          {activeSection === 'permissions' && (
            <AdminPermissionsPanel
              lang={lang}
              departments={departments}
              selectedDepartmentId={selectedDepartmentId}
              onSelectDepartment={setSelectedDepartmentId}
              onToggleDepartmentPermission={onToggleDepartmentPermission}
              onToggleDepartmentModule={onToggleDepartmentModule}
              onApplyDepartmentAccessPreset={onApplyDepartmentAccessPreset}
              onOpenDepartmentWorkspace={handleOpenDepartment}
              onOpenDepartmentsPage={() => handleSelectSection('departments')}
            />
          )}

          {activeSection === 'company-info' && (
            <CompanyInfoView
              lang={lang}
              companyInfo={companyInfo}
              mode="admin"
              onSaveCompanyInfo={onSaveCompanyInfo}
            />
          )}

          {activeSection === 'global-control' && (
            <AdminGlobalControlPanel
              lang={lang}
              config={globalControl}
              promoCodes={promoCodes}
              onSaveGlobalControl={onSaveGlobalControl}
              onAddPromoCode={onAddPromoCode}
              onTogglePromoCode={onTogglePromoCode}
              onDeletePromoCode={onDeletePromoCode}
            />
          )}

          {activeSection === 'audit-log' && (
            <AdminAuditLogPanel
              lang={lang}
              logs={auditLogs}
              onClearLogs={onClearAuditLogs}
            />
          )}

          {isOperationalSection(activeSection) && (
            <div className="flex flex-col gap-5">
              <div>
                <p className="text-xs font-semibold text-[#0E6B6D]">
                  {isAr ? 'وحدات التشغيل المباشرة' : 'Live Operational Module'}
                </p>
                <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
                  {sectionLabelMap[activeSection]}
                </h1>
              </div>

              <AdminView
                lang={lang}
                controlledTab={activeSection}
                onControlledTabChange={(tab) => handleSelectSection(tab)}
                hideChrome={true}
                metrics={metrics}
                captains={captains}
                pricing={pricing}
                history={history}
                activeRide={activeRide}
                tickets={tickets}
                profile={profile}
                onAddCaptain={onAddCaptain}
                onEditCaptain={onEditCaptain}
                onDeleteCaptain={onDeleteCaptain}
                onToggleCaptainStatus={onToggleCaptainStatus}
                onSavePricing={onSavePricing}
                onAdminCompleteActiveRide={onAdminCompleteActiveRide}
                onAdminCancelActiveRide={onAdminCancelActiveRide}
                onEditActiveRide={onEditActiveRide}
                onDiscardActiveRide={onDiscardActiveRide}
                onEditRideHistory={onEditRideHistory}
                onDeleteRideHistory={onDeleteRideHistory}
                onToggleTicketStatus={onToggleTicketStatus}
                onEditTicket={onEditTicket}
                onDeleteTicket={onDeleteTicket}
                onAdminUpdateProfile={onAdminUpdateProfile}
                onResetDemoData={onResetAllData}
                safetyWsConnected={safetyWsConnected}
                safetySessions={safetySessions}
                safetyLogs={safetyLogs}
                listeningRideId={listeningRideId}
                receivedAudioChunks={receivedAudioChunks}
                onToggleListenAudio={onToggleListenAudio}
                onSendSafetyAlert={onSendSafetyAlert}
                onResolveSafetySos={onResolveSafetySos}
                markerConfig={markerConfig}
                onSaveMarkerConfig={onSaveMarkerConfig}
                onPreviewMap={() => onExitToRiderApp('new-ride')}
                riders={riders}
                syncingFirestoreRiders={syncingFirestoreRiders}
                firestoreSyncCount={firestoreSyncCount}
                firestoreSyncError={firestoreSyncError}
                hasMoreFirestoreRiders={hasMoreFirestoreRiders}
                onSyncFirestoreRiders={onSyncFirestoreRiders}
                onLoadMoreFirestoreRiders={onLoadMoreFirestoreRiders}
                onRateRiderOnRide={onRateRiderOnRide}
                onAddDirectRiderRating={onAddDirectRiderRating}
                adminSupportChat={adminSupportChat}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
