import type { AdminDepartment, AdminPortalSectionId, StudioLanguage } from '../types/tawseela.ts';

export type AdminQuickJumpKind = 'section' | 'department';

export interface AdminQuickJumpItem {
  id: string;
  kind: AdminQuickJumpKind;
  sectionId: AdminPortalSectionId;
  departmentId?: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  groupAr: string;
  groupEn: string;
  keywords: string;
  accentColor?: string;
}

export const ADMIN_SECTION_DIRECTORY: ReadonlyArray<
  Omit<AdminQuickJumpItem, 'id' | 'kind' | 'departmentId' | 'accentColor'>
> = [
  {
    sectionId: 'overview',
    titleAr: 'نظرة عامة تنفيذية',
    titleEn: 'Executive Overview',
    subtitleAr: 'ملخص الأداء والوصول السريع لمهام الإدارة اليومية',
    subtitleEn: 'Performance snapshot and daily operations launchpad',
    groupAr: 'القيادة والمتابعة',
    groupEn: 'Command & Monitoring',
    keywords: 'رئيسية ملخص overview home dashboard',
  },
  {
    sectionId: 'sysadmin-monitor',
    titleAr: 'متابعة مسئول النظام',
    titleEn: 'System Admin Monitor',
    subtitleAr: 'التنبيهات الحرجة، التزام الأقسام، وإضافة موظفين مباشرة',
    subtitleEn: 'Critical alerts, department compliance, and quick staff onboarding',
    groupAr: 'القيادة والمتابعة',
    groupEn: 'Command & Monitoring',
    keywords: 'مراقبة تنبيهات موظف monitor alerts sysadmin sos',
  },
  {
    sectionId: 'operations',
    titleAr: 'عمليات الرحلات',
    titleEn: 'Ride Operations',
    subtitleAr: 'متابعة الرحلة النشطة وسجل الرحلات وتعديلها',
    subtitleEn: 'Live active ride controls and trip history',
    groupAr: 'التشغيل والأسطول',
    groupEn: 'Fleet & Operations',
    keywords: 'رحلات رحلة جارية عمليات rides trips active dispatch',
  },
  {
    sectionId: 'captains',
    titleAr: 'الكباتن والأسطول',
    titleEn: 'Fleet & Captains',
    subtitleAr: 'إضافة وتعديل وإيقاف الكباتن والمركبات',
    subtitleEn: 'Manage drivers, vehicles, and active status',
    groupAr: 'التشغيل والأسطول',
    groupEn: 'Fleet & Operations',
    keywords: 'كابتن سائق اسطول سيارات captains drivers fleet vehicles',
  },
  {
    sectionId: 'leaderboard',
    titleAr: 'لوحة شرف الكباتن',
    titleEn: 'Captain Leaderboard',
    subtitleAr: 'ترتيب الكباتن حسب الأداء والتقييمات وعدد الرحلات',
    subtitleEn: 'Top-performing captains ranked by score and trips',
    groupAr: 'التشغيل والأسطول',
    groupEn: 'Fleet & Operations',
    keywords: 'شرف ترتيب افضل كابتن leaderboard ranking top',
  },
  {
    sectionId: 'safety-audio',
    titleAr: 'البث الصوتي والأمان',
    titleEn: 'Live Safety Audio',
    subtitleAr: 'الاستماع المباشر وبلاغات الطوارئ SOS',
    subtitleEn: 'Live cabin audio monitoring and SOS response',
    groupAr: 'التشغيل والأسطول',
    groupEn: 'Fleet & Operations',
    keywords: 'صوت امان طوارئ بث safety audio sos microphone',
  },
  {
    sectionId: 'map-markers',
    titleAr: 'أيقونات الخريطة',
    titleEn: 'Map Vehicle Icons',
    subtitleAr: 'تخصيص أشكال وألوان السيارات الاقتصادية والفاخرة على الخريطة',
    subtitleEn: 'Customize economy and luxury vehicle icons on Google Maps',
    groupAr: 'التشغيل والأسطول',
    groupEn: 'Fleet & Operations',
    keywords: 'خريطة ايقونات سيارات markers map icons google',
  },
  {
    sectionId: 'live-chat',
    titleAr: 'الشات المباشر مع العملاء',
    titleEn: 'Live Support Chat',
    subtitleAr: 'الرد الفوري على محادثات الركاب والكباتن',
    subtitleEn: 'Real-time messaging with riders and captains',
    groupAr: 'العملاء والمالية',
    groupEn: 'Customers & Finance',
    keywords: 'شات محادثة دعم عملاء رسائل chat live support messages',
  },
  {
    sectionId: 'tickets',
    titleAr: 'تذاكر الدعم',
    titleEn: 'Support Desk',
    subtitleAr: 'متابعة وإغلاق بلاغات الركاب والمفقودات',
    subtitleEn: 'Resolve customer tickets and lost item reports',
    groupAr: 'العملاء والمالية',
    groupEn: 'Customers & Finance',
    keywords: 'تذاكر بلاغات شكاوى دعم tickets support desk',
  },
  {
    sectionId: 'rider',
    titleAr: 'الركاب والتقييمات',
    titleEn: 'Riders & Ratings',
    subtitleAr: 'حسابات الركاب، أرصدة المحفظة، وتقييمات الرحلات',
    subtitleEn: 'Rider profiles, wallet balances, and ratings',
    groupAr: 'العملاء والمالية',
    groupEn: 'Customers & Finance',
    keywords: 'ركاب محفظة رصيد تقييم riders wallet ratings customers',
  },
  {
    sectionId: 'pricing',
    titleAr: 'التسعير والتعريفة',
    titleEn: 'Pricing Rules',
    subtitleAr: 'فتح العداد، سعر الكيلومتر، ومعاملات الفئات',
    subtitleEn: 'Base fare, per-km rate, and tier multipliers',
    groupAr: 'العملاء والمالية',
    groupEn: 'Customers & Finance',
    keywords: 'سعر تعريفة تسعير مالية pricing fare tariff money',
  },
  {
    sectionId: 'departments',
    titleAr: 'الأقسام الإدارية',
    titleEn: 'Admin Departments',
    subtitleAr: 'الهيكل التنظيمي، سجل الموظفين، والمهام التشغيلية',
    subtitleEn: 'Departments, staff roster, and operational tasks',
    groupAr: 'التنظيم والحوكمة',
    groupEn: 'Organization & Governance',
    keywords: 'اقسام قسم موظفين مهام departments staff employees team',
  },
  {
    sectionId: 'permissions',
    titleAr: 'إدارة الصلاحيات (RBAC)',
    titleEn: 'Access Permissions (RBAC)',
    subtitleAr: 'تحكم تفصيلي في صلاحيات الأقسام ومصفوفة الوصول الشاملة',
    subtitleEn: 'Granular RBAC toggles, presets, and permissions matrix',
    groupAr: 'التنظيم والحوكمة',
    groupEn: 'Organization & Governance',
    keywords: 'صلاحيات صلاحية امان وصول مصفوفة rbac permissions access matrix',
  },
  {
    sectionId: 'company-info',
    titleAr: 'معلومات الشركة',
    titleEn: 'Company Information',
    subtitleAr: 'بيانات الشركة الرسمية، الفروع، وتصدير الملف التعريفي PDF',
    subtitleEn: 'Official profile, branches, and branded PDF export',
    groupAr: 'التنظيم والحوكمة',
    groupEn: 'Organization & Governance',
    keywords: 'شركة فروع سجل تجاري ملف pdf company info branches',
  },
  {
    sectionId: 'global-control',
    titleAr: 'التحكم الشامل',
    titleEn: 'Global App Control',
    subtitleAr: 'وضع الصيانة، الإعلانات العامة، معامل الذروة، وأكواد الخصم',
    subtitleEn: 'Maintenance mode, announcements, surge, and promo codes',
    groupAr: 'التنظيم والحوكمة',
    groupEn: 'Organization & Governance',
    keywords: 'تحكم شامل صيانة ذروة خصم اعلان اعدادات global settings promo surge',
  },
  {
    sectionId: 'audit-log',
    titleAr: 'سجل التغييرات',
    titleEn: 'Audit Log',
    subtitleAr: 'تتبع كافة التعديلات الإدارية وحركات الصلاحيات والموظفين',
    subtitleEn: 'Chronological log of admin actions and changes',
    groupAr: 'التنظيم والحوكمة',
    groupEn: 'Organization & Governance',
    keywords: 'سجل رقابة تغييرات تاريخ audit log history',
  },
];

export function buildAdminQuickJumpCatalog(
  departments: AdminDepartment[]
): AdminQuickJumpItem[] {
  const sectionItems: AdminQuickJumpItem[] = ADMIN_SECTION_DIRECTORY.map((item) => ({
    ...item,
    id: `sec:${item.sectionId}`,
    kind: 'section',
  }));

  const departmentItems: AdminQuickJumpItem[] = departments.map((dept) => ({
    id: `dept:${dept.id}`,
    kind: 'department',
    sectionId: 'departments',
    departmentId: dept.id,
    titleAr: dept.nameAr,
    titleEn: dept.nameEn,
    subtitleAr: `${dept.code} · المدير: ${dept.managerName} · ${dept.staffCount} موظف`,
    subtitleEn: `${dept.code} · Lead: ${dept.managerName} · ${dept.staffCount} staff`,
    groupAr: 'الأقسام الإدارية',
    groupEn: 'Departments',
    keywords: `${dept.code} ${dept.nameAr} ${dept.nameEn} ${dept.managerName} ${dept.descriptionAr}`.toLowerCase(),
    accentColor: dept.accentColor,
  }));

  return [...sectionItems, ...departmentItems];
}

export function filterAdminQuickJumpItems(
  items: AdminQuickJumpItem[],
  query: string,
  lang: StudioLanguage,
  limit = 12
): AdminQuickJumpItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return items.slice(0, Math.min(limit, 8));
  }

  const scored: Array<{ item: AdminQuickJumpItem; score: number }> = [];

  for (const item of items) {
    const primaryTitle = (lang === 'ar' ? item.titleAr : item.titleEn).toLowerCase();
    const secondaryTitle = (lang === 'ar' ? item.titleEn : item.titleAr).toLowerCase();
    const subtitle = `${item.subtitleAr} ${item.subtitleEn}`.toLowerCase();
    const haystack = `${primaryTitle} ${secondaryTitle} ${subtitle} ${item.keywords}`;

    if (!haystack.includes(needle)) continue;

    let score = 1;
    if (primaryTitle.startsWith(needle)) score += 6;
    else if (primaryTitle.includes(needle)) score += 4;
    else if (secondaryTitle.includes(needle)) score += 3;
    else if (item.keywords.includes(needle)) score += 2;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.item);
}
