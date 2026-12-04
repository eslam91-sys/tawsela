import React from 'react';
import {
  Activity,
  Car,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AdminDashboardTab } from '../../utils/adminAuth.ts';
import { hasPermission, type AdminPermission } from '../../config/permissions.ts';

export interface AdminSidebarProps {
  activeTab: AdminDashboardTab;
  adminRole?: string;
  liveRidesCount: number;
  activeDriversCount: number;
  openSosCount?: number;
  mobileOpen: boolean;
  onSelectTab: (tab: AdminDashboardTab) => void;
  onCloseMobile: () => void;
  onExitToRiderApp: () => void;
}

interface SidebarNavItem {
  id: AdminDashboardTab;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
  count?: number;
  alertCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  adminRole = 'SUPER_ADMIN',
  liveRidesCount,
  activeDriversCount,
  openSosCount = 0,
  mobileOpen,
  onSelectTab,
  onCloseMobile,
  onExitToRiderApp,
}) => {
  const unifiedNavItems: SidebarNavItem[] = [
    {
      id: 'live-ops',
      label: 'العمليات الحية',
      sublabel: 'KPIs · خريطة الأسطول · مراقب النظام',
      icon: Activity,
      permission: 'view_overview',
      count: liveRidesCount,
    },
    {
      id: 'drivers-kyc',
      label: 'السائقون والوثائق (KYC)',
      sublabel: 'الاعتماد والرفض · الأسطول · المتصدرون',
      icon: FileCheck2,
      permission: 'manage_users',
      count: activeDriversCount,
    },
    {
      id: 'riders-trips',
      label: 'الركاب والرحلات',
      sublabel: 'السجل · فواتير PDF · التقييمات · المدفوعات',
      icon: Car,
      permission: 'manage_rides',
    },
    {
      id: 'pricing-zones',
      label: 'التسعير والمناطق والخصومات',
      sublabel: 'التعرفة · الدول والعملات · Surge · Promos',
      icon: SlidersHorizontal,
      permission: 'manage_pricing',
    },
    {
      id: 'safety-support',
      label: 'الأمان والدعم والنظام',
      sublabel: 'SOS · الصوت الحي · الشات · الصلاحيات',
      icon: ShieldAlert,
      permission: 'manage_disputes',
      alertCount: openSosCount,
    },
  ];

  const renderNavButton = (item: SidebarNavItem) => {
    if (!hasPermission(adminRole, item.permission)) return null;
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        data-testid={`admin-nav-${item.id}`}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => {
          onSelectTab(item.id);
          onCloseMobile();
        }}
        className={`w-full px-3.5 py-2.5 rounded-xl text-right flex items-start justify-between gap-2.5 transition-colors cursor-pointer ${
          isActive
            ? 'bg-zinc-900 text-emerald-400 border border-zinc-800'
            : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900/60 border border-transparent'
        }`}
      >
        <span className="flex items-start gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              isActive ? 'text-emerald-400' : 'text-zinc-500'
            }`}
          />
          <span className="min-w-0">
            <span className="block text-sm font-semibold truncate">
              {item.label}
            </span>
            <span className="block text-[11px] text-zinc-500 truncate mt-0.5">
              {item.sublabel}
            </span>
          </span>
        </span>

        {typeof item.alertCount === 'number' && item.alertCount > 0 ? (
          <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-bold font-mono-tabular shrink-0">
            {item.alertCount}
          </span>
        ) : typeof item.count === 'number' ? (
          <span
            className={`text-xs font-mono-tabular shrink-0 mt-0.5 ${
              isActive ? 'text-emerald-300' : 'text-zinc-500'
            }`}
          >
            {item.count}
          </span>
        ) : null}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 border-l border-zinc-800">
      {/* Brand Lockup */}
      <div className="h-16 px-5 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-zinc-50 truncate">
              إدارة توصيلة الموحدة
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              مركز العمليات والتحكم الشامل
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق القائمة الجانبية"
          className="lg:hidden min-w-[36px] min-h-[36px] rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Unified 5-Section Navigation */}
      <nav
        aria-label="أقسام لوحة الإدارة الموحدة"
        className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto"
      >
        <p className="px-3 pb-1.5 text-[11px] font-semibold text-zinc-500">
          أقسام لوحة التحكم الموحدة
        </p>
        {unifiedNavItems.map(renderNavButton)}
      </nav>

      {/* Single Clean Return-to-App Action */}
      <div className="p-3.5 border-t border-zinc-800 shrink-0">
        <button
          type="button"
          data-testid="admin-return-to-app-btn"
          onClick={() => {
            onCloseMobile();
            onExitToRiderApp();
          }}
          className="w-full min-h-[40px] px-3.5 rounded-xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-zinc-100 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <span>العودة لتطبيق توصيلة</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-72 xl:w-76 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-76 max-w-[84vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={onCloseMobile}
            className="flex-1 bg-black/70 backdrop-blur-xs"
          />
        </div>
      )}
    </>
  );
};
