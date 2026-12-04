import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  platformApi,
  type KycSubmissionDto,
  type SosAlertDto,
} from '../../services/platformApi.ts';

export interface AdminKycAndSosPanelProps {
  section?: 'all' | 'kyc' | 'sos';
  onOpenSosCountChange?: (count: number) => void;
}

export const AdminKycAndSosPanel: React.FC<AdminKycAndSosPanelProps> = ({
  section = 'all',
  onOpenSosCountChange,
}) => {
  const showKyc = section === 'all' || section === 'kyc';
  const showSos = section === 'all' || section === 'sos';
  const [kycItems, setKycItems] = useState<KycSubmissionDto[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SosAlertDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    const [kycRes, sosRes] = await Promise.all([
      showKyc ? platformApi.listAdminKyc() : Promise.resolve(null),
      showSos ? platformApi.listAdminSos() : Promise.resolve(null),
    ]);
    if (kycRes && kycRes.ok) {
      setKycItems(kycRes.data.items);
    }
    if (sosRes && sosRes.ok) {
      setSosAlerts(sosRes.data.alerts);
      onOpenSosCountChange?.(
        sosRes.data.alerts.filter((a) => a.status === 'open').length
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const handleReviewKyc = async (
    item: KycSubmissionDto,
    status: 'approved' | 'rejected'
  ) => {
    setBusyId(item.id);
    const note =
      reviewNotes[item.id]?.trim() ||
      (status === 'approved'
        ? 'تمت مراجعة الوثائق واعتماد حساب الكابتن بنجاح.'
        : 'يرجى إعادة رفع صور واضحة ومحدثة للوثائق المطلوبة.');
    const res = await platformApi.reviewKyc(item.id, status, note);
    if (res.ok) {
      setKycItems((prev) =>
        prev.map((x) => (x.id === item.id ? res.data.kyc : x))
      );
    }
    setBusyId(null);
  };

  const handleResolveSos = async (alert: SosAlertDto) => {
    setBusyId(alert.id);
    const res = await platformApi.resolveSos(
      alert.id,
      'تم التحقق من سلامة الراكب والكابتن وإغلاق البلاغ.'
    );
    if (res.ok) {
      setSosAlerts((prev) => {
        const next = prev.map((a) => (a.id === alert.id ? res.data.alert : a));
        onOpenSosCountChange?.(next.filter((a) => a.status === 'open').length);
        return next;
      });
    }
    setBusyId(null);
  };

  const openSosCount = sosAlerts.filter((a) => a.status === 'open').length;

  return (
    <div className="space-y-6" data-testid="admin-kyc-sos-panel">
      {/* Emergency SOS Alerts Section */}
      {showSos && (
      <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className={`w-5 h-5 ${
                openSosCount > 0 ? 'text-red-400 animate-pulse' : 'text-emerald-400'
              }`}
            />
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                بلاغات الطوارئ المباشرة (SOS) ({openSosCount} نشط)
              </h3>
              <p className="text-xs text-zinc-500">
                بلاغات الاستغاثة المسجلة من الرحلات الحية مع إحداثيات الموقع
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="min-h-[34px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>

        {sosAlerts.length === 0 ? (
          <p className="text-xs text-zinc-500 bg-zinc-950 border border-zinc-800/70 rounded-lg p-4 text-center">
            لا توجد بلاغات طوارئ SOS مسجلة حالياً — جميع الرحلات آمنة.
          </p>
        ) : (
          <div className="space-y-2.5">
            {sosAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  alert.status === 'open'
                    ? 'bg-red-950/30 border-red-800/60'
                    : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        alert.status === 'open'
                          ? 'bg-red-600 text-white'
                          : 'bg-emerald-900/50 text-emerald-300'
                      }`}
                    >
                      {alert.status === 'open' ? 'طوارئ نشطة' : 'تمت المعالجة'}
                    </span>
                    <span className="font-bold text-zinc-100">
                      الراكب: {alert.reporterName} · الكابتن: {alert.driverName}
                    </span>
                  </div>
                  <p className="text-zinc-300">{alert.reason}</p>
                  <p className="text-zinc-500 font-mono-tabular" dir="ltr">
                    Ride: {alert.rideId} · GPS: {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
                  </p>
                </div>

                {alert.status === 'open' && (
                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => void handleResolveSos(alert)}
                    className="min-h-[36px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
                  >
                    تأكيد السلامة وإغلاق SOS
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Captain KYC Document Review Section */}
      {showKyc && (
      <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                مراجعة وثائق الكباتن والتحقق (KYC) ({kycItems.length})
              </h3>
              <p className="text-xs text-zinc-500">
                فحص الرقم القومي، رخصة القيادة، رخصة السيارة، والفيش الجنائي واعتماد أو رفض الطلب
              </p>
            </div>
          </div>
          {!showSos && (
            <button
              type="button"
              onClick={() => void loadAll()}
              className="min-h-[34px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {kycItems.map((item) => (
            <div
              key={item.id}
              data-testid={`kyc-row-${item.id}`}
              className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    {item.captainName}{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      ({item.vehicleModel} · {item.vehiclePlate})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400 font-mono-tabular mt-1" dir="ltr">
                    ID: {item.nationalIdNumber} · License: {item.driverLicenseNumber} · Reg: {item.vehicleRegistrationNumber}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    item.status === 'approved'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : item.status === 'rejected'
                      ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {item.status === 'approved'
                    ? 'معتمد ✓'
                    : item.status === 'rejected'
                    ? 'مرفوض'
                    : 'قيد المراجعة'}
                </span>
              </div>

              {item.reviewNote && (
                <p className="text-xs text-zinc-400 bg-zinc-900/80 rounded-lg px-3 py-2 border border-zinc-800">
                  ملاحظة المراجعة: {item.reviewNote}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  value={reviewNotes[item.id] ?? ''}
                  onChange={(e) =>
                    setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="أضف ملاحظة إدارية عند الاعتماد أو الرفض..."
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid={`kyc-approve-${item.id}`}
                    disabled={busyId === item.id}
                    onClick={() => void handleReviewKyc(item, 'approved')}
                    className="min-h-[38px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>اعتماد</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`kyc-reject-${item.id}`}
                    disabled={busyId === item.id}
                    onClick={() => void handleReviewKyc(item, 'rejected')}
                    className="min-h-[38px] px-3.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
};
