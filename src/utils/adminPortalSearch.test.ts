import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_SECTION_DIRECTORY,
  buildAdminQuickJumpCatalog,
  filterAdminQuickJumpItems,
} from './adminPortalSearch.ts';
import { INITIAL_ADMIN_DEPARTMENTS } from './tawseela.ts';

test('buildAdminQuickJumpCatalog indexes all 16 admin sections and active departments', () => {
  const catalog = buildAdminQuickJumpCatalog(INITIAL_ADMIN_DEPARTMENTS);
  assert.equal(ADMIN_SECTION_DIRECTORY.length, 16);
  assert.equal(catalog.length, 16 + INITIAL_ADMIN_DEPARTMENTS.length);
  assert.ok(catalog.some((i) => i.sectionId === 'permissions'));
  assert.ok(catalog.some((i) => i.kind === 'department' && i.titleAr.includes('خدمة العملاء')));
});

test('filterAdminQuickJumpItems ranks exact Arabic/English section and department matches cleanly', () => {
  const catalog = buildAdminQuickJumpCatalog(INITIAL_ADMIN_DEPARTMENTS);

  const permsMatches = filterAdminQuickJumpItems(catalog, 'صلاحيات', 'ar');
  assert.ok(permsMatches.length >= 1);
  assert.equal(permsMatches[0].sectionId, 'permissions');

  const deptMatches = filterAdminQuickJumpItems(catalog, 'CX-SUP', 'ar');
  assert.equal(deptMatches.length, 1);
  assert.equal(deptMatches[0].kind, 'department');
  assert.ok(deptMatches[0].titleAr.includes('خدمة العملاء'));

  const emptyMatches = filterAdminQuickJumpItems(catalog, '', 'ar');
  assert.equal(emptyMatches.length, 8);

  const noMatches = filterAdminQuickJumpItems(catalog, 'zzzz-not-found', 'ar');
  assert.equal(noMatches.length, 0);
});
