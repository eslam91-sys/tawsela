import React, { useEffect, useRef, useState } from 'react';
import { Award, Plus, Power, Tag } from 'lucide-react';
import {
  PromoType,
  QuestStatus,
  type CaptainQuestRecord,
  type PromoCodeRecord,
} from '../../types.ts';
import { Can } from '../../config/permissions.ts';
import { promosApi } from '../../services/api.ts';

export interface PromosAndQuestsManagerProps {
  adminRole: string;
}

const QUEST_STATUS_LABELS: Record<
  QuestStatus,
  { label: string; textClass: string }
> = {
  [QuestStatus.ACTIVE]: { label: 'نشط الآن', textClass: 'text-emerald-400' },
  [QuestStatus.SCHEDULED]: { label: 'مجدول', textClass: 'text-amber-400' },
  [QuestStatus.PAUSED]: { label: 'متوقف', textClass: 'text-zinc-500' },
};

export const PromosAndQuestsManager: React.FC<PromosAndQuestsManagerProps> = ({
  adminRole,
}) => {
  const [segment, setSegment] = useState<'promos' | 'quests'>('promos');
  const [promos, setPromos] = useState<PromoCodeRecord[]>([]);
  const [quests, setQuests] = useState<CaptainQuestRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Create promo inline form state
  const [codeInput, setCodeInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [typeInput, setTypeInput] = useState<PromoType>(PromoType.PERCENTAGE);
  const [valueInput, setValueInput] = useState('20');
  const [limitInput, setLimitInput] = useState('250');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const createLockRef = useRef(false);

  useEffect(() => {
    let active = true;
    void Promise.all([promosApi.listPromos(), promosApi.listQuests()]).then(
      ([promoRes, questRes]) => {
        if (!active) return;
        setPromos(promoRes.data);
        setQuests(questRes.data);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createLockRef.current) return;

    const cleanCode = codeInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const cleanTitle = titleInput.trim();
    const numericVal = Number(valueInput);
    const numericLimit = Number(limitInput);

    if (cleanCode.length < 4 || cleanCode.length > 20) {
      setFormError('يجب أن يتكون كود الخصم من 4 إلى 20 حرفاً أو رقماً بالإنجليزية.');
      return;
    }
    if (cleanTitle.length < 3) {
      setFormError('يرجى إدخال وصف واضح للعرض الترويجي.');
      return;
    }
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setFormError('يرجى إدخال قيمة خصم صالحة أكبر من صفر.');
      return;
    }
    if (typeInput === PromoType.PERCENTAGE && numericVal > 90) {
      setFormError('الحد الأقصى لنسبة الخصم هو 90%.');
      return;
    }
    if (!Number.isFinite(numericLimit) || numericLimit < 1) {
      setFormError('يرجى إدخال حد استخدام صحيح.');
      return;
    }
    if (promos.some((p) => p.code === cleanCode)) {
      setFormError('هذا الكود موجود بالفعل في القائمة.');
      return;
    }

    createLockRef.current = true;
    setCreating(true);
    setFormError(null);
    setFormSuccess(null);

    const newRecord: PromoCodeRecord = {
      id: `promo-${Date.now()}`,
      code: cleanCode,
      title: cleanTitle,
      type: typeInput,
      discountValue: numericVal,
      maxDiscountLabel:
        typeInput === PromoType.PERCENTAGE
          ? `خصم ${numericVal}% على الرحلة`
          : typeInput === PromoType.FIXED_KWD
          ? `${numericVal.toFixed(3)} KWD خصم ثابت`
          : `${numericVal} ج.م خصم ثابت`,
      usageCount: 0,
      usageLimit: Math.round(numericLimit),
      active: true,
      expiresAt: '2026-12-31',
    };

    try {
      const res = await promosApi.createPromo(newRecord);
      setPromos((prev) => [res.data, ...prev]);
      setCodeInput('');
      setTitleInput('');
      setFormSuccess(`تم إنشاء وتفعيل كود الخصم ${cleanCode} بنجاح.`);
    } finally {
      createLockRef.current = false;
      setCreating(false);
    }
  };

  const handleTogglePromo = async (promo: PromoCodeRecord) => {
    const nextActive = !promo.active;
    await promosApi.togglePromo(promo.id, nextActive);
    setPromos((prev) =>
      prev.map((item) =>
        item.id === promo.id ? { ...item, active: nextActive } : item
      )
    );
  };

  return (
    <div className="space-y-5" data-testid="admin-tab-promos">
      {/* Segment Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div
          role="tablist"
          aria-label="أقسام العروض والحوافز"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
        >
          <button
            type="button"
            role="tab"
            data-testid="promos-segment-codes"
            aria-selected={segment === 'promos'}
            onClick={() => setSegment('promos')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              segment === 'promos'
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>أكواد الخصم ({promos.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="promos-segment-quests"
            aria-selected={segment === 'quests'}
            onClick={() => setSegment('quests')}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              segment === 'quests'
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>مهام ومكافآت الكباتن ({quests.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
          جارٍ تحميل العروض الترويجية والمهام...
        </div>
      ) : segment === 'promos' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Promo Codes List */}
          <section className="xl:col-span-8 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800">
              <h2 className="text-sm font-bold text-zinc-100">
                أكواد الخصم المفعّلة للعملاء
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse" data-testid="promos-table">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] font-semibold text-zinc-500 bg-zinc-950/40">
                    <th className="py-3.5 px-5">الكود والوصف</th>
                    <th className="py-3.5 px-5">قيمة الخصم</th>
                    <th className="py-3.5 px-5">الاستخدام</th>
                    <th className="py-3.5 px-5">الحالة</th>
                    <th className="py-3.5 px-5 text-left">تحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 text-xs">
                  {promos.map((promo) => (
                    <tr
                      key={promo.id}
                      data-testid={`promo-row-${promo.code}`}
                      className="hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-mono-tabular font-bold text-emerald-400">
                          {promo.code}
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          {promo.title}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 text-zinc-200">
                        {promo.maxDiscountLabel}
                      </td>
                      <td className="py-3.5 px-5 font-mono-tabular text-zinc-300" dir="ltr">
                        {promo.usageCount} / {promo.usageLimit}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`font-semibold ${
                            promo.active ? 'text-emerald-400' : 'text-zinc-500'
                          }`}
                        >
                          {promo.active ? 'نشط' : 'متوقف'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-left">
                        <Can role={adminRole} permission="manage_promos">
                          <button
                            type="button"
                            data-testid={`toggle-promo-${promo.code}`}
                            onClick={() => void handleTogglePromo(promo)}
                            className="min-h-[34px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{promo.active ? 'إيقاف' : 'تفعيل'}</span>
                          </button>
                        </Can>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Create New Promo Code Form */}
          <Can
            role={adminRole}
            permission="manage_promos"
            fallback={
              <div className="xl:col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5 text-xs text-zinc-500">
                صلاحياتك الحالية تسمح باستعراض الأكواد فقط.
              </div>
            }
          >
            <form
              onSubmit={handleCreatePromo}
              className="xl:col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4"
              data-testid="create-promo-form"
            >
              <div>
                <h3 className="text-sm font-bold text-zinc-100">
                  إصدار كود خصم جديد
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  يُضاف مباشرة لقاعدة العروض ويُفعل في تطبيق العميل
                </p>
              </div>

              {formError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p
                  data-testid="promo-created-banner"
                  className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2"
                >
                  {formSuccess}
                </p>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300" htmlFor="promo-code-input">
                  رمز الكود (إنجليزي)
                </label>
                <input
                  id="promo-code-input"
                  data-testid="promo-code-input"
                  type="text"
                  dir="ltr"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="SAVE30"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300" htmlFor="promo-title-input">
                  عنوان الحملة
                </label>
                <input
                  id="promo-title-input"
                  data-testid="promo-title-input"
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="خصم عطلة نهاية الأسبوع"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300" htmlFor="promo-type-select">
                    نوع الخصم
                  </label>
                  <select
                    id="promo-type-select"
                    value={typeInput}
                    onChange={(e) => setTypeInput(e.target.value as PromoType)}
                    className="w-full h-10 px-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value={PromoType.PERCENTAGE}>نسبة مئوية (%)</option>
                    <option value={PromoType.FIXED_EGP}>مبلغ ثابت (EGP)</option>
                    <option value={PromoType.FIXED_KWD}>مبلغ ثابت (KWD)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300" htmlFor="promo-value-input">
                    القيمة
                  </label>
                  <input
                    id="promo-value-input"
                    data-testid="promo-value-input"
                    type="number"
                    step="0.5"
                    min="1"
                    dir="ltr"
                    value={valueInput}
                    onChange={(e) => setValueInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300" htmlFor="promo-limit-input">
                  الحد الأقصى للاستخدام
                </label>
                <input
                  id="promo-limit-input"
                  type="number"
                  min="1"
                  dir="ltr"
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                data-testid="promo-create-submit"
                disabled={creating}
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{creating ? 'جارٍ الإصدار...' : 'إصدار الكود الآن'}</span>
              </button>
            </form>
          </Can>
        </div>
      ) : (
        /* Captain Quests Grid */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="quests-grid">
          {quests.map((quest) => {
            const statusMeta = QUEST_STATUS_LABELS[quest.status];
            const completionPct =
              quest.enrolledDrivers > 0
                ? Math.round((quest.completedDrivers / quest.enrolledDrivers) * 100)
                : 0;
            return (
              <article
                key={quest.id}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${statusMeta.textClass}`}>
                      {statusMeta.label}
                    </span>
                    <span className="text-zinc-500">{quest.windowLabel}</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100">{quest.title}</h3>
                  <p className="text-xs text-zinc-400">
                    الهدف:{' '}
                    <span className="font-mono-tabular text-zinc-200 font-semibold">
                      {quest.targetTrips}
                    </span>{' '}
                    رحلة · المكافأة:{' '}
                    <span className="font-mono-tabular text-emerald-400 font-semibold" dir="ltr">
                      {quest.rewardEgp} EGP
                    </span>
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>نسبة إنجاز الكباتن</span>
                    <span className="font-mono-tabular text-zinc-200">
                      {quest.completedDrivers} / {quest.enrolledDrivers} ({completionPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-800">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
