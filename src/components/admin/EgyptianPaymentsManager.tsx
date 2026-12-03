import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  EgyptianPaymentGateway,
  PayoutStatus,
  type EgyptianPaymentTransaction,
} from '../../types.ts';
import { Can } from '../../config/permissions.ts';
import { paymentsApi } from '../../services/api.ts';

export interface EgyptianPaymentsManagerProps {
  adminRole: string;
}

const GATEWAY_LABELS: Record<EgyptianPaymentGateway, string> = {
  [EgyptianPaymentGateway.VODAFONE_CASH]: 'فودافون كاش',
  [EgyptianPaymentGateway.INSTAPAY]: 'إنستاباي (InstaPay)',
  [EgyptianPaymentGateway.FAWRY]: 'فوري (Fawry)',
  [EgyptianPaymentGateway.MEEZA]: 'بطاقة ميزة',
  [EgyptianPaymentGateway.CASH_WALLET]: 'محفظة نقدية',
};

const STATUS_LABELS: Record<
  PayoutStatus,
  { label: string; textClass: string }
> = {
  [PayoutStatus.PENDING]: {
    label: 'قيد المراجعة',
    textClass: 'text-amber-400',
  },
  [PayoutStatus.APPROVED]: {
    label: 'تم التحويل',
    textClass: 'text-emerald-400',
  },
  [PayoutStatus.REJECTED]: {
    label: 'مرفوض',
    textClass: 'text-rose-400',
  },
};

export const EgyptianPaymentsManager: React.FC<EgyptianPaymentsManagerProps> = ({
  adminRole,
}) => {
  const [transactions, setTransactions] = useState<EgyptianPaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | PayoutStatus>('ALL');
  const [gatewayFilter, setGatewayFilter] = useState<'ALL' | EgyptianPaymentGateway>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const actionLockRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void paymentsApi.listTransactions().then((res) => {
      if (!active) return;
      setTransactions(res.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    let pendingEgp = 0;
    let pendingCount = 0;
    let approvedEgp = 0;
    let approvedCount = 0;
    for (const tx of transactions) {
      if (tx.status === PayoutStatus.PENDING) {
        pendingEgp += tx.amountEgp;
        pendingCount += 1;
      } else if (tx.status === PayoutStatus.APPROVED) {
        approvedEgp += tx.amountEgp;
        approvedCount += 1;
      }
    }
    return { pendingEgp, pendingCount, approvedEgp, approvedCount };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
        if (gatewayFilter !== 'ALL' && tx.gateway !== gatewayFilter) return false;
        if (!q) return true;
        return (
          tx.referenceCode.toLowerCase().includes(q) ||
          tx.beneficiaryName.toLowerCase().includes(q) ||
          tx.walletNumber.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [transactions, statusFilter, gatewayFilter, search]);

  const handleUpdateStatus = async (txId: string, nextStatus: PayoutStatus) => {
    if (actionLockRef.current === txId) return;
    actionLockRef.current = txId;
    setBusyId(txId);
    try {
      await paymentsApi.updatePayoutStatus(txId, nextStatus);
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === txId ? { ...tx, status: nextStatus } : tx))
      );
      setFeedback(
        nextStatus === PayoutStatus.APPROVED
          ? 'تم اعتماد وتنفيذ طلب التحويل بنجاح.'
          : 'تم رفض طلب التحويل وتحديث السجل.'
      );
    } finally {
      actionLockRef.current = null;
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-tab-payments">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>طلبات سحب قيد المراجعة</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-amber-400 mt-3" dir="ltr">
            {summary.pendingEgp.toLocaleString('en-US')} EGP
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {summary.pendingCount} طلب بانتظار اعتماد المالية
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>إجمالي التسويات المعتمدة</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-3" dir="ltr">
            {summary.approvedEgp.toLocaleString('en-US')} EGP
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {summary.approvedCount} عملية مكتملة عبر البوابات المصرية
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>قنوات الدفع المفعّلة</span>
            <CreditCard className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="text-sm font-semibold text-zinc-100 mt-3 leading-relaxed">
            فودافون كاش · إنستاباي · فوري · ميزة
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            مزامنة جاهزة مع بوابات الدفع في NestJS
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          data-testid="payments-feedback-banner"
          className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-2"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-200 hover:text-white cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="تصفية حالة التحويل"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
          >
            {(
              [
                { id: 'ALL', label: 'الكل' },
                { id: PayoutStatus.PENDING, label: 'قيد المراجعة' },
                { id: PayoutStatus.APPROVED, label: 'تم التحويل' },
                { id: PayoutStatus.REJECTED, label: 'مرفوض' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={`payments-filter-${tab.id}`}
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="تصفية حسب بوابة الدفع"
            value={gatewayFilter}
            onChange={(e) =>
              setGatewayFilter(e.target.value as 'ALL' | EgyptianPaymentGateway)
            }
            className="min-h-[40px] px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">جميع البوابات</option>
            <option value={EgyptianPaymentGateway.VODAFONE_CASH}>فودافون كاش</option>
            <option value={EgyptianPaymentGateway.INSTAPAY}>إنستاباي (InstaPay)</option>
            <option value={EgyptianPaymentGateway.FAWRY}>فوري (Fawry)</option>
            <option value={EgyptianPaymentGateway.MEEZA}>ميزة (Meeza)</option>
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالمرجع، الاسم، أو رقم المحفظة..."
            className="w-full h-10 pr-10 pl-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            جارٍ تحميل معاملات البوابات المصرية...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-zinc-200">
              لا توجد معاملات مطابقة للتصفية
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setGatewayFilter('ALL');
                setSearch('');
              }}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              إعادة ضبط التصفية
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse" data-testid="egyptian-payments-table">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-semibold text-zinc-500 bg-zinc-950/40">
                  <th className="py-3.5 px-5">المرجع والوقت</th>
                  <th className="py-3.5 px-5">المستفيد</th>
                  <th className="py-3.5 px-5">القناة والمحفظة</th>
                  <th className="py-3.5 px-5">المبلغ</th>
                  <th className="py-3.5 px-5">الحالة</th>
                  <th className="py-3.5 px-5 text-left">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 text-xs">
                {filtered.map((tx) => {
                  const statusMeta = STATUS_LABELS[tx.status];
                  const isBusy = busyId === tx.id;
                  return (
                    <tr
                      key={tx.id}
                      data-testid={`payment-row-${tx.id}`}
                      className="hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-mono-tabular font-semibold text-zinc-100">
                          {tx.referenceCode}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {tx.requestedAt}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-zinc-100">
                          {tx.beneficiaryName}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {tx.accountType === 'captain' ? 'كابتن' : 'عميل'}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="text-zinc-200 font-medium">
                          {GATEWAY_LABELS[tx.gateway]}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-zinc-400 mt-0.5" dir="ltr">
                          {tx.walletNumber}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-mono-tabular font-bold text-zinc-100" dir="ltr">
                          {tx.amountEgp.toLocaleString('en-US')} EGP
                        </p>
                        <p className="font-mono-tabular text-[11px] text-zinc-500 mt-0.5" dir="ltr">
                          {tx.amountKwd.toFixed(3)} KWD
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className={`font-semibold ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-left">
                        {tx.status === PayoutStatus.PENDING ? (
                          <Can
                            role={adminRole}
                            permission="approve_payouts"
                            fallback={
                              <span className="text-[11px] text-zinc-500">
                                صلاحية عرض فقط
                              </span>
                            }
                          >
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                data-testid={`approve-payment-${tx.id}`}
                                disabled={isBusy}
                                onClick={() =>
                                  void handleUpdateStatus(tx.id, PayoutStatus.APPROVED)
                                }
                                className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>اعتماد</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`reject-payment-${tx.id}`}
                                disabled={isBusy}
                                onClick={() =>
                                  void handleUpdateStatus(tx.id, PayoutStatus.REJECTED)
                                }
                                className="min-h-[34px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-rose-500/40 text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>رفض</span>
                              </button>
                            </div>
                          </Can>
                        ) : (
                          <span className="text-[11px] text-zinc-500">
                            مكتمل المراجعة
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
