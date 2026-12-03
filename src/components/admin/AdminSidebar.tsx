import React from 'react';
import {
  ArrowUpLeft,
  Bell,
  Building2,
  Car,
  LayoutDashboard,
  Map,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AdminDashboardTab } from '../../utils/adminAuth.ts';
import { hasPermission, type AdminPermission } from '../../config/permissions.ts';

export interface AdminSidebarProps {
  activeTab: AdminDashboardTab;
  adminRole?: string;
  liveRidesCount: number;
  activeDriversCount: number;
  mobileOpen: boolean;
  onSelectTab: (tab: AdminDashboardTab) => void;
  onCloseMobile: () => void;
  onOpenEnterprisePortal: () => void;
  onExitToRiderApp: () => void;
}

interface SidebarNavItem {
  id: AdminDashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
  count?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  adminRole = 'SUPER_ADMIN',
  liveRidesCount,
  activeDriversCount,
  mobileOpen,
  onSelectTab,
  onCloseMobile,
  onOpenEnterprisePortal,
  onExitToRiderApp,
}) => {
  const coreNavItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'نظرة عامة',
      icon: LayoutDashboard,
      permission: 'view_overview',
    },
    {
      id: 'rides',
      label: 'إدارة الرحلات المباشرة',
      icon: Car,
      permission: 'manage_rides',
      count: liveRidesCount,
    },
    {
      id: 'users',
      label: 'إدارة السائقين والعملاء',
      icon: Users,
      permission: 'manage_users',
      count: activeDriversCount,
    },
    {
      id: 'pricing',
      label: 'إعدادات التسعير',
      icon: SlidersHorizontal,
      permission: 'manage_pricing',
    },
  ];

  const moduleNavItems: SidebarNavItem[] = [
    {
      id: 'fleet',
      label: 'خريطة الأسطول المباشرة',
      icon: Map,
      permission: 'view_live_fleet',
    },
    {
      id: 'payments',
      label: 'المدفوعات المصرية',
      icon: Wallet,
      permission: 'manage_payments',
    },
    {
      id: 'promos',
      label: 'العروض ومهام الكباتن',
      icon: Tag,
      permission: 'manage_promos',
    },
    {
      id: 'disputes',
      label: 'النزاعات والدعم الفني',
      icon: ShieldAlert,
      permission: 'manage_disputes',
    },
    {
      id: 'notifications',
      label: 'الإشعارات وتحديثات التطبيق',
      icon: Bell,
      permission: 'send_notifications',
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
        className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center justify-between gap-3 transition-colors cursor-pointer ${
          isActive
            ? 'bg-zinc-900 text-emerald-400 border border-zinc-800'
            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 border border-transparent'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isActive ? 'text-emerald-400' : 'text-zinc-500'
            }`}
          />
          <span className="truncate whitespace-nowrap">{item.label}</span>
        </span>

        {typeof item.count === 'number' && (
          <span
            className={`text-xs font-mono-tabular shrink-0 ${
              isActive ? 'text-emerald-300' : 'text-zinc-500'
            }`}
          >
            {item.count}
          </span>
        )}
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
              إدارة توصيلة
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              مركز العمليات المركزي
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

      {/* Primary Navigation */}
      <nav
        aria-label="أقسام لوحة التحكم"
        className="flex-1 px-3.5 py-4 space-y-1 overflow-y-auto"
      >
        <p className="px-3 pb-1.5 text-[11px] font-semibold text-zinc-500">
          العمليات الأساسية
        </p>
        {coreNavItems.map(renderNavButton)}

        <p className="px-3 pt-4 pb-1.5 text-[11px] font-semibold text-zinc-500">
          وحدات التشغيل المتقدمة
        </p>
        {moduleNavItems.map(renderNavButton)}
      </nav>

      {/* Secondary Actions Footer */}
      <div className="p-3.5 border-t border-zinc-800 space-y-2 shrink-0">
        <button
          type="button"
          data-testid="admin-open-enterprise-btn"
          onClick={() => {
            onOpenEnterprisePortal();
            onCloseMobile();
          }}
          className="w-full min-h-[40px] px-3.5 rounded-xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-zinc-100 flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Building2 className="w-4 h-4 text-zinc-400 shrink-0" />
            <span className="truncate">الأقسام والصلاحيات المتقدمة</span>
          </span>
          <ArrowUpLeft className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onExitToRiderApp}
          className="w-full min-h-[38px] px-3.5 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <span>العودة لتطبيق العميل والسائق</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Right Sidebar */}
      <aside className="hidden lg:block w-68 xl:w-72 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Fallback */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[82vw] h-full shadow-2xl">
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
