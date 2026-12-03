import React, { useMemo, useState } from 'react';
import { ClipboardList, Search, Trash2 } from 'lucide-react';
import type { AdminAuditEntry, StudioLanguage } from '../../types/tawseela.ts';

interface AdminAuditLogPanelProps {
  lang: StudioLanguage;
  logs: AdminAuditEntry[];
  onClearLogs: () => void;
}

export const AdminAuditLogPanel: React.FC<AdminAuditLogPanelProps> = ({
  lang,
  logs,
  onClearLogs,
}) => {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'info' | 'success' | 'warning'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (severityFilter !== 'all' && entry.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        entry.actionAr.toLowerCase().includes(q) ||
        entry.actionEn.toLowerCase().includes(q) ||
        entry.departmentLabel.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q)
      );
    });
  }, [logs, search, severityFilter]);

  return (
    <div className="flex flex-col gap-6" data-testid="admin-audit-log-panel">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr ? 'الحوكمة والمتابعة الإدارية' : 'Governance & Traceability'}
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {isAr ? 'سجل التغييرات والعمليات الإدارية' : 'System Audit Log'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isAr
              ? 'توثيق فوري لكل تعديل يتم على الأقسام الإدارية، الإعدادات الشاملة، التسعير، والأسطول.'
              : 'Real-time record of every administrative action across departments, global controls, pricing, and fleet.'}
          </p>
        </div>

        {confirmClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearLogs();
                setConfirmClear(false);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
            >
              {isAr ? 'تأكيد مسح السجل' : 'Confirm Clear'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={logs.length === 0}
            onClick={() => setConfirmClear(true)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white hover:border-red-500 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-600" />
            <span>{isAr ? 'مسح السجل' : 'Clear Log'}</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث في سجل التغييرات...' : 'Search audit events...'}
              className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            {(
              [
                { id: 'all', label: isAr ? 'الكل' : 'All' },
                { id: 'success', label: isAr ? 'اعتماد' : 'Success' },
                { id: 'info', label: isAr ? 'تحديث' : 'Info' },
                { id: 'warning', label: isAr ? 'تنبيه' : 'Warning' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSeverityFilter(f.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  severityFilter === f.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500 mt-2">
              {isAr ? 'لا توجد سجلات مطابقة للبحث.' : 'No matching audit entries.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pe-3 text-start font-semibold">
                    {isAr ? 'الوقت' : 'Time'}
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">
                    {isAr ? 'القسم / الوحدة' : 'Department / Module'}
                  </th>
                  <th className="py-2.5 px-3 text-start font-semibold">
                    {isAr ? 'المنفّذ' : 'Actor'}
                  </th>
                  <th className="py-2.5 ps-3 text-start font-semibold">
                    {isAr ? 'التفاصيل' : 'Action'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-3 pe-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-3 text-xs font-bold text-slate-800 whitespace-nowrap">
                      {entry.departmentLabel}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {entry.actor}
                    </td>
                    <td className="py-3 ps-3 text-sm text-slate-900">
                      {isAr ? entry.actionAr : entry.actionEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
