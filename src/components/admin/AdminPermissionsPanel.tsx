import React, { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  Check,
  Grid3X3,
  KeyRound,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AdminDepartment,
  AdminPermissionId,
  AdminPortalSectionId,
  DepartmentAccessLevel,
  StudioLanguage,
} from '../../types/tawseela.ts';
import {
  ADMIN_MODULE_CATALOG,
  ADMIN_PERMISSION_CATALOG,
  ALL_ADMIN_PERMISSIONS,
  getDepartmentPermissions,
} from '../../utils/tawseela.ts';

interface AdminPermissionsPanelProps {
  lang: StudioLanguage;
  departments: AdminDepartment[];
  selectedDepartmentId: string | null;
  onSelectDepartment: (deptId: string | null) => void;
  onToggleDepartmentPermission: (deptId: string, permissionId: AdminPermissionId) => void;
  onToggleDepartmentModule: (deptId: string, moduleId: AdminPortalSectionId) => void;
  onApplyDepartmentAccessPreset: (deptId: string, accessLevel: DepartmentAccessLevel) => void;
  onOpenDepartmentWorkspace: (deptId: string) => void;
  onOpenDepartmentsPage: () => void;
}

type PermissionsViewMode = 'by-department' | 'matrix';
type MatrixTab = 'permissions' | 'modules';
type DomainGroup = 'fleet' | 'riders' | 'governance';

const GROUPS: ReadonlyArray<{ id: DomainGroup; labelAr: string; labelEn: string }> = [
  { id: 'fleet', labelAr: 'الأسطول والعمليات والأمان', labelEn: 'Fleet, Operations & Safety' },
  { id: 'riders', labelAr: 'الركاب والمالية والدعم', labelEn: 'Riders, Finance & Support' },
  { id: 'governance', labelAr: 'الحوكمة والتحكم المركزي', labelEn: 'Governance & Core System' },
];

export const AdminPermissionsPanel: React.FC<AdminPermissionsPanelProps> = ({
  lang,
  departments,
  selectedDepartmentId,
  onSelectDepartment,
  onToggleDepartmentPermission,
  onToggleDepartmentModule,
  onApplyDepartmentAccessPreset,
  onOpenDepartmentWorkspace,
  onOpenDepartmentsPage,
}) => {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;

  const [viewMode, setViewMode] = useState<PermissionsViewMode>('by-department');
  const [matrixTab, setMatrixTab] = useState<MatrixTab>('permissions');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | DomainGroup>('all');

  const activeDepartment = useMemo(() => {
    if (selectedDepartmentId) {
      const exact = departments.find((d) => d.id === selectedDepartmentId);
      if (exact) return exact;
    }
    return departments[0] ?? null;
  }, [departments, selectedDepartmentId]);

  const activePermissions = useMemo(
    () => (activeDepartment ? getDepartmentPermissions(activeDepartment) : []),
    [activeDepartment]
  );

  const summaryStats = useMemo(() => {
    const totalDepts = departments.length;
    const fullAccessCount = departments.filter(
      (d) => getDepartmentPermissions(d).length === ALL_ADMIN_PERMISSIONS.length
    ).length;
    const totalGranted = departments.reduce(
      (acc, d) => acc + getDepartmentPermissions(d).length,
      0
    );
    const avgGranted = totalDepts > 0 ? Math.round((totalGranted / totalDepts) * 10) / 10 : 0;
    const staffManagerCount = departments.filter((d) =>
      getDepartmentPermissions(d).includes('manage_department_staff')
    ).length;

    return {
      totalDepts,
      fullAccessCount,
      avgGranted,
      staffManagerCount,
    };
  }, [departments]);

  const filteredPermissionsCatalog = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return ADMIN_PERMISSION_CATALOG.filter((perm) => {
      if (groupFilter !== 'all' && perm.group !== groupFilter) return false;
      if (!needle) return true;
      return (
        perm.labelAr.toLowerCase().includes(needle) ||
        perm.labelEn.toLowerCase().includes(needle) ||
        perm.descAr.toLowerCase().includes(needle) ||
        perm.descEn.toLowerCase().includes(needle) ||
        perm.id.toLowerCase().includes(needle)
      );
    });
  }, [searchQuery, groupFilter]);

  const visibleGroups = useMemo(
    () =>
      groupFilter === 'all'
        ? GROUPS
        : GROUPS.filter((g) => g.id === groupFilter),
    [groupFilter]
  );

  const accessLevelLabel = (level?: DepartmentAccessLevel): string => {
    if (level === 'full') return isAr ? 'صلاحيات تنفيذية كاملة' : 'Full Executive Access';
    if (level === 'readonly') return isAr ? 'إشراف وقراءة فقط' : 'Read-Only Oversight';
    return isAr ? 'صلاحيات تشغيلية مخصصة' : 'Operational Access';
  };

  return (
    <div className="flex flex-col gap-6" data-testid="admin-permissions-panel">
      {/* Standalone Header + View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D] inline-flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {isAr ? 'حوكمة الوصول والأمان الإداري' : 'Access Governance & Security'}
            </span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {isAr ? 'تحكم تفصيلي في الصلاحيات (RBAC)' : 'Granular Access Control (RBAC)'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            {isAr
              ? 'صفحة مستقلة لإدارة الصلاحيات التفصيلية ووحدات التحكم ومستويات الوصول لكل قسم أو عبر المصفوفة الشاملة للنظام.'
              : 'Dedicated workspace to configure granular permissions, control modules, and access levels per department or across the organization matrix.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl"
            role="tablist"
            aria-label={isAr ? 'طريقة عرض الصلاحيات' : 'Permissions view mode'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'by-department'}
              data-testid="permissions-mode-by-dept"
              onClick={() => setViewMode('by-department')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'by-department'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isAr ? 'حسب القسم' : 'By Department'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'matrix'}
              data-testid="permissions-mode-matrix"
              onClick={() => setViewMode('matrix')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>{isAr ? 'مصفوفة الصلاحيات الشاملة' : 'Permissions Matrix'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Governance Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="permissions-kpi-strip">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">
            {isAr ? 'إجمالي صلاحيات النظام' : 'System Permissions Catalog'}
          </p>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-1">
            {ALL_ADMIN_PERMISSIONS.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isAr
              ? `${ADMIN_MODULE_CATALOG.length} وحدة تحكم قابلة للتخصيص`
              : `${ADMIN_MODULE_CATALOG.length} assignable control modules`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">
            {isAr ? 'متوسط الصلاحيات لكل قسم' : 'Avg Permissions / Dept'}
          </p>
          <p className="text-2xl font-extrabold font-mono-tabular text-[#0E6B6D] mt-1">
            {summaryStats.avgGranted}{' '}
            <span className="text-xs font-semibold text-slate-400">
              / {ALL_ADMIN_PERMISSIONS.length}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isAr
              ? `موزعة على ${summaryStats.totalDepts} أقسام إدارية`
              : `Across ${summaryStats.totalDepts} admin departments`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">
            {isAr ? 'أقسام بصلاحية تنفيذية كاملة' : 'Full Executive Access'}
          </p>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-1">
            {summaryStats.fullAccessCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isAr ? 'تملك كافة الصلاحيات الـ 13' : 'Holding all 13 RBAC permissions'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">
            {isAr ? 'صلاحية إضافة الموظفين' : 'Staff Onboarding Authority'}
          </p>
          <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 mt-1">
            {summaryStats.staffManagerCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isAr ? 'أقسام مخوّلة بإضافة موظفين + مسئول النظام' : 'Departments + System Admin'}
          </p>
        </div>
      </div>

      {/* Empty State if No Departments Exist */}
      {departments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <Building2 className="w-9 h-9 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            {isAr
              ? 'لا توجد أقسام إدارية لتعيين الصلاحيات لها حالياً.'
              : 'No administrative departments available to assign permissions.'}
          </p>
          <button
            type="button"
            onClick={onOpenDepartmentsPage}
            className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span>{isAr ? 'الانتقال إلى الأقسام الإدارية' : 'Go to Admin Departments'}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : viewMode === 'by-department' && activeDepartment ? (
        <>
          {/* Department Selector Bar */}
          <div
            data-testid="permissions-dept-switcher"
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label={isAr ? 'اختر القسم لتعديل صلاحياته' : 'Select department to manage permissions'}
          >
            {departments.map((dept) => {
              const isSelected = activeDepartment.id === dept.id;
              const permsCount = getDepartmentPermissions(dept).length;
              return (
                <button
                  key={dept.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`perm-dept-switch-${dept.code}`}
                  onClick={() => onSelectDepartment(dept.id)}
                  className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: dept.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{isAr ? dept.nameAr : dept.nameEn}</span>
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      isSelected ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {permsCount}/{ALL_ADMIN_PERMISSIONS.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Department RBAC Permissions Panel */}
          <section
            data-testid="standalone-department-permissions-section"
            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5"
          >
            {/* Active Dept Header + Presets */}
            <div className="flex flex-col gap-4 pb-5 border-b border-slate-100">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0"
                    style={{ backgroundColor: activeDepartment.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="font-bold text-slate-800">{activeDepartment.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{accessLevelLabel(activeDepartment.accessLevel)}</span>
                  <span aria-hidden="true">·</span>
                  <span data-testid="standalone-active-perms-count" className="font-bold text-[#0E6B6D]">
                    {activePermissions.length}/{ALL_ADMIN_PERMISSIONS.length}{' '}
                    {isAr ? 'صلاحية مفعّلة' : 'active permissions'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-testid="standalone-active-modules-count" className="text-slate-700 font-semibold">
                    {activeDepartment.modules.length}/{ADMIN_MODULE_CATALOG.length}{' '}
                    {isAr ? 'وحدة تحكم' : 'modules'}
                  </span>
                </div>

                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mt-1.5">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {isAr
                      ? `الصلاحيات التفصيلية لقسم ${activeDepartment.nameAr}`
                      : `Granular Permissions for ${activeDepartment.nameEn}`}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-slate-500">
                      {isAr ? 'قوالب سريعة:' : 'Quick Presets:'}
                    </span>
                    {(
                      [
                        { id: 'full' as const, label: isAr ? 'صلاحيات كاملة' : 'Full Access' },
                        { id: 'operational' as const, label: isAr ? 'تشغيلي متوازن' : 'Operational' },
                        { id: 'readonly' as const, label: isAr ? 'قراءة ومراقبة' : 'Read-Only' },
                      ] as const
                    ).map((preset) => {
                      const active = activeDepartment.accessLevel === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`preset-access-${preset.id}`}
                          onClick={() =>
                            onApplyDepartmentAccessPreset(activeDepartment.id, preset.id)
                          }
                          className={`min-h-[34px] px-3 rounded-lg border text-xs font-bold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#0E6B6D] text-white border-[#0E6B6D]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-900'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      data-testid="permissions-jump-to-dept-btn"
                      onClick={() => onOpenDepartmentWorkspace(activeDepartment.id)}
                      className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:border-slate-900 bg-white text-xs font-bold text-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{isAr ? 'ملف القسم والموظفين' : 'Department Profile'}</span>
                      <ArrowIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filter Bar for Permissions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="permissions-search-input"
                  placeholder={
                    isAr
                      ? 'ابحث عن صلاحية (مثل: الموظفين، التسعير، الأمان الصوتي)...'
                      : 'Search permissions (e.g. staff, pricing, safety audio)...'
                  }
                  className="w-full min-h-[40px] ps-10 pe-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
                {(
                  [
                    { id: 'all' as const, labelAr: 'الكل', labelEn: 'All' },
                    { id: 'fleet' as const, labelAr: 'الأسطول والأمان', labelEn: 'Fleet' },
                    { id: 'riders' as const, labelAr: 'الركاب والمالية', labelEn: 'Finance & CX' },
                    { id: 'governance' as const, labelAr: 'الحوكمة', labelEn: 'Governance' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`perm-group-filter-${tab.id}`}
                    onClick={() => setGroupFilter(tab.id)}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      groupFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isAr ? tab.labelAr : tab.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Granular Permissions 3-Column Domain Grid */}
            {filteredPermissionsCatalog.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                {isAr
                  ? 'لا توجد صلاحيات مطابقة لكلمة البحث الحالية.'
                  : 'No permissions match your search query.'}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  visibleGroups.length === 1 ? 'lg:grid-cols-1' : 'lg:grid-cols-3'
                }`}
              >
                {visibleGroups.map((grp) => {
                  const groupPerms = filteredPermissionsCatalog.filter(
                    (p) => p.group === grp.id
                  );
                  if (groupPerms.length === 0) return null;
                  const totalGroupPerms = ADMIN_PERMISSION_CATALOG.filter(
                    (p) => p.group === grp.id
                  );
                  const enabledInGroup = totalGroupPerms.filter((p) =>
                    activePermissions.includes(p.id)
                  ).length;

                  return (
                    <div
                      key={grp.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                        <h3 className="text-xs font-extrabold text-slate-900">
                          {isAr ? grp.labelAr : grp.labelEn}
                        </h3>
                        <span className="text-[11px] font-mono-tabular font-bold text-[#0E6B6D]">
                          {enabledInGroup}/{totalGroupPerms.length}
                        </span>
                      </div>

                      <div className="flex flex-col gap-2">
                        {groupPerms.map((perm) => {
                          const isGranted = activePermissions.includes(perm.id);
                          return (
                            <button
                              key={perm.id}
                              type="button"
                              role="switch"
                              aria-checked={isGranted}
                              data-testid={`dept-perm-toggle-${perm.id}`}
                              onClick={() =>
                                onToggleDepartmentPermission(activeDepartment.id, perm.id)
                              }
                              className={`w-full p-3 rounded-xl border text-start flex items-start justify-between gap-3 transition-colors ${
                                isGranted
                                  ? 'bg-white border-[#0E6B6D]'
                                  : 'bg-white/60 border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              <div className="min-w-0">
                                <p
                                  className={`text-xs font-bold ${
                                    isGranted ? 'text-slate-900' : 'text-slate-600'
                                  }`}
                                >
                                  {isAr ? perm.labelAr : perm.labelEn}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                                  {isAr ? perm.descAr : perm.descEn}
                                </p>
                              </div>
                              <span
                                className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                  isGranted
                                    ? 'bg-[#0E6B6D] text-white'
                                    : 'border border-slate-300 bg-slate-50'
                                }`}
                              >
                                {isGranted && <Check className="w-3.5 h-3.5" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Module Access Authorization Panel for Active Department */}
          <section
            data-testid="standalone-department-modules-section"
            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E6B6D]">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {isAr ? 'تخصيص صلاحية الوصول للوحدات' : 'Control Module Access Scope'}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-slate-900 mt-1">
                  {isAr
                    ? `وحدات التحكم المسموح بها لقسم ${activeDepartment.nameAr}`
                    : `Authorized Control Modules for ${activeDepartment.nameEn}`}
                </h2>
              </div>
              <span className="text-xs font-mono-tabular font-bold text-slate-600">
                {activeDepartment.modules.length} / {ADMIN_MODULE_CATALOG.length}{' '}
                {isAr ? 'وحدة مفعّلة' : 'enabled'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {GROUPS.map((grp) => (
                <div
                  key={grp.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col gap-2"
                >
                  <p className="text-xs font-bold text-slate-700">
                    {isAr ? grp.labelAr : grp.labelEn}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ADMIN_MODULE_CATALOG.filter((m) => m.group === grp.id).map((mod) => {
                      const enabled = activeDepartment.modules.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          data-testid={`perm-module-toggle-${mod.id}`}
                          aria-pressed={enabled}
                          onClick={() =>
                            onToggleDepartmentModule(activeDepartment.id, mod.id)
                          }
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                            enabled
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <span className="truncate">
                            {isAr ? mod.labelAr : mod.labelEn}
                          </span>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              enabled
                                ? 'bg-[#0E6B6D] text-white'
                                : 'border border-slate-300'
                            }`}
                          >
                            {enabled && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        /* VIEW 2: FULL-WIDTH ENTERPRISE RBAC PERMISSIONS MATRIX */
        <section
          data-testid="permissions-matrix-section"
          className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {isAr
                  ? 'مصفوفة الصلاحيات الشاملة عبر جميع الأقسام'
                  : 'Organization-Wide RBAC Permissions Matrix'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'اضغط على أي خلية لمنح أو سحب الصلاحية من أي قسم بشكل فوري ومباشر.'
                  : 'Click any cell to immediately grant or revoke a permission or module for any department.'}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
              <button
                type="button"
                data-testid="matrix-tab-permissions"
                onClick={() => setMatrixTab('permissions')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  matrixTab === 'permissions'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr
                  ? `الصلاحيات التفصيلية (${ADMIN_PERMISSION_CATALOG.length})`
                  : `Permissions (${ADMIN_PERMISSION_CATALOG.length})`}
              </button>
              <button
                type="button"
                data-testid="matrix-tab-modules"
                onClick={() => setMatrixTab('modules')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  matrixTab === 'modules'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr
                  ? `وحدات التحكم (${ADMIN_MODULE_CATALOG.length})`
                  : `Control Modules (${ADMIN_MODULE_CATALOG.length})`}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full border-collapse text-start min-w-[760px]">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50">
                  <th className="py-3 px-3 text-xs font-bold text-slate-600 text-start w-[260px]">
                    {matrixTab === 'permissions'
                      ? isAr
                        ? 'الصلاحية التفصيلية'
                        : 'Granular Permission'
                      : isAr
                      ? 'وحدة التحكم'
                      : 'Control Module'}
                  </th>
                  {departments.map((dept) => {
                    const count =
                      matrixTab === 'permissions'
                        ? getDepartmentPermissions(dept).length
                        : dept.modules.length;
                    const total =
                      matrixTab === 'permissions'
                        ? ADMIN_PERMISSION_CATALOG.length
                        : ADMIN_MODULE_CATALOG.length;
                    return (
                      <th key={dept.id} className="py-3 px-2 text-center align-bottom">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDepartment(dept.id);
                            setViewMode('by-department');
                          }}
                          className="inline-flex flex-col items-center gap-1 hover:opacity-80"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 whitespace-nowrap">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: dept.accentColor }}
                            />
                            <span>{dept.code}</span>
                          </span>
                          <span className="text-[10px] font-medium text-slate-500 max-w-[110px] truncate">
                            {isAr ? dept.nameAr : dept.nameEn}
                          </span>
                          <span className="text-[10px] font-mono-tabular font-bold text-[#0E6B6D]">
                            {count}/{total}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matrixTab === 'permissions'
                  ? ADMIN_PERMISSION_CATALOG.map((perm) => (
                      <tr key={perm.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <p className="text-xs font-bold text-slate-900">
                            {isAr ? perm.labelAr : perm.labelEn}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {isAr ? perm.descAr : perm.descEn}
                          </p>
                        </td>
                        {departments.map((dept) => {
                          const granted = getDepartmentPermissions(dept).includes(perm.id);
                          return (
                            <td key={dept.id} className="py-3 px-2 text-center">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={granted}
                                data-testid={`matrix-cell-${dept.code}-${perm.id}`}
                                aria-label={`${dept.code} - ${isAr ? perm.labelAr : perm.labelEn}`}
                                onClick={() =>
                                  onToggleDepartmentPermission(dept.id, perm.id)
                                }
                                className={`w-8 h-8 mx-auto rounded-lg border inline-flex items-center justify-center transition-colors ${
                                  granted
                                    ? 'bg-[#0E6B6D] border-[#0E6B6D] text-white'
                                    : 'bg-white border-slate-200 text-transparent hover:border-slate-400'
                                }`}
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  : ADMIN_MODULE_CATALOG.map((mod) => (
                      <tr key={mod.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <p className="text-xs font-bold text-slate-900">
                            {isAr ? mod.labelAr : mod.labelEn}
                          </p>
                        </td>
                        {departments.map((dept) => {
                          const enabled = dept.modules.includes(mod.id);
                          return (
                            <td key={dept.id} className="py-3 px-2 text-center">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={enabled}
                                data-testid={`matrix-mod-${dept.code}-${mod.id}`}
                                aria-label={`${dept.code} - ${isAr ? mod.labelAr : mod.labelEn}`}
                                onClick={() => onToggleDepartmentModule(dept.id, mod.id)}
                                className={`w-8 h-8 mx-auto rounded-lg border inline-flex items-center justify-center transition-colors ${
                                  enabled
                                    ? 'bg-slate-900 border-slate-900 text-white'
                                    : 'bg-white border-slate-200 text-transparent hover:border-slate-400'
                                }`}
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
