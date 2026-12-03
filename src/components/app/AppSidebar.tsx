import React from 'react';
import {
  Car,
  Compass,
  CreditCard,
  ExternalLink,
  Globe,
  Headphones,
  History,
  Home,
  Landmark,
  LayoutDashboard,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import type {
  AppScreen,
  AuthMode,
  StudioLanguage,
  UserProfile,
} from '../../types/tawseela.ts';
import { TawseelaLogo } from './TawseelaArtwork.tsx';
import { PWAInstallButton } from './PWAInstallControls.tsx';

interface AppSidebarProps {
  lang: StudioLanguage;
  activeScreen: AppScreen;
  profile: UserProfile;
  mobileOpen: boolean;
  hasActiveRide: boolean;
  isAuthenticated: boolean;
  onCloseMobile: () => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenAdminPortal?: () => void;
  onToggleLanguage: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => void;
  supportUnreadCount?: number;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  lang,
  activeScreen,
  profile,
  mobileOpen,
  hasActiveRide,
  isAuthenticated,
  onCloseMobile,
  onNavigate,
  onOpenAdminPortal,
  onToggleLanguage,
  onOpenAuth,
  onLogout,
  supportUnreadCount = 0,
}) => {
  const isAr = lang === 'ar';

  const navItems: Array<{
    id: AppScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: isAr ? 'الرئيسية' : 'Home', icon: Home },
    {
      id: 'dashboard',
      label: isAr ? 'لوحة التحكم' : 'Dashboard',
      icon: LayoutDashboard,
    },
    ...(profile.role === 'captain'
      ? [
          {
            id: 'captain-hub' as const,
            label: isAr ? 'لوحة الكابتن' : 'Captain Hub',
            icon: Compass,
          },
        ]
      : []),
    {
      id: hasActiveRide ? 'active-ride' : 'new-ride',
      label: hasActiveRide
        ? isAr
          ? 'الرحلة الجارية'
          : 'Active ride'
        : isAr
        ? 'احجز رحلة'
        : 'Book a ride',
      icon: Car,
    },
    { id: 'profile', label: isAr ? 'الملف الشخصي' : 'Profile', icon: User },
    { id: 'payment', label: isAr ? 'الدفع' : 'Payment', icon: CreditCard },
    { id: 'history', label: isAr ? 'سجل الرحلات' : 'Ride history', icon: History },
    { id: 'support', label: isAr ? 'الدعم' : 'Support', icon: Headphones },
    { id: 'company-info', label: isAr ? 'معلومات الشركة' : 'Company Info', icon: Landmark },
  ];

  const handleSelect = (screen: AppScreen) => {
    onNavigate(screen);
    onCloseMobile();
  };

  const drawerContent = (
    <div className="flex flex-col h-full bg-[#072F34] text-[#F2F6F4] p-6 justify-between">
      <div>
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="focus:outline-none"
            aria-label="Tawseela Home"
          >
            <TawseelaLogo size="md" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#8BB3B6] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label={isAr ? 'قائمة التطبيق' : 'App Menu'}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`sidebar-nav-${item.id}`}
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0E6B6D] text-white font-semibold'
                    : 'text-[#D6E6E5] hover:bg-[#0B3D43] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#FBBF24]' : 'text-[#7AA7AA]'
                  }`}
                />
                <span className="flex-1 text-start truncate">{item.label}</span>
                {item.id === 'support' && supportUnreadCount > 0 && (
                  <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#F5820D] text-[#072E33] text-[11px] font-extrabold font-mono-tabular flex items-center justify-center shrink-0">
                    {supportUnreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-[#124A50]">
          <button
            type="button"
            data-testid="open-standalone-admin-btn"
            onClick={() => {
              onCloseMobile();
              if (onOpenAdminPortal) {
                onOpenAdminPortal();
              } else {
                onNavigate('admin');
              }
            }}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0B3D43] hover:bg-[#0E5158] border border-[#18646B] text-[#F2F6F4] flex items-center justify-between gap-2 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <span className="truncate">
                {isAr ? 'نظام الإدارة المستقل' : 'Admin System'}
              </span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-[#8BB3B6] shrink-0" />
          </button>

          <div className="mt-2">
            <PWAInstallButton lang={lang} />
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-[#124A50] flex flex-col gap-2">
        <div className="px-2 py-2 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#F5820D] text-[#072E33] flex items-center justify-center font-bold text-sm shrink-0">
            {profile.name.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{profile.name}</p>
            <p className="text-xs text-[#8BB3B6] font-mono-tabular truncate">
              {profile.role === 'captain'
                ? isAr
                  ? 'كابتن'
                  : 'Captain'
                : isAr
                ? 'راكب'
                : 'Rider'}{' '}
              · {profile.walletBalance} {isAr ? 'ج.م' : 'EGP'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLanguage}
          className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#D6E6E5] hover:bg-[#0B3D43] transition-colors"
        >
          <Globe className="w-4 h-4 text-[#7AA7AA] shrink-0" />
          <span>{isAr ? 'English' : 'العربية'}</span>
        </button>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
            className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#FDBA74] hover:bg-[#0B3D43] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تسجيل الخروج' : 'Log out'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenAuth('login');
            }}
            className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold text-[#FBBF24] hover:bg-[#0B3D43] transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تسجيل الدخول / حساب جديد' : 'Sign in / Register'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent drawer */}
      <aside className="hidden lg:block w-[264px] shrink-0 border-e border-[#0D464C]">
        <div className="sticky top-0 h-screen">{drawerContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[280px] max-w-[82vw] h-full shadow-2xl">
            {drawerContent}
          </div>
        </div>
      )}
    </>
  );
};
