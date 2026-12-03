import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  KeyRound,
  PauseCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdminDepartment,
  AdminPortalSectionId,
  DepartmentAccessLevel,
  StudioLanguage,
} from '../../types/tawseela.ts';
import {
  ADMIN_MODULE_CATALOG,
  ALL_ADMIN_PERMISSIONS,
  DEPARTMENT_ACCENT_COLORS,
  getDepartmentPermissions,
  validateDepartmentInput,
  type DepartmentFormInput,
} from '../../utils/tawseela.ts';
import {
  getDepartmentEmployees,
  type DepartmentEmployeeFormInput,
} from '../../utils/departmentEmployees.ts';
import { DepartmentEmployeesSection } from './DepartmentEmployeesSection.tsx';

interface AdminDepartmentsPanelProps {
  lang: StudioLanguage;
  departments: AdminDepartment[];
  selectedDepartmentId: string | null;
  onSelectDepartment: (deptId: string | null) => void;
  onCreateDepartment: (input: DepartmentFormInput) => void;
  onUpdateDepartment: (id: string, input: DepartmentFormInput) => void;
  onDeleteDepartment: (id: string) => void;
  onToggleDepartmentStatus: (id: string) => void;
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
  onNavigateModule: (moduleId: AdminPortalSectionId) => void;
  onOpenDepartmentPermissions: (deptId: string | null) => void;
}

type PanelMode = 'workspace' | 'editor';
type DomainGroup = 'fleet' | 'riders' | 'governance';

const EMPTY_FORM: DepartmentFormInput = {
  code: '',
  nameAr: '',
  nameEn: '',
  managerName: '',
  descriptionAr: '',
  descriptionEn: '',
  staffCount: 6,
  monthlyBudgetEgp: 45000,
  status: 'active',
  accentColor: DEPARTMENT_ACCENT_COLORS[0],
  modules: ['operations', 'tickets'],
  permissions: ['view_analytics', 'manage_rides', 'manage_tickets'],
  accessLevel: 'operational',
};

const GROUPS: ReadonlyArray<{ id: DomainGroup; labelAr: string; labelEn: string }> = [
  { id: 'fleet', labelAr: 'الأسطول والعمليات والأمان', labelEn: 'Fleet, Operations & Safety' },
  { id: 'riders', labelAr: 'الركاب والمالية والدعم', labelEn: 'Riders, Finance & Support' },
  { id: 'governance', labelAr: 'الحوكمة والتحكم المركزي', labelEn: 'Governance & Core System' },
];

export const AdminDepartmentsPanel: React.FC<AdminDepartmentsPanelProps> = ({
  lang,
  departments,
  selectedDepartmentId,
  onSelectDepartment,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onToggleDepartmentStatus,
  onAddDepartmentEmployee,
  onUpdateDepartmentEmployee,
  onToggleDepartmentEmployeeStatus,
  onTransferDepartmentEmployee,
  onDeleteDepartmentEmployee,
  onAddDepartmentTask,
  onToggleDepartmentTask,
  onDeleteDepartmentTask,
  onNavigateModule,
  onOpenDepartmentPermissions,
}) => {
  const isAr = lang === 'ar';
  const currencyLabel = isAr ? 'ج.م' : 'EGP';
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;

  const [mode, setMode] = useState<PanelMode>('workspace');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DepartmentFormInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Task creation inside selected department workspace
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<'normal' | 'high'>('normal');

  // When a department is clicked in the sidebar, jump right into its expanded workspace
  useEffect(() => {
    if (selectedDepartmentId) {
      setMode('workspace');
      setConfirmDeleteId(null);
    }
  }, [selectedDepartmentId]);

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

  const accessLevelLabel = (level?: DepartmentAccessLevel): string => {
    if (level === 'full') return isAr ? 'صلاحيات تنفيذية كاملة' : 'Full Executive Access';
    if (level === 'readonly') return isAr ? 'إشراف وقراءة فقط' : 'Read-Only Oversight';
    return isAr ? 'صلاحيات تشغيلية مخصصة' : 'Operational Access';
  };

  const getModuleLabel = (id: AdminPortalSectionId): string => {
    const found = ADMIN_MODULE_CATALOG.find((m) => m.id === id);
    if (!found) return id;
    return isAr ? found.labelAr : found.labelEn;
  };

  const toggleModuleInForm = (moduleId: AdminPortalSectionId) => {
    setForm((prev) => {
      const exists = prev.modules.includes(moduleId);
      const nextModules = exists
        ? prev.modules.filter((m) => m !== moduleId)
        : [...prev.modules, moduleId];
      return {
        ...prev,
        modules: nextModules.length > 0 ? nextModules : [moduleId],
      };
    });
  };

  const startCreate = () => {
    setConfirmDeleteId(null);
    setFormError(null);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMode('editor');
  };

  const startEdit = (dept: AdminDepartment) => {
    setConfirmDeleteId(null);
    setFormError(null);
    setEditingId(dept.id);
    setForm({
      code: dept.code,
      nameAr: dept.nameAr,
      nameEn: dept.nameEn,
      managerName: dept.managerName,
      descriptionAr: dept.descriptionAr,
      descriptionEn: dept.descriptionEn,
      staffCount: dept.staffCount,
      monthlyBudgetEgp: dept.monthlyBudgetEgp,
      status: dept.status,
      accentColor: dept.accentColor,
      modules: dept.modules,
      permissions: getDepartmentPermissions(dept),
      accessLevel: dept.accessLevel ?? 'operational',
    });
    setMode('editor');
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setMode('workspace');
  };

  const handleSubmitDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateDepartmentInput(form, lang);
    if (!check.valid) {
      setFormError(check.error ?? null);
      return;
    }
    setFormError(null);
    if (editingId) {
      onUpdateDepartment(editingId, form);
      onSelectDepartment(editingId);
      resetForm();
    } else {
      onCreateDepartment(form);
      onSelectDepartment(null);
      resetForm();
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDepartment || taskTitle.trim().length < 2) return;
    onAddDepartmentTask(activeDepartment.id, taskTitle, taskAssignee, taskPriority);
    setTaskTitle('');
    setTaskAssignee('');
    setTaskPriority('normal');
  };

  return (
    <div className="flex flex-col gap-6" data-testid="admin-departments-panel">
      {/* Header + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr
              ? 'الهيكل التنظيمي وفرق العمل والمهام التشغيلية'
              : 'Organizational Structure, Staff & Operations'}
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {isAr ? 'الأقسام الإدارية' : 'Admin Departments'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isAr
              ? 'اختر أي قسم لإدارة بياناته، موظفيه، مهامه التشغيلية، ووحداته المسندة. يتم تعديل الصلاحيات من صفحة التحكم في الصلاحيات المستقلة.'
              : 'Select any department to manage its profile, staff roster, and tasks. Permissions are managed in the dedicated RBAC Permissions page.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="open-permissions-page-btn"
            onClick={() => onOpenDepartmentPermissions(activeDepartment?.id ?? null)}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 bg-white hover:border-[#0E6B6D] text-slate-800 hover:text-[#0E6B6D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{isAr ? 'التحكم في الصلاحيات (RBAC)' : 'Access Permissions (RBAC)'}</span>
          </button>

          <button
            type="button"
            data-testid="open-create-department-btn"
            onClick={startCreate}
            className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة قسم جديد' : 'New Department'}</span>
          </button>
        </div>
      </div>

      {/* Compact Horizontal Department Switcher Strip */}
      {departments.length > 0 && mode === 'workspace' && (
        <div
          data-testid="department-switcher-strip"
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label={isAr ? 'التبديل بين الأقسام الإدارية' : 'Switch administrative department'}
        >
          {departments.map((dept) => {
            const isSelected = activeDepartment?.id === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`dept-switch-${dept.code}`}
                onClick={() => {
                  onSelectDepartment(dept.id);
                  setConfirmDeleteId(null);
                }}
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
                  {dept.staffCount} {isAr ? 'موظف' : 'staff'}
                </span>
                {dept.status === 'paused' && (
                  <span
                    className={`text-[10px] font-bold ${
                      isSelected ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    ({isAr ? 'موقوف' : 'Paused'})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW 1: EXPANDED FULL-WIDTH DEPARTMENT WORKSPACE & GRANULAR PERMISSIONS */}
      {mode === 'workspace' && (
        <>
          {!activeDepartment ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
              <Building2 className="w-9 h-9 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">
                {isAr
                  ? 'لا توجد أقسام إدارية مسجلة حالياً.'
                  : 'No administrative departments configured yet.'}
              </p>
              <button
                type="button"
                onClick={startCreate}
                className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إنشاء أول قسم إداري' : 'Create First Department'}</span>
              </button>
            </div>
          ) : (
            <section
              data-testid="department-workspace"
              className="flex flex-col gap-6"
            >
              {/* Department Profile & Governance Summary Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: activeDepartment.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="font-bold text-slate-800">{activeDepartment.code}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          activeDepartment.status === 'active'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {activeDepartment.status === 'active' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {activeDepartment.status === 'active'
                            ? isAr
                              ? 'نشط'
                              : 'Active'
                            : isAr
                            ? 'موقوف مؤقتاً'
                            : 'Paused'}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isAr ? 'المدير:' : 'Manager:'}{' '}
                        <strong className="text-slate-800">{activeDepartment.managerName}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {activeDepartment.staffCount} {isAr ? 'موظف' : 'staff'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {activeDepartment.monthlyBudgetEgp.toLocaleString('en-US')}{' '}
                        {currencyLabel} {isAr ? 'شهرياً' : '/ mo'}
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                      {isAr ? activeDepartment.nameAr : activeDepartment.nameEn}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                      {isAr ? activeDepartment.descriptionAr : activeDepartment.descriptionEn}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="workspace-edit-dept-btn"
                      onClick={() => startEdit(activeDepartment)}
                      className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 hover:border-slate-900 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل القسم' : 'Edit Dept'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="workspace-toggle-status-btn"
                      onClick={() => onToggleDepartmentStatus(activeDepartment.id)}
                      className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 hover:border-slate-900 text-xs font-bold text-slate-800 whitespace-nowrap"
                    >
                      {activeDepartment.status === 'active'
                        ? isAr
                          ? 'إيقاف مؤقت'
                          : 'Pause'
                        : isAr
                        ? 'تفعيل القسم'
                        : 'Activate'}
                    </button>

                    {confirmDeleteId === activeDepartment.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = departments.filter(
                              (d) => d.id !== activeDepartment.id
                            );
                            onDeleteDepartment(activeDepartment.id);
                            setConfirmDeleteId(null);
                            onSelectDepartment(remaining[0]?.id ?? null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap"
                        >
                          {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeDepartment.id)}
                        aria-label={isAr ? 'حذف القسم' : 'Delete department'}
                        className="min-h-[38px] min-w-[38px] rounded-xl border border-red-200 hover:bg-red-50 text-red-600 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 4-Column Department Scope KPI Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">
                      {isAr ? 'مستوى الوصول' : 'Access Level'}
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 mt-1">
                      {accessLevelLabel(activeDepartment.accessLevel)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">
                      {isAr ? 'وحدات التحكم المسندة' : 'Assigned Modules'}
                    </p>
                    <p
                      data-testid="workspace-modules-count"
                      className="text-xl font-extrabold font-mono-tabular text-slate-900 mt-1"
                    >
                      {activeDepartment.modules.length}{' '}
                      <span className="text-xs font-semibold text-slate-400">
                        / {ADMIN_MODULE_CATALOG.length}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">
                      {isAr ? 'الصلاحيات التفصيلية المفعّلة' : 'Active Permissions'}
                    </p>
                    <p
                      data-testid="workspace-permissions-count"
                      className="text-xl font-extrabold font-mono-tabular text-[#0E6B6D] mt-1"
                    >
                      {activePermissions.length}{' '}
                      <span className="text-xs font-semibold text-slate-400">
                        / {ALL_ADMIN_PERMISSIONS.length}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">
                      {isAr ? 'المهام المفتوحة' : 'Open Tasks'}
                    </p>
                    <p className="text-xl font-extrabold font-mono-tabular text-slate-900 mt-1">
                      {activeDepartment.tasks.filter((t) => t.status === 'open').length}{' '}
                      <span className="text-xs font-semibold text-slate-400">
                        / {activeDepartment.tasks.length}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Assigned Control Modules Launchpad (Read-Only Navigation; Access Managed in RBAC Page) */}
                <div className="pt-2 border-t border-slate-100 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {isAr
                          ? 'وحدات التحكم المسندة للقسم'
                          : 'Assigned Control Modules'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isAr
                          ? 'اضغط على أي وحدة مسندة لفتح لوحة تشغيلها مباشرة، أو انتقل لصفحة الصلاحيات لتعديل نطاق الوصول.'
                          : 'Click an assigned module to open its dashboard, or go to the RBAC Permissions page to adjust access.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="open-dept-permissions-btn"
                      onClick={() => onOpenDepartmentPermissions(activeDepartment.id)}
                      className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:border-[#0E6B6D] text-xs font-bold text-[#0E6B6D] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل صلاحيات هذا القسم' : 'Manage Dept Permissions'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {activeDepartment.modules.map((modId) => (
                      <button
                        key={modId}
                        type="button"
                        onClick={() => onNavigateModule(modId)}
                        className="min-h-[46px] px-4 rounded-xl bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="truncate">{getModuleLabel(modId)}</span>
                        <ArrowIcon className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* System Administrator Department Employees Roster */}
              <DepartmentEmployeesSection
                lang={lang}
                department={activeDepartment}
                allDepartments={departments}
                onAddEmployee={onAddDepartmentEmployee}
                onUpdateEmployee={onUpdateDepartmentEmployee}
                onToggleEmployeeStatus={onToggleDepartmentEmployeeStatus}
                onTransferEmployee={onTransferDepartmentEmployee}
                onDeleteEmployee={onDeleteDepartmentEmployee}
              />

              {/* Department Operational Tasks Manager (Full Width) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
                <h3 className="text-sm font-bold text-slate-900">
                  {isAr ? 'المهام التشغيلية داخل القسم' : 'Department Operational Tasks'}
                </h3>

                <form
                  onSubmit={handleCreateTask}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    data-testid="dept-task-title-input"
                    placeholder={
                      isAr
                        ? 'أضف مهمة تشغيلية جديدة للقسم...'
                        : 'Add a new operational task...'
                    }
                    className="sm:col-span-6 min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                  <input
                    type="text"
                    list="dept-employees-datalist"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    placeholder={isAr ? 'المسؤول عن التنفيذ' : 'Assignee'}
                    className="sm:col-span-3 min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                  <datalist id="dept-employees-datalist">
                    {getDepartmentEmployees(activeDepartment).map((emp) => (
                      <option key={emp.id} value={emp.fullName} />
                    ))}
                  </datalist>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as 'normal' | 'high')}
                    aria-label={isAr ? 'أولوية المهمة' : 'Task priority'}
                    className="sm:col-span-1 min-h-[42px] px-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900"
                  >
                    <option value="normal">{isAr ? 'عادي' : 'Normal'}</option>
                    <option value="high">{isAr ? 'عاجل' : 'High'}</option>
                  </select>
                  <button
                    type="submit"
                    data-testid="dept-add-task-btn"
                    className="sm:col-span-2 min-h-[42px] px-4 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5557] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إضافة مهمة' : 'Add Task'}</span>
                  </button>
                </form>

                {activeDepartment.tasks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    {isAr
                      ? 'لا توجد مهام مسجلة لهذا القسم حالياً. أضف أول مهمة من الحقل أعلاه.'
                      : 'No tasks logged for this department yet. Add one above.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeDepartment.tasks.map((task) => {
                      const isDone = task.status === 'done';
                      return (
                        <div
                          key={task.id}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onToggleDepartmentTask(activeDepartment.id, task.id)
                            }
                            className="flex items-center gap-3 text-start min-w-0 flex-1"
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-semibold truncate ${
                                  isDone ? 'line-through text-slate-400' : 'text-slate-900'
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                {task.assignee} ·{' '}
                                <span
                                  className={
                                    task.priority === 'high'
                                      ? 'text-red-600 font-semibold'
                                      : ''
                                  }
                                >
                                  {task.priority === 'high'
                                    ? isAr
                                      ? 'أولوية عالية'
                                      : 'High priority'
                                    : isAr
                                    ? 'أولوية عادية'
                                    : 'Normal'}
                                </span>{' '}
                                · {task.createdAt}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onDeleteDepartmentTask(activeDepartment.id, task.id)
                            }
                            aria-label={isAr ? 'حذف المهمة' : 'Delete task'}
                            className="min-w-[34px] min-h-[34px] rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* VIEW 2: FULL-WIDTH CREATE / EDIT DEPARTMENT FORM */}
      {mode === 'editor' && (
        <form
          onSubmit={handleSubmitDepartment}
          data-testid="department-editor-form"
          className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-6"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId
                  ? isAr
                    ? 'تعديل بيانات القسم الإداري'
                    : 'Edit Department Details'
                  : isAr
                  ? 'إنشاء قسم إداري جديد'
                  : 'Create New Administrative Department'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'حدد البيانات الهيكلية للقسم والوحدات الأساسية المسندة له، ويمكنك لاحقاً ضبط الصلاحيات التفصيلية من صفحة الصلاحيات المستقلة.'
                  : 'Configure department structure and initial control modules. Fine-tune granular RBAC permissions in the dedicated Permissions page.'}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              aria-label={isAr ? 'العودة إلى مساحة القسم' : 'Back to workspace'}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 hover:border-slate-900 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
            </button>
          </div>

          {/* Section 1: Department Structure Fields */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label
                htmlFor="dept-name-ar"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'اسم القسم (عربي)' : 'Department Name (Arabic)'}
              </label>
              <input
                id="dept-name-ar"
                data-testid="dept-name-ar-input"
                type="text"
                value={form.nameAr}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, nameAr: e.target.value }));
                }}
                placeholder={isAr ? 'مثال: إدارة الشؤون القانونية' : 'e.g. إدارة الشؤون القانونية'}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-name-en"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
              </label>
              <input
                id="dept-name-en"
                type="text"
                value={form.nameEn}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, nameEn: e.target.value }))
                }
                placeholder="Legal & Compliance"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="dept-code"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'كود القسم' : 'Dept Code'}
              </label>
              <input
                id="dept-code"
                data-testid="dept-code-input"
                type="text"
                value={form.code}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, code: e.target.value }));
                }}
                placeholder="LGL-01"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="dept-staff"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'عدد الموظفين' : 'Staff Count'}
              </label>
              <input
                id="dept-staff"
                type="number"
                min={1}
                value={form.staffCount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, staffCount: Number(e.target.value) }))
                }
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-manager"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'مدير القسم' : 'Department Manager'}
              </label>
              <input
                id="dept-manager"
                data-testid="dept-manager-input"
                type="text"
                value={form.managerName}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, managerName: e.target.value }));
                }}
                placeholder={isAr ? 'مثال: أ. مروة الشافعي' : 'e.g. Marwa El-Shafie'}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-budget"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? `الميزانية الشهرية (${currencyLabel})` : `Monthly Budget (${currencyLabel})`}
              </label>
              <input
                id="dept-budget"
                type="number"
                min={0}
                step={500}
                value={form.monthlyBudgetEgp}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    monthlyBudgetEgp: Number(e.target.value),
                  }))
                }
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900"
              />
            </div>

            <div className="md:col-span-4">
              <p className="block text-xs font-semibold text-slate-600 mb-2">
                {isAr ? 'لون القسم المميز' : 'Department Accent Color'}
              </p>
              <div className="flex items-center gap-2.5 pt-0.5">
                {DEPARTMENT_ACCENT_COLORS.map((hex) => {
                  const active = form.accentColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={hex}
                      aria-pressed={active}
                      onClick={() => setForm((prev) => ({ ...prev, accentColor: hex }))}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform ${
                        active ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    >
                      {active && <Check className="w-4 h-4 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-12">
              <label
                htmlFor="dept-desc-ar"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                {isAr ? 'وصف مهام القسم ونطاق مسؤولياته' : 'Department Scope & Responsibilities'}
              </label>
              <textarea
                id="dept-desc-ar"
                rows={2}
                value={form.descriptionAr}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    descriptionAr: e.target.value,
                    descriptionEn: prev.descriptionEn || e.target.value,
                  }))
                }
                placeholder={
                  isAr
                    ? 'اشرح مسؤوليات القسم وصلاحياته داخل التطبيق...'
                    : 'Describe this department’s responsibilities...'
                }
                className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Section 2: Grouped Control Modules Selector */}
          <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isAr ? 'وحدات التحكم المسندة للقسم' : 'Assigned Control Modules'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {GROUPS.map((grp) => (
                <div
                  key={grp.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 flex flex-col gap-2"
                >
                  <p className="text-xs font-bold text-slate-700">
                    {isAr ? grp.labelAr : grp.labelEn}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ADMIN_MODULE_CATALOG.filter((m) => m.group === grp.id).map((mod) => {
                      const checked = form.modules.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          aria-pressed={checked}
                          onClick={() => toggleModuleInForm(mod.id)}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold text-start flex items-center justify-between gap-2 transition-colors ${
                            checked
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span className="truncate">{isAr ? mod.labelAr : mod.labelEn}</span>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              checked ? 'bg-[#0E6B6D] text-white' : 'border border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-red-600">{formError}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] px-5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              data-testid="submit-department-btn"
              className="min-h-[44px] px-6 rounded-xl bg-slate-900 hover:bg-[#0E6B6D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {editingId
                  ? isAr
                    ? 'حفظ تعديلات القسم'
                    : 'Save Department'
                  : isAr
                  ? 'إنشاء القسم الإداري'
                  : 'Create Department'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
