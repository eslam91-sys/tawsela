import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Mail,
  PauseCircle,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminDepartment,
  DepartmentEmployee,
  DepartmentEmployeeRole,
  DepartmentEmployeeStatus,
  StudioLanguage,
} from '../../types/tawseela.ts';
import {
  DEPARTMENT_EMPLOYEE_ROLE_META,
  DEPT_EMPLOYEE_MAX_EMAIL,
  DEPT_EMPLOYEE_MAX_JOB_TITLE,
  DEPT_EMPLOYEE_MAX_NAME,
  DEPT_EMPLOYEE_MAX_NOTES,
  DEPT_EMPLOYEE_MAX_PHONE,
  filterDepartmentEmployees,
  getDepartmentEmployees,
  validateDepartmentEmployeeInput,
  type DepartmentEmployeeFormInput,
} from '../../utils/departmentEmployees.ts';
import { DEFAULT_PAGE_SIZE } from '../../utils/performance.ts';

interface DepartmentEmployeesSectionProps {
  lang: StudioLanguage;
  department: AdminDepartment;
  allDepartments: AdminDepartment[];
  onAddEmployee: (deptId: string, input: DepartmentEmployeeFormInput) => void;
  onUpdateEmployee: (
    deptId: string,
    employeeId: string,
    input: DepartmentEmployeeFormInput
  ) => void;
  onToggleEmployeeStatus: (deptId: string, employeeId: string) => void;
  onTransferEmployee: (fromDeptId: string, toDeptId: string, employeeId: string) => void;
  onDeleteEmployee: (deptId: string, employeeId: string) => void;
}

const EMPTY_EMPLOYEE_FORM: DepartmentEmployeeFormInput = {
  fullName: '',
  jobTitle: '',
  email: '',
  phone: '',
  role: 'operator',
  status: 'active',
  notes: '',
};

export const DepartmentEmployeesSection: React.FC<DepartmentEmployeesSectionProps> = ({
  lang,
  department,
  allDepartments,
  onAddEmployee,
  onUpdateEmployee,
  onToggleEmployeeStatus,
  onTransferEmployee,
  onDeleteEmployee,
}) => {
  const isAr = lang === 'ar';
  const employees = useMemo(() => getDepartmentEmployees(department), [department]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [form, setForm] = useState<DepartmentEmployeeFormInput>(EMPTY_EMPLOYEE_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DepartmentEmployeeStatus>('all');
  const [visibleCount, setVisibleCount] = useState(DEFAULT_PAGE_SIZE);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [transferTargetDeptId, setTransferTargetDeptId] = useState<string>('');

  const filteredEmployees = useMemo(
    () => filterDepartmentEmployees(employees, search, statusFilter),
    [employees, search, statusFilter]
  );

  const visibleEmployees = useMemo(
    () => filteredEmployees.slice(0, visibleCount),
    [filteredEmployees, visibleCount]
  );

  const otherDepartments = useMemo(
    () => allDepartments.filter((d) => d.id !== department.id),
    [allDepartments, department.id]
  );

  const activeCount = useMemo(
    () => employees.filter((e) => e.status === 'active').length,
    [employees]
  );

  const roleLabel = (role: DepartmentEmployeeRole): string => {
    const meta = DEPARTMENT_EMPLOYEE_ROLE_META.find((r) => r.id === role);
    if (!meta) return role;
    return isAr ? meta.labelAr : meta.labelEn;
  };

  const openAddForm = () => {
    setEditingEmployeeId(null);
    setForm(EMPTY_EMPLOYEE_FORM);
    setFormError(null);
    setConfirmDeleteId(null);
    setTransferringId(null);
    setFormOpen(true);
  };

  const openEditForm = (emp: DepartmentEmployee) => {
    setEditingEmployeeId(emp.id);
    setForm({
      fullName: emp.fullName,
      jobTitle: emp.jobTitle,
      email: emp.email,
      phone: emp.phone,
      role: emp.role,
      status: emp.status,
      notes: emp.notes ?? '',
    });
    setFormError(null);
    setConfirmDeleteId(null);
    setTransferringId(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingEmployeeId(null);
    setForm(EMPTY_EMPLOYEE_FORM);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const check = validateDepartmentEmployeeInput(form, lang);
    if (!check.valid) {
      setFormError(check.error ?? null);
      return;
    }
    setIsSubmitting(true);
    setFormError(null);
    try {
      if (editingEmployeeId) {
        onUpdateEmployee(department.id, editingEmployeeId, form);
      } else {
        onAddEmployee(department.id, form);
      }
      closeForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const startTransfer = (emp: DepartmentEmployee) => {
    setConfirmDeleteId(null);
    setTransferringId(emp.id);
    setTransferTargetDeptId(otherDepartments[0]?.id ?? '');
  };

  const confirmTransfer = (employeeId: string) => {
    if (!transferTargetDeptId) return;
    onTransferEmployee(department.id, transferTargetDeptId, employeeId);
    setTransferringId(null);
    setTransferTargetDeptId('');
  };

  return (
    <section
      data-testid="department-employees-section"
      aria-labelledby="dept-employees-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E6B6D]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? 'صلاحية مسئول النظام الكاملة · إضافة وإدارة موظفي القسم'
                : 'System Administrator Full Authority · Department Staff Management'}
            </span>
          </div>
          <h3
            id="dept-employees-heading"
            className="text-base font-extrabold text-slate-900 mt-1 flex flex-wrap items-center gap-2"
          >
            <span>
              {isAr ? `موظفو قسم ${department.nameAr}` : `${department.nameEn} Staff Roster`}
            </span>
            <span
              data-testid="dept-employees-count"
              className="text-xs font-mono-tabular font-bold text-slate-500"
            >
              ({employees.length} {isAr ? 'مسجل' : 'registered'} · {activeCount}{' '}
              {isAr ? 'نشط' : 'active'})
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? 'يمتلك مسئول النظام صلاحية كاملة لإضافة الموظفين وتعديل أدوارهم ونقلهم بين الأقسام أو إيقافهم فوراً.'
              : 'System Administrators hold full authority to add employees, assign roles, transfer across departments, or suspend access immediately.'}
          </p>
        </div>

        <button
          type="button"
          data-testid="open-add-dept-employee-btn"
          onClick={formOpen && !editingEmployeeId ? closeForm : openAddForm}
          className="min-h-[40px] px-4 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5557] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {formOpen && !editingEmployeeId ? (
            <>
              <X className="w-4 h-4" />
              <span>{isAr ? 'إغلاق النموذج' : 'Close Form'}</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>{isAr ? 'إضافة موظف للقسم' : 'Add Employee to Dept'}</span>
            </>
          )}
        </button>
      </div>

      {/* Add / Edit Employee Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          data-testid="dept-employee-form"
          className="rounded-xl border border-[#0E6B6D]/30 bg-slate-50/80 p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-900">
              {editingEmployeeId
                ? isAr
                  ? 'تعديل بيانات الموظف داخل القسم'
                  : 'Edit Department Employee'
                : isAr
                ? `إضافة موظف جديد إلى ${department.nameAr}`
                : `Add New Employee to ${department.nameEn}`}
            </h4>
            <button
              type="button"
              onClick={closeForm}
              aria-label={isAr ? 'إلغاء النموذج' : 'Cancel employee form'}
              className="min-w-[34px] min-h-[34px] rounded-lg hover:bg-slate-200/70 text-slate-500 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'اسم الموظف الكامل *' : 'Full Name *'}
              </label>
              <input
                id="dept-emp-name"
                data-testid="dept-emp-name-input"
                type="text"
                maxLength={DEPT_EMPLOYEE_MAX_NAME}
                value={form.fullName}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, fullName: e.target.value }));
                }}
                placeholder={isAr ? 'مثال: عمر شريف عبد الله' : 'e.g. Omar Sherif'}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-title"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'المسمى الوظيفي *' : 'Job Title *'}
              </label>
              <input
                id="dept-emp-title"
                data-testid="dept-emp-title-input"
                type="text"
                maxLength={DEPT_EMPLOYEE_MAX_JOB_TITLE}
                value={form.jobTitle}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, jobTitle: e.target.value }));
                }}
                placeholder={isAr ? 'مثال: أخصائي تشغيل ومتابعة' : 'e.g. Operations Coordinator'}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-role"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'الدور التشغيلي والصلاحية' : 'Operational Role'}
              </label>
              <select
                id="dept-emp-role"
                data-testid="dept-emp-role-select"
                value={form.role}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    role: e.target.value as DepartmentEmployeeRole,
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              >
                {DEPARTMENT_EMPLOYEE_ROLE_META.map((r) => (
                  <option key={r.id} value={r.id}>
                    {isAr ? r.labelAr : r.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-phone"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
              </label>
              <input
                id="dept-emp-phone"
                data-testid="dept-emp-phone-input"
                type="tel"
                dir="ltr"
                maxLength={DEPT_EMPLOYEE_MAX_PHONE}
                value={form.phone}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, phone: e.target.value }));
                }}
                placeholder="01012345678"
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)'}
              </label>
              <input
                id="dept-emp-email"
                data-testid="dept-emp-email-input"
                type="email"
                dir="ltr"
                maxLength={DEPT_EMPLOYEE_MAX_EMAIL}
                value={form.email}
                onChange={(e) => {
                  setFormError(null);
                  setForm((prev) => ({ ...prev, email: e.target.value }));
                }}
                placeholder="employee@tawseela.eg"
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="dept-emp-notes"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isAr ? 'ملاحظات التكليف' : 'Assignment Notes'}
              </label>
              <input
                id="dept-emp-notes"
                data-testid="dept-emp-notes-input"
                type="text"
                maxLength={DEPT_EMPLOYEE_MAX_NOTES}
                value={form.notes ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder={isAr ? 'مثال: وردية الصباح · متابعة القاهرة' : 'e.g. Morning shift lead'}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-slate-900"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid="dept-emp-submit-btn"
              className="min-h-[38px] px-4 rounded-lg bg-slate-900 hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>
                {editingEmployeeId
                  ? isAr
                    ? 'حفظ تعديلات الموظف'
                    : 'Save Employee'
                  : isAr
                  ? 'اعتماد وإضافة الموظف'
                  : 'Confirm & Add Employee'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            data-testid="dept-emp-search-input"
            aria-label={isAr ? 'بحث في موظفي القسم' : 'Search department employees'}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(DEFAULT_PAGE_SIZE);
            }}
            placeholder={
              isAr
                ? 'ابحث بالاسم، المسمى الوظيفي، الهاتف، أو البريد...'
                : 'Search by name, title, phone, or email...'
            }
            className="w-full min-h-[38px] ps-9 pe-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-[#0E6B6D] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {(
            [
              { id: 'all', label: isAr ? 'الكل' : 'All' },
              { id: 'active', label: isAr ? 'نشط' : 'Active' },
              { id: 'suspended', label: isAr ? 'موقوف' : 'Suspended' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Roster Table or Empty State */}
      {filteredEmployees.length === 0 ? (
        <div className="py-8 text-center flex flex-col items-center gap-2.5 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
          <Users className="w-7 h-7 text-slate-300" />
          <p className="text-xs font-semibold text-slate-600">
            {employees.length === 0
              ? isAr
                ? 'لا يوجد موظفون مضافون في هذا القسم بعد.'
                : 'No employees added to this department yet.'
              : isAr
              ? 'لا يوجد موظفون مطابقون لخيارات البحث أو التصفية.'
              : 'No employees match the current search or filter.'}
          </p>
          {employees.length === 0 && !formOpen && (
            <button
              type="button"
              onClick={openAddForm}
              className="min-h-[36px] px-3.5 rounded-lg bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة أول موظف في القسم' : 'Add First Employee'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pe-3 text-start">{isAr ? 'الموظف والمنصب' : 'Employee & Title'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'التواصل' : 'Contact'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'الدور التشغيلي' : 'Role'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="py-2.5 px-3 text-start">{isAr ? 'تاريخ الإضافة' : 'Joined'}</th>
                <th className="py-2.5 ps-3 text-end">{isAr ? 'إدارة' : 'Manage'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visibleEmployees.map((emp) => {
                const isActive = emp.status === 'active';
                const isConfirmDelete = confirmDeleteId === emp.id;
                const isTransferring = transferringId === emp.id;
                return (
                  <tr
                    key={emp.id}
                    data-testid={`dept-emp-row-${emp.id}`}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 pe-3">
                      <p className="font-bold text-slate-900 text-sm">{emp.fullName}</p>
                      <p className="text-slate-600">{emp.jobTitle}</p>
                      {emp.notes && (
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {emp.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <p
                        dir="ltr"
                        className="font-mono-tabular text-slate-800 inline-flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{emp.phone}</span>
                      </p>
                      {emp.email && (
                        <p
                          dir="ltr"
                          className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5"
                        >
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{emp.email}</span>
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800">{roleLabel(emp.role)}</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {isAr ? `بواسطة ${emp.addedBy}` : `By ${emp.addedBy}`}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isActive ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isActive ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isActive
                            ? isAr
                              ? 'نشط'
                              : 'Active'
                            : isAr
                            ? 'موقوف'
                            : 'Suspended'}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-500 whitespace-nowrap">
                      {emp.joinedAt}
                    </td>
                    <td className="py-3 ps-3 text-end">
                      {isConfirmDelete ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            data-testid={`dept-emp-confirm-delete-${emp.id}`}
                            onClick={() => {
                              onDeleteEmployee(department.id, emp.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold whitespace-nowrap"
                          >
                            {isAr ? 'تأكيد الحذف' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[32px] px-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : isTransferring ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <select
                            aria-label={isAr ? 'اختيار القسم المنقول إليه' : 'Select target department'}
                            value={transferTargetDeptId}
                            onChange={(e) => setTransferTargetDeptId(e.target.value)}
                            className="min-h-[32px] max-w-[160px] px-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                          >
                            {otherDepartments.map((d) => (
                              <option key={d.id} value={d.id}>
                                {isAr ? d.nameAr : d.nameEn}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => confirmTransfer(emp.id)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-[#0E6B6D] text-white font-bold whitespace-nowrap"
                          >
                            {isAr ? 'نقل' : 'Move'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransferringId(null)}
                            className="min-h-[32px] px-2 rounded-lg border border-slate-300 text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleEmployeeStatus(department.id, emp.id)}
                            aria-label={
                              isActive
                                ? isAr
                                  ? `إيقاف الموظف ${emp.fullName}`
                                  : `Suspend ${emp.fullName}`
                                : isAr
                                ? `تفعيل الموظف ${emp.fullName}`
                                : `Activate ${emp.fullName}`
                            }
                            className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 hover:border-slate-900 text-slate-700 font-semibold whitespace-nowrap"
                          >
                            {isActive
                              ? isAr
                                ? 'إيقاف'
                                : 'Suspend'
                              : isAr
                              ? 'تفعيل'
                              : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(emp)}
                            aria-label={
                              isAr ? `تعديل الموظف ${emp.fullName}` : `Edit ${emp.fullName}`
                            }
                            className="min-h-[32px] min-w-[32px] px-2 rounded-lg border border-slate-200 hover:border-slate-900 text-slate-700 inline-flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {otherDepartments.length > 0 && (
                            <button
                              type="button"
                              onClick={() => startTransfer(emp)}
                              aria-label={
                                isAr
                                  ? `نقل الموظف ${emp.fullName} لقسم آخر`
                                  : `Transfer ${emp.fullName}`
                              }
                              title={isAr ? 'نقل لقسم آخر' : 'Transfer to another department'}
                              className="min-h-[32px] min-w-[32px] px-2 rounded-lg border border-slate-200 hover:border-[#0E6B6D] text-[#0E6B6D] inline-flex items-center justify-center"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setTransferringId(null);
                              setConfirmDeleteId(emp.id);
                            }}
                            aria-label={
                              isAr ? `حذف الموظف ${emp.fullName}` : `Delete ${emp.fullName}`
                            }
                            className="min-h-[32px] min-w-[32px] px-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredEmployees.length > visibleCount && (
            <div className="pt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + DEFAULT_PAGE_SIZE)}
                className="min-h-[36px] px-4 rounded-xl border border-slate-200 hover:border-slate-900 text-xs font-bold text-slate-700"
              >
                {isAr
                  ? `عرض المزيد (${filteredEmployees.length - visibleCount} متبقي)`
                  : `Load more (${filteredEmployees.length - visibleCount} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
