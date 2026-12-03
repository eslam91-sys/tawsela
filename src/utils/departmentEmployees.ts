import type {
  AdminDepartment,
  DepartmentEmployee,
  DepartmentEmployeeRole,
  DepartmentEmployeeStatus,
  StudioLanguage,
} from '../types/tawseela.ts';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const DEPT_EMPLOYEE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
export const DEPT_EMPLOYEE_MAX_NAME = 80;
export const DEPT_EMPLOYEE_MAX_JOB_TITLE = 80;
export const DEPT_EMPLOYEE_MAX_EMAIL = 160;
export const DEPT_EMPLOYEE_MAX_PHONE = 32;
export const DEPT_EMPLOYEE_MAX_NOTES = 240;
export const DEPT_EMPLOYEE_MAX_ADDED_BY = 80;

export interface DepartmentEmployeeFormInput {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  role: DepartmentEmployeeRole;
  status?: DepartmentEmployeeStatus;
  notes?: string;
}

export const DEPARTMENT_EMPLOYEE_ROLE_META: ReadonlyArray<{
  id: DepartmentEmployeeRole;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'supervisor',
    labelAr: 'مشرف قسم',
    labelEn: 'Department Supervisor',
    descAr: 'متابعة فريق القسم واعتماد المهام التشغيلية اليومية',
    descEn: 'Leads department staff and approves operational tasks',
  },
  {
    id: 'operator',
    labelAr: 'موظف تشغيلي',
    labelEn: 'Operations Specialist',
    descAr: 'تنفيذ عمليات القسم والرحلات والأسطول بشكل مباشر',
    descEn: 'Executes daily fleet, ride, and dispatch operations',
  },
  {
    id: 'support',
    labelAr: 'أخصائي دعم ومتابعة',
    labelEn: 'Support & Quality Agent',
    descAr: 'الرد المباشر على العملاء ومعالجة التذاكر والمفقودات',
    descEn: 'Handles live customer chat, tickets, and quality follow-ups',
  },
  {
    id: 'auditor',
    labelAr: 'مراقب ومراجع',
    labelEn: 'Compliance Auditor',
    descAr: 'مراجعة التقارير والالتزام التشغيلي وسجلات الجودة',
    descEn: 'Reviews operational reports, SLAs, and compliance logs',
  },
];

export const INITIAL_DEPARTMENT_EMPLOYEES_BY_ID: Record<string, DepartmentEmployee[]> = {
  'dept-fleet': [
    {
      id: 'emp-flt-1',
      departmentId: 'dept-fleet',
      departmentCode: 'OPS-FLT',
      fullName: 'نورهان عادل',
      jobTitle: 'مشرفة اعتماد الكباتن والمركبات',
      email: 'nourhan.adel@tawseela.eg',
      phone: '01012345611',
      role: 'supervisor',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'مسؤولة مراجعة رخص الفئة الفاخرة وتفعيل الحسابات',
      joinedAt: '2026-01-18',
    },
    {
      id: 'emp-flt-2',
      departmentId: 'dept-fleet',
      departmentCode: 'OPS-FLT',
      fullName: 'كريم شوقي',
      jobTitle: 'أخصائي تشغيل الأسطول',
      email: 'karim.shawky@tawseela.eg',
      phone: '01098765422',
      role: 'operator',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'متابعة التزام الكباتن وتحديث فئات المركبات',
      joinedAt: '2026-01-22',
    },
  ],
  'dept-operations': [
    {
      id: 'emp-ops-1',
      departmentId: 'dept-operations',
      departmentCode: 'OPS-DSP',
      fullName: 'سلمى حسام',
      jobTitle: 'مشرفة غرفة الأمان المباشر',
      email: 'salma.hossam@tawseela.eg',
      phone: '01122334455',
      role: 'supervisor',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'متابعة تنبيهات SOS والبث الصوتي المباشر',
      joinedAt: '2026-01-20',
    },
    {
      id: 'emp-ops-2',
      departmentId: 'dept-operations',
      departmentCode: 'OPS-DSP',
      fullName: 'يوسف مجدي',
      jobTitle: 'منسق توجيه الرحلات',
      email: 'youssef.magdy@tawseela.eg',
      phone: '01234567810',
      role: 'operator',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'مراقبة ساعات الذروة في القاهرة الكبرى',
      joinedAt: '2026-02-02',
    },
  ],
  'dept-finance': [
    {
      id: 'emp-fin-1',
      departmentId: 'dept-finance',
      departmentCode: 'FIN-PRC',
      fullName: 'أحمد فوزي',
      jobTitle: 'محلل التسعير والذروة',
      email: 'ahmed.fawzy@tawseela.eg',
      phone: '01066778899',
      role: 'auditor',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'مراجعة معامل الذروة وتقارير التسوية الأسبوعية',
      joinedAt: '2026-02-03',
    },
  ],
  'dept-support': [
    {
      id: 'emp-sup-1',
      departmentId: 'dept-support',
      departmentCode: 'CX-SUP',
      fullName: 'مريم طارق',
      jobTitle: 'أخصائية الشات المباشر وخدمة العملاء',
      email: 'mariam.tarek@tawseela.eg',
      phone: '01551234567',
      role: 'support',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'الرد المباشر على بلاغات الركاب والمفقودات',
      joinedAt: '2026-02-12',
    },
  ],
  'dept-governance': [
    {
      id: 'emp-gov-1',
      departmentId: 'dept-governance',
      departmentCode: 'GOV-SEC',
      fullName: 'حسام الدين علي',
      jobTitle: 'مراجع صلاحيات وأمن إداري',
      email: 'hossam.ali@tawseela.eg',
      phone: '01001122334',
      role: 'auditor',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'مراجعة سجل التغييرات وتدقيق صلاحيات الأقسام',
      joinedAt: '2026-02-19',
    },
  ],
  'dept-growth': [
    {
      id: 'emp-grw-1',
      departmentId: 'dept-growth',
      departmentCode: 'MKT-GRW',
      fullName: 'ندى أشرف',
      jobTitle: 'منسقة حملات العروض والولاء',
      email: 'nada.ashraf@tawseela.eg',
      phone: '01144556677',
      role: 'operator',
      status: 'active',
      addedBy: 'مسئول النظام',
      notes: 'إدارة أكواد الخصم ومتابعة رضا الركاب',
      joinedAt: '2026-02-24',
    },
  ],
};

export function getDepartmentEmployees(dept: AdminDepartment): DepartmentEmployee[] {
  if (Array.isArray(dept.employees)) {
    return dept.employees;
  }
  return INITIAL_DEPARTMENT_EMPLOYEES_BY_ID[dept.id] ?? [];
}

export function hydrateDepartmentsWithEmployees(
  departments: AdminDepartment[]
): AdminDepartment[] {
  return departments.map((dept) => {
    if (Array.isArray(dept.employees)) {
      return dept;
    }
    const seeded = INITIAL_DEPARTMENT_EMPLOYEES_BY_ID[dept.id] ?? [];
    return {
      ...dept,
      employees: seeded,
      staffCount: Math.max(dept.staffCount, seeded.length),
    };
  });
}

export function isValidDepartmentEmployeeId(id: string): boolean {
  return typeof id === 'string' && DEPT_EMPLOYEE_ID_PATTERN.test(id);
}

export function validateDepartmentEmployeeInput(
  input: DepartmentEmployeeFormInput,
  language: StudioLanguage
): { valid: boolean; error?: string } {
  const isAr = language === 'ar';
  const name = input.fullName.trim();
  const title = input.jobTitle.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();

  if (name.length < 2 || name.length > DEPT_EMPLOYEE_MAX_NAME) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال اسم الموظف الكامل (من حرفين إلى 80 حرفاً)'
        : 'Please enter the employee full name (2 to 80 characters)',
    };
  }
  if (title.length < 2 || title.length > DEPT_EMPLOYEE_MAX_JOB_TITLE) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال المسمى الوظيفي للموظف (من حرفين إلى 80 حرفاً)'
        : 'Please enter a valid job title (2 to 80 characters)',
    };
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 6 || phone.length > DEPT_EMPLOYEE_MAX_PHONE) {
    return {
      valid: false,
      error: isAr
        ? 'يرجى إدخال رقم هاتف صحيح للموظف (6 أرقام على الأقل)'
        : 'Please enter a valid employee phone number (at least 6 digits)',
    };
  }
  if (email.length > 0) {
    const emailOk =
      email.length <= DEPT_EMPLOYEE_MAX_EMAIL && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      return {
        valid: false,
        error: isAr
          ? 'صيغة البريد الإلكتروني غير صحيحة'
          : 'Please enter a valid email address',
      };
    }
  }
  if ((input.notes ?? '').trim().length > DEPT_EMPLOYEE_MAX_NOTES) {
    return {
      valid: false,
      error: isAr
        ? `الملاحظات يجب ألا تتجاوز ${DEPT_EMPLOYEE_MAX_NOTES} حرفاً`
        : `Notes must not exceed ${DEPT_EMPLOYEE_MAX_NOTES} characters`,
    };
  }
  return { valid: true };
}

export function sanitizeEmployeeFields(
  input: DepartmentEmployeeFormInput,
  addedBy = 'مسئول النظام'
): {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  role: DepartmentEmployeeRole;
  status: DepartmentEmployeeStatus;
  addedBy: string;
  notes: string;
} {
  const validRoles: DepartmentEmployeeRole[] = ['supervisor', 'operator', 'support', 'auditor'];
  const safeRole: DepartmentEmployeeRole = validRoles.includes(input.role)
    ? input.role
    : 'operator';
  const safeStatus: DepartmentEmployeeStatus =
    input.status === 'suspended' ? 'suspended' : 'active';
  return {
    fullName: input.fullName.trim().slice(0, DEPT_EMPLOYEE_MAX_NAME),
    jobTitle: input.jobTitle.trim().slice(0, DEPT_EMPLOYEE_MAX_JOB_TITLE),
    email: input.email.trim().toLowerCase().slice(0, DEPT_EMPLOYEE_MAX_EMAIL),
    phone: input.phone.trim().slice(0, DEPT_EMPLOYEE_MAX_PHONE),
    role: safeRole,
    status: safeStatus,
    addedBy: (addedBy.trim() || 'مسئول النظام').slice(0, DEPT_EMPLOYEE_MAX_ADDED_BY),
    notes: (input.notes ?? '').trim().slice(0, DEPT_EMPLOYEE_MAX_NOTES),
  };
}

export function addEmployeeToDepartment(
  departments: AdminDepartment[],
  deptId: string,
  input: DepartmentEmployeeFormInput,
  options: { addedBy?: string; addedByUid?: string; employeeId?: string } = {}
): { departments: AdminDepartment[]; created: DepartmentEmployee | null } {
  const targetDept = departments.find((d) => d.id === deptId);
  if (!targetDept) {
    return { departments, created: null };
  }

  const clean = sanitizeEmployeeFields(input, options.addedBy ?? 'مسئول النظام');
  const rawId =
    options.employeeId && isValidDepartmentEmployeeId(options.employeeId)
      ? options.employeeId
      : `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const created: DepartmentEmployee = {
    id: rawId,
    departmentId: targetDept.id,
    departmentCode: targetDept.code,
    fullName: clean.fullName,
    jobTitle: clean.jobTitle,
    email: clean.email,
    phone: clean.phone,
    role: clean.role,
    status: clean.status,
    addedBy: clean.addedBy,
    addedByUid: options.addedByUid,
    notes: clean.notes,
    joinedAt: new Date().toISOString().slice(0, 10),
  };

  const nextDepartments = departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const currentEmployees = getDepartmentEmployees(dept);
    // Idempotency guard: prevent duplicate ID insertion
    if (currentEmployees.some((emp) => emp.id === created.id)) {
      return dept;
    }
    const nextEmployees = [created, ...currentEmployees];
    return {
      ...dept,
      employees: nextEmployees,
      staffCount: Math.max(dept.staffCount + 1, nextEmployees.length),
    };
  });

  return { departments: nextDepartments, created };
}

export function updateDepartmentEmployee(
  departments: AdminDepartment[],
  deptId: string,
  employeeId: string,
  patch: DepartmentEmployeeFormInput
): { departments: AdminDepartment[]; updated: DepartmentEmployee | null } {
  let updatedRecord: DepartmentEmployee | null = null;
  const clean = sanitizeEmployeeFields(patch);

  const nextDepartments = departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const currentEmployees = getDepartmentEmployees(dept);
    const nextEmployees = currentEmployees.map((emp) => {
      if (emp.id !== employeeId) return emp;
      updatedRecord = {
        ...emp,
        fullName: clean.fullName,
        jobTitle: clean.jobTitle,
        email: clean.email,
        phone: clean.phone,
        role: clean.role,
        status: patch.status ?? emp.status,
        notes: clean.notes,
      };
      return updatedRecord;
    });
    return { ...dept, employees: nextEmployees };
  });

  return { departments: nextDepartments, updated: updatedRecord };
}

export function toggleDepartmentEmployeeStatus(
  departments: AdminDepartment[],
  deptId: string,
  employeeId: string
): { departments: AdminDepartment[]; updated: DepartmentEmployee | null } {
  let updatedRecord: DepartmentEmployee | null = null;
  const nextDepartments = departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const nextEmployees = getDepartmentEmployees(dept).map((emp) => {
      if (emp.id !== employeeId) return emp;
      updatedRecord = {
        ...emp,
        status: emp.status === 'active' ? 'suspended' : 'active',
      };
      return updatedRecord;
    });
    return { ...dept, employees: nextEmployees };
  });
  return { departments: nextDepartments, updated: updatedRecord };
}

export function removeEmployeeFromDepartment(
  departments: AdminDepartment[],
  deptId: string,
  employeeId: string
): { departments: AdminDepartment[]; removed: DepartmentEmployee | null } {
  let removedRecord: DepartmentEmployee | null = null;
  const nextDepartments = departments.map((dept) => {
    if (dept.id !== deptId) return dept;
    const currentEmployees = getDepartmentEmployees(dept);
    const found = currentEmployees.find((emp) => emp.id === employeeId) ?? null;
    if (!found) return dept;
    removedRecord = found;
    const nextEmployees = currentEmployees.filter((emp) => emp.id !== employeeId);
    return {
      ...dept,
      employees: nextEmployees,
      staffCount: Math.max(nextEmployees.length, dept.staffCount - 1),
    };
  });
  return { departments: nextDepartments, removed: removedRecord };
}

export function transferDepartmentEmployee(
  departments: AdminDepartment[],
  fromDeptId: string,
  toDeptId: string,
  employeeId: string
): { departments: AdminDepartment[]; transferred: DepartmentEmployee | null } {
  if (fromDeptId === toDeptId) {
    return { departments, transferred: null };
  }
  const sourceDept = departments.find((d) => d.id === fromDeptId);
  const destDept = departments.find((d) => d.id === toDeptId);
  if (!sourceDept || !destDept) {
    return { departments, transferred: null };
  }
  const sourceEmployees = getDepartmentEmployees(sourceDept);
  const target = sourceEmployees.find((emp) => emp.id === employeeId);
  if (!target) {
    return { departments, transferred: null };
  }

  const moved: DepartmentEmployee = {
    ...target,
    departmentId: destDept.id,
    departmentCode: destDept.code,
  };

  const nextDepartments = departments.map((dept) => {
    if (dept.id === fromDeptId) {
      const remaining = getDepartmentEmployees(dept).filter((e) => e.id !== employeeId);
      return {
        ...dept,
        employees: remaining,
        staffCount: Math.max(remaining.length, dept.staffCount - 1),
      };
    }
    if (dept.id === toDeptId) {
      const nextDest = [moved, ...getDepartmentEmployees(dept).filter((e) => e.id !== employeeId)];
      return {
        ...dept,
        employees: nextDest,
        staffCount: Math.max(dept.staffCount + 1, nextDest.length),
      };
    }
    return dept;
  });

  return { departments: nextDepartments, transferred: moved };
}

export function filterDepartmentEmployees(
  employees: DepartmentEmployee[],
  search: string,
  statusFilter: 'all' | DepartmentEmployeeStatus
): DepartmentEmployee[] {
  const q = search.trim().toLowerCase();
  return employees.filter((emp) => {
    if (statusFilter !== 'all' && emp.status !== statusFilter) return false;
    if (!q) return true;
    return (
      emp.fullName.toLowerCase().includes(q) ||
      emp.jobTitle.toLowerCase().includes(q) ||
      emp.phone.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q)
    );
  });
}

export function mergeFirestoreDepartmentEmployees(
  departments: AdminDepartment[],
  remoteEmployees: DepartmentEmployee[]
): AdminDepartment[] {
  if (remoteEmployees.length === 0) return departments;
  const byDept = new Map<string, DepartmentEmployee[]>();
  for (const emp of remoteEmployees) {
    const list = byDept.get(emp.departmentId) ?? [];
    list.push(emp);
    byDept.set(emp.departmentId, list);
  }
  return departments.map((dept) => {
    const incoming = byDept.get(dept.id);
    if (!incoming || incoming.length === 0) return dept;
    const local = getDepartmentEmployees(dept);
    const mergedMap = new Map<string, DepartmentEmployee>();
    for (const emp of local) mergedMap.set(emp.id, emp);
    for (const emp of incoming) mergedMap.set(emp.id, { ...emp, syncedToFirestore: true });
    const merged = Array.from(mergedMap.values());
    return {
      ...dept,
      employees: merged,
      staffCount: Math.max(dept.staffCount, merged.length),
    };
  });
}
