import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  DisputeSeverity,
  DisputeStatus,
  type DisputeTicketRecord,
} from '../../types.ts';
import { Can } from '../../config/permissions.ts';
import { disputesApi } from '../../services/api.ts';

export interface DisputesAndSupportManagerProps {
  adminRole: string;
}

const STATUS_META: Record<DisputeStatus, { label: string; textClass: string }> = {
  [DisputeStatus.OPEN]: { label: 'مفتوح', textClass: 'text-rose-400' },
  [DisputeStatus.INVESTIGATING]: {
    label: 'قيد التحقيق',
    textClass: 'text-amber-400',
  },
  [DisputeStatus.RESOLVED]: { label: 'تم الحل', textClass: 'text-emerald-400' },
};

const SEVERITY_META: Record<
  DisputeSeverity,
  { label: string; textClass: string }
> = {
  [DisputeSeverity.HIGH]: { label: 'أولوية عالية', textClass: 'text-rose-400' },
  [DisputeSeverity.MEDIUM]: { label: 'أولوية متوسطة', textClass: 'text-amber-400' },
  [DisputeSeverity.LOW]: { label: 'أولوية عادية', textClass: 'text-zinc-400' },
};

export const DisputesAndSupportManager: React.FC<
  DisputesAndSupportManagerProps
> = ({ adminRole }) => {
  const [tickets, setTickets] = useState<DisputeTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | DisputeStatus>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolutionInput, setResolutionInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const actionLockRef = useRef(false);

  useEffect(() => {
    let active = true;
    void disputesApi.listTickets().then((res) => {
      if (!active) return;
      setTickets(res.data);
      setSelectedId(res.data[0]?.id ?? null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== 'ALL' && ticket.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ticket.code.toLowerCase().includes(q) ||
        ticket.rideCode.toLowerCase().includes(q) ||
        ticket.reporterName.toLowerCase().includes(q) ||
        ticket.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, search]);

  const selectedTicket = useMemo(() => {
    return (
      filteredTickets.find((t) => t.id === selectedId) ??
      filteredTickets[0] ??
      null
    );
  }, [filteredTickets, selectedId]);

  const handleTransition = async (
    ticket: DisputeTicketRecord,
    nextStatus: DisputeStatus
  ) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setSaving(true);
    setFeedback(null);

    const note =
      nextStatus === DisputeStatus.RESOLVED
        ? resolutionInput.trim() ||
          'تمت مراجعة مسار الرحلة والتسوية المالية وإغلاق الشكوى.'
        : ticket.resolutionNote;

    try {
      await disputesApi.updateTicketStatus(ticket.id, nextStatus, note);
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id
            ? { ...item, status: nextStatus, resolutionNote: note }
            : item
        )
      );
      if (nextStatus === DisputeStatus.RESOLVED) {
        setResolutionInput('');
        setFeedback(`تم إغلاق التذكرة ${ticket.code} واعتماد قرار التسوية بنجاح.`);
      } else {
        setFeedback(`تم تحويل التذكرة ${ticket.code} إلى مرحلة التحقيق.`);
      }
    } finally {
      actionLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-tab-disputes">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="تصفية الشكاوى والنزاعات"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
        >
          {(
            [
              { id: 'ALL', label: `الكل (${tickets.length})` },
              {
                id: DisputeStatus.OPEN,
                label: `مفتوح (${
                  tickets.filter((t) => t.status === DisputeStatus.OPEN).length
                })`,
              },
              {
                id: DisputeStatus.INVESTIGATING,
                label: `قيد التحقيق (${
                  tickets.filter((t) => t.status === DisputeStatus.INVESTIGATING)
                    .length
                })`,
              },
              {
                id: DisputeStatus.RESOLVED,
                label: `تم الحل (${
                  tickets.filter((t) => t.status === DisputeStatus.RESOLVED).length
                })`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-testid={`disputes-filter-${tab.id}`}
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

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم التذكرة أو الرحلة..."
            className="w-full h-10 pr-10 pl-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          data-testid="disputes-feedback-banner"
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

      {loading ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
          جارٍ تحميل تذاكر الدعم والنزاعات...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Ticket Queue */}
          <section className="xl:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800/80 overflow-hidden">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                لا توجد تذاكر مطابقة للتصفية الحالية.
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected = selectedTicket?.id === ticket.id;
                const statusMeta = STATUS_META[ticket.status];
                const severityMeta = SEVERITY_META[ticket.severity];
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    data-testid={`dispute-item-${ticket.code}`}
                    onClick={() => setSelectedId(ticket.id)}
                    className={`w-full text-right p-4 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected ? 'bg-zinc-800/70' : 'hover:bg-zinc-800/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-tabular font-bold text-zinc-200">
                        {ticket.code} · {ticket.rideCode}
                      </span>
                      <span className={`font-semibold ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-zinc-100">
                      {ticket.category}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>{ticket.reporterName}</span>
                      <span className={severityMeta.textClass}>
                        {severityMeta.label}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </section>

          {/* Ticket Inspector */}
          <section className="xl:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-5">
            {selectedTicket ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-800">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono-tabular font-bold text-zinc-200">
                        {selectedTicket.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>رحلة {selectedTicket.rideCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedTicket.createdAt}</span>
                    </div>
                    <h3 className="text-base font-bold text-zinc-50 mt-1.5">
                      {selectedTicket.category}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                      STATUS_META[selectedTicket.status].textClass
                    }`}
                  >
                    {selectedTicket.status === DisputeStatus.RESOLVED ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : selectedTicket.status === DisputeStatus.INVESTIGATING ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <ShieldAlert className="w-4 h-4" />
                    )}
                    {STATUS_META[selectedTicket.status].label}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                    <p className="text-zinc-500">مقدّم البلاغ</p>
                    <p className="text-zinc-100 font-semibold mt-1">
                      {selectedTicket.reporterName}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {selectedTicket.reporterRole === 'rider' ? 'عميل' : 'كابتن'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                    <p className="text-zinc-500">الطرف المقابل</p>
                    <p className="text-zinc-100 font-semibold mt-1">
                      {selectedTicket.counterpartName}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                    <p className="text-zinc-500">مبلغ التسوية المطلوب</p>
                    <p
                      className="text-amber-400 font-mono-tabular font-bold mt-1"
                      dir="ltr"
                    >
                      {selectedTicket.requestedRefundEgp} EGP
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    ملخص الشكوى
                  </p>
                  <p className="text-sm text-zinc-200 leading-relaxed bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                    {selectedTicket.summary}
                  </p>
                </div>

                {selectedTicket.resolutionNote && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-emerald-400">
                      قرار التسوية المسجّل
                    </p>
                    <p className="text-xs text-zinc-300 bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3.5">
                      {selectedTicket.resolutionNote}
                    </p>
                  </div>
                )}

                {selectedTicket.status !== DisputeStatus.RESOLVED && (
                  <Can
                    role={adminRole}
                    permission="manage_disputes"
                    fallback={
                      <p className="text-xs text-zinc-500">
                        صلاحياتك الحالية لا تسمح بإغلاق النزاعات.
                      </p>
                    }
                  >
                    <div className="space-y-3 pt-2 border-t border-zinc-800">
                      <label
                        htmlFor="dispute-resolution-note"
                        className="text-xs font-semibold text-zinc-300 block"
                      >
                        ملاحظة قرار التسوية / الاسترداد
                      </label>
                      <textarea
                        id="dispute-resolution-note"
                        data-testid="dispute-resolution-input"
                        rows={2}
                        value={resolutionInput}
                        onChange={(e) => setResolutionInput(e.target.value)}
                        placeholder="أدخل تفاصيل التسوية أو تعويض المحفظة قبل إغلاق التذكرة..."
                        className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 resize-none"
                      />

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          data-testid="dispute-resolve-btn"
                          disabled={saving}
                          onClick={() =>
                            void handleTransition(
                              selectedTicket,
                              DisputeStatus.RESOLVED
                            )
                          }
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>اعتماد الحل وإغلاق التذكرة</span>
                        </button>

                        {selectedTicket.status === DisputeStatus.OPEN && (
                          <button
                            type="button"
                            data-testid="dispute-investigate-btn"
                            disabled={saving}
                            onClick={() =>
                              void handleTransition(
                                selectedTicket,
                                DisputeStatus.INVESTIGATING
                              )
                            }
                            className="min-h-[40px] px-4 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 text-amber-300 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            <span>تحويل للتحقيق</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </Can>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-xs text-zinc-500">
                اختر تذكرة من القائمة لعرض تفاصيل النزاع واتخاذ الإجراء المناسب.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
