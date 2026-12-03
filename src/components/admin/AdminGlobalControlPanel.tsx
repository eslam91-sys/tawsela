import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Megaphone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  GlobalAppControlConfig,
  PaymentMethodId,
  PromoCodeRecord,
  RideTier,
  StudioLanguage,
} from '../../types/tawseela.ts';
import { DEFAULT_GLOBAL_APP_CONTROL } from '../../utils/tawseela.ts';

interface AdminGlobalControlPanelProps {
  lang: StudioLanguage;
  config: GlobalAppControlConfig;
  promoCodes: PromoCodeRecord[];
  onSaveGlobalControl: (next: GlobalAppControlConfig) => void;
  onAddPromoCode: (code: string, discountPercent: number, maxDiscountEgp: number) => void;
  onTogglePromoCode: (id: string) => void;
  onDeletePromoCode: (id: string) => void;
}

export const AdminGlobalControlPanel: React.FC<AdminGlobalControlPanelProps> = ({
  lang,
  config,
  promoCodes,
  onSaveGlobalControl,
  onAddPromoCode,
  onTogglePromoCode,
  onDeletePromoCode,
}) => {
  const isAr = lang === 'ar';
  const currencyLabel = isAr ? 'ج.م' : 'EGP';

  const [draft, setDraft] = useState<GlobalAppControlConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);

  // New promo form
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoPercent, setPromoPercent] = useState(15);
  const [promoMaxEgp, setPromoMaxEgp] = useState(40);
  const [promoError, setPromoError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const handleToggleTier = (tierId: RideTier) => {
    setDraft((prev) => {
      const next = { ...prev.enabledTiers, [tierId]: !prev.enabledTiers[tierId] };
      if (!next.standard && !next.comfort && !next.flash) {
        return prev; // Always keep at least one ride tier active
      }
      return { ...prev, enabledTiers: next };
    });
  };

  const handleTogglePayment = (methodId: PaymentMethodId) => {
    setDraft((prev) => {
      const next = {
        ...prev.enabledPayments,
        [methodId]: !prev.enabledPayments[methodId],
      };
      if (!next.card && !next.wallet && !next.cash) {
        return prev; // Always keep at least one payment method active
      }
      return { ...prev, enabledPayments: next };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGlobalControl(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleReset = () => {
    setDraft(DEFAULT_GLOBAL_APP_CONTROL);
    onSaveGlobalControl(DEFAULT_GLOBAL_APP_CONTROL);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCodeInput.trim().toUpperCase().replace(/\s+/g, '');
    if (cleanCode.length < 3) {
      setPromoError(
        isAr
          ? 'يرجى إدخال كود خصم من 3 أحرف على الأقل'
          : 'Enter a promo code of at least 3 characters'
      );
      return;
    }
    if (promoCodes.some((p) => p.code.toUpperCase() === cleanCode)) {
      setPromoError(
        isAr ? 'هذا الكود مسجل بالفعل' : 'This promo code already exists'
      );
      return;
    }
    setPromoError(null);
    onAddPromoCode(
      cleanCode,
      Math.min(80, Math.max(5, Math.round(promoPercent))),
      Math.max(10, Math.round(promoMaxEgp))
    );
    setPromoCodeInput('');
  };

  const renderSwitch = (
    checked: boolean,
    onToggle: () => void,
    label: string,
    testId?: string
  ) => (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-testid={testId}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#0E6B6D]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col gap-6" data-testid="admin-global-control-panel">
      <div>
        <p className="text-xs font-semibold text-[#0E6B6D]">
          {isAr ? 'السياسات المركزية وإعدادات التطبيق' : 'Centralized App Governance'}
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
          {isAr ? 'التحكم الشامل في التطبيق' : 'Master Application Controls'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {isAr
            ? 'تحكم في الهوية، الإعلانات العامة، وضع الصيانة، معامل الذروة، الفئات المتاحة، وسائل الدفع، وأكواد الخصم.'
            : 'Control app branding, live announcements, maintenance mode, surge multiplier, ride tiers, payment options, and promo codes.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Branding, Announcements & Maintenance */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Megaphone className="w-4 h-4 text-[#0E6B6D]" />
              <span>
                {isAr ? 'الهوية والإعلانات ووضع الصيانة' : 'Branding, Broadcast & Maintenance'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="global-app-name-ar"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  {isAr ? 'اسم التطبيق (عربي)' : 'App Name (Arabic)'}
                </label>
                <input
                  id="global-app-name-ar"
                  type="text"
                  value={draft.appNameAr}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, appNameAr: e.target.value }))
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="global-support-phone"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  {isAr ? 'الخط الساخن للدعم' : 'Support Hotline'}
                </label>
                <input
                  id="global-support-phone"
                  type="text"
                  dir="ltr"
                  value={draft.supportPhone}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, supportPhone: e.target.value }))
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900 text-end"
                />
              </div>
            </div>

            {/* Global Announcement Banner Switch */}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isAr ? 'شريط الإعلانات العام للركاب' : 'Global Rider Announcement Banner'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'يظهر أعلى تطبيق الركاب والكباتن فور التفعيل.'
                      : 'Displays immediately across the top of the rider and captain app.'}
                  </p>
                </div>
                {renderSwitch(
                  draft.announcementEnabled,
                  () =>
                    setDraft((prev) => ({
                      ...prev,
                      announcementEnabled: !prev.announcementEnabled,
                    })),
                  isAr ? 'تفعيل شريط الإعلانات' : 'Toggle announcement banner',
                  'toggle-announcement-switch'
                )}
              </div>

              <input
                type="text"
                data-testid="global-announcement-ar-input"
                value={draft.announcementAr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    announcementAr: e.target.value,
                    announcementEn: e.target.value,
                  }))
                }
                placeholder={
                  isAr ? 'نص الإعلان العام للمستخدمين...' : 'Announcement text...'
                }
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900"
              />
            </div>

            {/* Maintenance Mode Switch */}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-red-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{isAr ? 'وضع الصيانة الشامل' : 'Full Maintenance Mode'}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'يوقف تطبيق الركاب مؤقتاً مع إظهار رسالة الصيانة وترك بوابة الإدارة مفتوحة.'
                      : 'Temporarily pauses the rider app with a maintenance screen while keeping Admin Portal active.'}
                  </p>
                </div>
                {renderSwitch(
                  draft.maintenanceMode,
                  () =>
                    setDraft((prev) => ({
                      ...prev,
                      maintenanceMode: !prev.maintenanceMode,
                    })),
                  isAr ? 'تفعيل وضع الصيانة' : 'Toggle maintenance mode',
                  'toggle-maintenance-switch'
                )}
              </div>

              <textarea
                rows={2}
                value={draft.maintenanceMessageAr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    maintenanceMessageAr: e.target.value,
                  }))
                }
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900"
              />
            </div>
          </section>

          {/* Card 2: Service Availability, Surge & Security Policies */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sliders className="w-4 h-4 text-[#0E6B6D]" />
              <span>
                {isAr ? 'الخدمات المتاحة، الذروة، وسياسات الأمان' : 'Services, Surge & Policies'}
              </span>
            </div>

            {/* Ride Tiers Toggle */}
            <div>
              <p className="text-xs font-bold text-slate-600 mb-2">
                {isAr ? 'فئات الرحلات المفعّلة في التطبيق' : 'Enabled Ride Tiers'}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'standard' as const, label: isAr ? 'اقتصادي' : 'Standard' },
                    { id: 'comfort' as const, label: isAr ? 'مريح' : 'Comfort' },
                    { id: 'flash' as const, label: isAr ? 'فلاش' : 'Flash' },
                  ] as const
                ).map((t) => {
                  const enabled = draft.enabledTiers[t.id];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={enabled}
                      data-testid={`toggle-tier-${t.id}`}
                      onClick={() => handleToggleTier(t.id)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                        enabled
                          ? 'border-[#0E6B6D] bg-[#EAF6F5] text-[#072E33]'
                          : 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Payment Methods Toggle */}
            <div>
              <p className="text-xs font-bold text-slate-600 mb-2">
                {isAr ? 'وسائل الدفع المتاحة للركاب' : 'Enabled Payment Methods'}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'card' as const, label: isAr ? 'بطاقة بنكية' : 'Card' },
                    { id: 'wallet' as const, label: isAr ? 'المحفظة' : 'Wallet' },
                    { id: 'cash' as const, label: isAr ? 'نقداً' : 'Cash' },
                  ] as const
                ).map((p) => {
                  const enabled = draft.enabledPayments[p.id];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={enabled}
                      data-testid={`toggle-payment-${p.id}`}
                      onClick={() => handleTogglePayment(p.id)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                        enabled
                          ? 'border-[#0E6B6D] bg-[#EAF6F5] text-[#072E33]'
                          : 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Surge Multiplier */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                <span>{isAr ? 'معامل تسعير الذروة العام' : 'Global Surge Multiplier'}</span>
                <span className="font-mono-tabular text-amber-700">
                  ×{draft.surgeMultiplier.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.1}
                value={draft.surgeMultiplier}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    surgeMultiplier: Number(e.target.value),
                  }))
                }
                aria-label={isAr ? 'معامل الذروة' : 'Surge multiplier'}
                className="w-full accent-[#0E6B6D]"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 mt-1">
                <span>1.0x ({isAr ? 'عادي' : 'Normal'})</span>
                <span>1.5x</span>
                <span>2.0x</span>
                <span>2.5x ({isAr ? 'ذروة قصوى' : 'Peak'})</span>
              </div>
            </div>

            {/* Security & Registration Toggles */}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0E6B6D]" />
                    <span>{isAr ? 'تفعيل البث الصوتي للأمان تلقائياً' : 'Auto-Start Safety Audio'}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'يفتح قناة الأمان الصوتية المباشرة عند بدء أي رحلة.'
                      : 'Automatically starts live safety audio streaming when trips begin.'}
                  </p>
                </div>
                {renderSwitch(
                  draft.safetyAudioRequired,
                  () =>
                    setDraft((prev) => ({
                      ...prev,
                      safetyAudioRequired: !prev.safetyAudioRequired,
                    })),
                  isAr ? 'تفعيل الأمان الصوتي' : 'Toggle safety audio'
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isAr ? 'السماح بتسجيل حسابات جديدة' : 'Allow New Account Registrations'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'التحكم في فتح أو إغلاق إنشاء حسابات ركاب وكباتن جدد.'
                      : 'Open or pause new rider and captain signups.'}
                  </p>
                </div>
                {renderSwitch(
                  draft.allowNewRegistrations,
                  () =>
                    setDraft((prev) => ({
                      ...prev,
                      allowNewRegistrations: !prev.allowNewRegistrations,
                    })),
                  isAr ? 'السماح بالتسجيل الجديد' : 'Toggle registrations'
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Save / Reset Controls Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-emerald-700 min-h-[20px] flex items-center gap-1.5">
            {savedNotice && (
              <>
                <Check className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'تم حفظ إعدادات التحكم الشامل وتطبيقها فورياً على التطبيق.'
                    : 'Global control settings saved and applied live.'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 hover:border-slate-900 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
            </button>
            <button
              type="submit"
              data-testid="save-global-control-btn"
              className="min-h-[42px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{isAr ? 'حفظ وتطبيق التغييرات' : 'Save & Apply Controls'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Promo Codes Management Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Tag className="w-4 h-4 text-amber-600" />
          <span>{isAr ? 'إدارة أكواد الخصم والعروض الترويجية' : 'Promo Codes & Discounts'}</span>
        </div>

        <form
          onSubmit={handleCreatePromo}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-4">
            <label
              htmlFor="new-promo-code"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              {isAr ? 'كود الخصم' : 'Promo Code'}
            </label>
            <input
              id="new-promo-code"
              type="text"
              value={promoCodeInput}
              onChange={(e) => {
                setPromoError(null);
                setPromoCodeInput(e.target.value.toUpperCase());
              }}
              placeholder="CAIRO25"
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <label
              htmlFor="new-promo-percent"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              {isAr ? 'نسبة الخصم (%)' : 'Discount (%)'}
            </label>
            <input
              id="new-promo-percent"
              type="number"
              min={5}
              max={80}
              value={promoPercent}
              onChange={(e) => setPromoPercent(Number(e.target.value))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <label
              htmlFor="new-promo-cap"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              {isAr ? `الحد الأقصى (${currencyLabel})` : `Max Cap (${currencyLabel})`}
            </label>
            <input
              id="new-promo-cap"
              type="number"
              min={10}
              value={promoMaxEgp}
              onChange={(e) => setPromoMaxEgp(Number(e.target.value))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono-tabular text-slate-900"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5557] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة كود' : 'Add Code'}</span>
            </button>
          </div>
        </form>

        {promoError && <p className="text-xs font-semibold text-red-600">{promoError}</p>}

        {promoCodes.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            {isAr ? 'لا توجد أكواد خصم حالياً.' : 'No promo codes configured yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {promoCodes.map((promo) => (
              <div
                key={promo.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-tabular font-extrabold text-slate-900">
                    {promo.code}
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-600">
                    {promo.discountPercent}% · {isAr ? 'بحد أقصى' : 'max'}{' '}
                    {promo.maxDiscountEgp} {currencyLabel} · {promo.usageCount}{' '}
                    {isAr ? 'استخدام' : 'uses'}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      promo.active ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {promo.active
                      ? isAr
                        ? 'فعّال'
                        : 'Active'
                      : isAr
                      ? 'متوقف'
                      : 'Paused'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTogglePromoCode(promo.id)}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:border-slate-900 text-xs font-semibold text-slate-800"
                  >
                    {promo.active
                      ? isAr
                        ? 'إيقاف'
                        : 'Disable'
                      : isAr
                      ? 'تفعيل'
                      : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePromoCode(promo.id)}
                    aria-label={isAr ? `حذف الكود ${promo.code}` : `Delete ${promo.code}`}
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-red-200 hover:bg-red-50 text-red-600 inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
