import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ADMIN_DEPARTMENTS } from './tawseela.ts';
import {
  addEmployeeToDepartment,
  filterDepartmentEmployees,
  getDepartmentEmployees,
  hydrateDepartmentsWithEmployees,
  isValidDepartmentEmployeeId,
  removeEmployeeFromDepartment,
  toggleDepartmentEmployeeStatus,
  transferDepartmentEmployee,
  updateDepartmentEmployee,
  validateDepartmentEmployeeInput,
} from './departmentEmployees.ts';

test('validateDepartmentEmployeeInput enforces name, title, phone, email, and notes bounds', () => {
  assert.equal(
    validateDepartmentEmployeeInput(
      { fullName: 'أ', jobTitle: 'مشرف', email: '', phone: '01012345678', role: 'supervisor' },
      'ar'
    ).valid,
    false
  );
  assert.equal(
    validateDepartmentEmployeeInput(
      { fullName: 'سارة علي', jobTitle: 'م', email: '', phone: '01012345678', role: 'operator' },
      'ar'
    ).valid,
    false
  );
  assert.equal(
    validateDepartmentEmployeeInput(
      { fullName: 'سارة علي', jobTitle: 'مشرفة تشغيل', email: 'bad-email', phone: '01012345678', role: 'operator' },
      'ar'
    ).valid,
    false
  );
  assert.equal(
    validateDepartmentEmployeeInput(
      { fullName: 'سارة علي', jobTitle: 'مشرفة تشغيل', email: 'sara@tawseela.eg', phone: '123', role: 'operator' },
      'ar'
    ).valid,
    false
  );
  assert.equal(
    validateDepartmentEmployeeInput(
      {
        fullName: 'سارة علي',
        jobTitle: 'مشرفة تشغيل',
        email: 'sara@tawseela.eg',
        phone: '01012345678',
        role: 'supervisor',
        notes: 'صلاحية كاملة لإدارة وردية الصباح',
      },
      'ar'
    ).valid,
    true
  );
  assert.equal(isValidDepartmentEmployeeId('emp-123_abc'), true);
  assert.equal(isValidDepartmentEmployeeId('bad$id/path'), false);
});

test('addEmployeeToDepartment adds employee idempotently and updates staffCount', () => {
  const hydrated = hydrateDepartmentsWithEmployees(INITIAL_ADMIN_DEPARTMENTS);
  const target = hydrated[0];
  const initialStaff = target.staffCount;
  const initialRosterLen = getDepartmentEmployees(target).length;

  const { departments: afterAdd, created } = addEmployeeToDepartment(
    hydrated,
    target.id,
    {
      fullName: 'محمود خليل',
      jobTitle: 'منسق جودة الكباتن',
      email: 'mahmoud@tawseela.eg',
      phone: '01099887766',
      role: 'operator',
      notes: 'مضاف بواسطة مسئول النظام',
    },
    { addedBy: 'مسئول النظام', employeeId: 'emp-custom-01' }
  );

  assert.ok(created);
  assert.equal(created.departmentId, target.id);
  assert.equal(created.departmentCode, target.code);
  assert.equal(created.addedBy, 'مسئول النظام');
  assert.equal(afterAdd[0].staffCount, initialStaff + 1);
  assert.equal(getDepartmentEmployees(afterAdd[0]).length, initialRosterLen + 1);
  assert.equal(getDepartmentEmployees(afterAdd[0])[0].id, 'emp-custom-01');

  // Re-adding the same ID is idempotent
  const duplicateAttempt = addEmployeeToDepartment(
    afterAdd,
    target.id,
    {
      fullName: 'محمود خليل',
      jobTitle: 'منسق جودة الكباتن',
      email: 'mahmoud@tawseela.eg',
      phone: '01099887766',
      role: 'operator',
    },
    { employeeId: 'emp-custom-01' }
  );
  assert.equal(getDepartmentEmployees(duplicateAttempt.departments[0]).length, initialRosterLen + 1);
});

test('update, toggle status, transfer, filter, and remove employee work across departments', () => {
  const hydrated = hydrateDepartmentsWithEmployees(INITIAL_ADMIN_DEPARTMENTS);
  const deptA = hydrated[0];
  const deptB = hydrated[3];
  const firstEmp = getDepartmentEmployees(deptA)[0];

  // Update
  const { departments: afterEdit, updated } = updateDepartmentEmployee(
    hydrated,
    deptA.id,
    firstEmp.id,
    {
      fullName: firstEmp.fullName,
      jobTitle: 'مديرة عمليات الأسطول',
      email: firstEmp.email,
      phone: firstEmp.phone,
      role: 'supervisor',
      notes: 'تمت الترقية',
    }
  );
  assert.equal(updated?.jobTitle, 'مديرة عمليات الأسطول');

  // Toggle status
  const { departments: afterToggle, updated: toggled } = toggleDepartmentEmployeeStatus(
    afterEdit,
    deptA.id,
    firstEmp.id
  );
  assert.equal(toggled?.status, 'suspended');

  // Filter
  const suspendedOnly = filterDepartmentEmployees(
    getDepartmentEmployees(afterToggle[0]),
    '',
    'suspended'
  );
  assert.equal(suspendedOnly.length, 1);
  assert.equal(suspendedOnly[0].id, firstEmp.id);

  // Transfer from deptA to deptB
  const staffABefore = afterToggle[0].staffCount;
  const staffBBefore = afterToggle[3].staffCount;
  const { departments: afterTransfer, transferred } = transferDepartmentEmployee(
    afterToggle,
    deptA.id,
    deptB.id,
    firstEmp.id
  );
  assert.ok(transferred);
  assert.equal(transferred.departmentId, deptB.id);
  assert.equal(transferred.departmentCode, deptB.code);
  assert.equal(afterTransfer[0].staffCount, staffABefore - 1);
  assert.equal(afterTransfer[3].staffCount, staffBBefore + 1);
  assert.equal(
    getDepartmentEmployees(afterTransfer[0]).some((e) => e.id === firstEmp.id),
    false
  );
  assert.equal(
    getDepartmentEmployees(afterTransfer[3]).some((e) => e.id === firstEmp.id),
    true
  );

  // Remove
  const { departments: afterRemove, removed } = removeEmployeeFromDepartment(
    afterTransfer,
    deptB.id,
    firstEmp.id
  );
  assert.equal(removed?.id, firstEmp.id);
  assert.equal(afterRemove[3].staffCount, staffBBefore);
  assert.equal(
    getDepartmentEmployees(afterRemove[3]).some((e) => e.id === firstEmp.id),
    false
  );
});
