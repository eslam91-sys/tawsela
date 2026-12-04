import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  CheckCircle2,
  FileCheck2,
  MapPin,
  Navigation,
  Power,
  Wallet,
} from 'lucide-react';
import type {
  ActiveRideStage,
  PricingConfig,
  RideHistoryItem,
  StudioLanguage,
  UserProfile,
} from '../../types/tawseela.ts';
import { calculateRideEstimate } from '../../utils/tawseela.ts';
import { platformApi, type KycSubmissionDto } from '../../services/platformApi.ts';

interface CaptainRequest {
  id: string;
  riderNameAr: string;
  riderNameEn: string;
  pickupAr: string;
  pickupEn: string;
  destAr: string;
  destEn: string;
  tier: 'standard' | 'comfort' | 'flash';
}

const CAPTAIN_INCOMING_REQUESTS: CaptainRequest[] = [
  {
    id: 'req-1',
    riderNameAr: 'نور محمد',
    riderNameEn: 'Nour Mohamed',
    pickupAr: 'الزمالك — شارع 26 يوليو',
    pickupEn: 'Zamalek — 26th July St',
    destAr: 'مطار القاهرة الدولي — صالة 3',
    destEn: 'Cairo International Airport — T3',
    tier: 'flash',
  },
  {
    id: 'req-2',
    riderNameAr: 'مريم طارق',
    riderNameEn: 'Mariam Tarek',
    pickupAr: 'المعادي — شارع 9',
    pickupEn: 'Maadi — Street 9',
    destAr: 'التجمع الخامس — كايرو فيستيفال',
    destEn: 'New Cairo — Cairo Festival City',
    tier: 'comfort',
  },
  {
    id: 'req-3',
    riderNameAr: 'عمر خالد',
    riderNameEn: 'Omar Khaled',
    pickupAr: 'ميدان التحرير، القاهرة',
    pickupEn: 'Tahrir Square, Cairo',
    destAr: 'مدينة نصر — سيتي ستارز',
    destEn: 'Nasr City — Citystars',
    tier: 'standard',
  },
];

interface CaptainHubViewProps {
  lang: StudioLanguage;
  profile: UserProfile;
  pricing: PricingConfig;
  externalStage?: ActiveRideStage;
  onToggleOnline: () => void;
  onAcceptRequest: (pickup: string, destination: string) => void;
  onTripStageChange?: (stage: ActiveRideStage | undefined) => void;
  onCompleteCaptainTrip: (entry: RideHistoryItem) => void;
}

export const CaptainHubView: React.FC<CaptainHubViewProps> = ({
  lang,
  profile,
  pricing,
  externalStage,
  onToggleOnline,
  onAcceptRequest,
  onTripStageChange,
  onCompleteCaptainTrip,
}) => {
  const isAr = lang === 'ar';
  const [acceptedReqId, setAcceptedReqId] = useState<string | null>(null);
  const [tripStep, setTripStep] = useState<'enroute' | 'started'>('enroute');
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [todayEarnings, setTodayEarnings] = useState(420);
  const [pendingAction, setPendingAction] = useState<'accept' | 'start' | 'complete' | null>(null);
  const actionLockRef = useRef(false);

  // Captain KYC verification state
  const [kycRecord, setKycRecord] = useState<KycSubmissionDto | null>(null);
  const [kycNationalId, setKycNationalId] = useState('29305180104421');
  const [kycLicense, setKycLicense] = useState('DL-EG-662901');
  const [kycVehicleReg, setKycVehicleReg] = useState('VR-CAIRO-1001');
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycNotice, setKycNotice] = useState<string | null>(null);

  useEffect(() => {
    const uid = profile.uid || 'cap-1';
    void platformApi.getCaptainKyc(uid).then((res) => {
      if (res.ok) setKycRecord(res.data.kyc);
    });
  }, [profile.uid]);

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kycSubmitting) return;
    setKycSubmitting(true);
    setKycNotice(null);
    const res = await platformApi.submitKyc({
      captainUid: profile.uid || 'cap-self',
      captainName: profile.name,
      phone: profile.phone,
      nationalIdNumber: kycNationalId.trim(),
      driverLicenseNumber: kycLicense.trim(),
      vehicleRegistrationNumber: kycVehicleReg.trim(),
      vehicleModel: profile.vehicleModel || 'هيونداي إلنترا 2024',
      vehiclePlate: profile.vehiclePlate || 'ت و ص 1001',
      criminalRecordVerified: true,
    });
    if (res.ok) {
      setKycRecord(res.data.kyc);
      setKycNotice(
        isAr
          ? 'تم إرسال وثائق التحقق (KYC) بنجاح وهي الآن قيد المراجعة الإدارية.'
          : 'KYC documents submitted and pending admin review.'
      );
    } else {
      setKycNotice(res.error);
    }
    setKycSubmitting(false);
  };

  const isOnline = Boolean(profile.captainOnline);
  const activeReq =
    CAPTAIN_INCOMING_REQUESTS.find((r) => r.id === acceptedReqId) ?? null;

  const availableRequests = CAPTAIN_INCOMING_REQUESTS.filter(
    (r) => !completedIds.includes(r.id)
  );

  const runCaptainAction = (
    action: 'accept' | 'start' | 'complete',
    fn: () => void
  ) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setPendingAction(action);
    fn();
    window.setTimeout(() => {
      actionLockRef.current = false;
      setPendingAction(null);
    }, 550);
  };

  const handleAccept = (req: CaptainRequest) => {
    if (acceptedReqId) return;
    runCaptainAction('accept', () => {
      const p = isAr ? req.pickupAr : req.pickupEn;
      const d = isAr ? req.destAr : req.destEn;
      setAcceptedReqId(req.id);
      setTripStep('enroute');
      onTripStageChange?.('arriving');
      onAcceptRequest(p, d);
    });
  };

  const handleStartTrip = () => {
    if (!activeReq || tripStep !== 'enroute') return;
    runCaptainAction('start', () => {
      setTripStep('started');
      onTripStageChange?.('in-progress');
    });
  };

  const handleFinishTrip = () => {
    if (!activeReq) return;
    runCaptainAction('complete', () => {
      const p = isAr ? activeReq.pickupAr : activeReq.pickupEn;
      const d = isAr ? activeReq.destAr : activeReq.destEn;
      const est = calculateRideEstimate(p, d, activeReq.tier, lang, pricing);

      setTodayEarnings((prev) => prev + est.fareAmount);
      setCompletedIds((prev) => (prev.includes(activeReq.id) ? prev : [...prev, activeReq.id]));
      setAcceptedReqId(null);
      setTripStep('enroute');
      onTripStageChange?.(undefined);

      onCompleteCaptainTrip({
        id: `cap-trip-${Date.now()}`,
        pickup: p,
        destination: d,
        fareAmount: est.fareAmount,
        currency: est.currency,
        distanceKm: est.distanceKm,
        tier: activeReq.tier,
        paymentMethod: 'cash',
        driverName: profile.name,
        timestamp: isAr ? 'الآن' : 'Just now',
        status: 'completed',
        rating: 5,
      });
    });
  };

  return (
    <div className="space-y-5">
      {/* Captain Availability Header Card */}
      <section className="rounded-3xl bg-[#072F34] text-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#9AC2C4]">
              {isAr ? 'لوحة كابتن توصيلة' : 'Tawseela Captain Hub'}
            </p>
            <h1 className="text-2xl font-extrabold">
              {isAr ? `أهلاً كابتن ${profile.name}` : `Welcome, Captain ${profile.name}`}
            </h1>
            <p className="text-xs text-[#A9CCCE]">
              {(profile.vehicleModel || (isAr ? 'هيونداي إلنترا' : 'Hyundai Elantra'))}{' '}
              ·{' '}
              <span className="font-mono-tabular">
                {profile.vehiclePlate || 'ت و ص 1001'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleOnline}
            aria-pressed={isOnline}
            className={`min-h-[46px] px-4 rounded-2xl text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              isOnline
                ? 'bg-[#1CB5AE] text-[#052328] hover:bg-[#19A39D]'
                : 'bg-[#0F454C] text-[#D7E8E7] hover:bg-[#145861]'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {isOnline
                ? isAr
                  ? 'متاح للرحلات'
                  : 'Online for trips'
                : isAr
                ? 'غير متاح حالياً'
                : 'Go online'}
            </span>
          </button>
        </div>

        {/* Unboxed KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[#124A50]">
          <div className="rounded-2xl bg-[#0B3D43] p-3.5">
            <p className="text-xs text-[#9AC2C4]">
              {isAr ? 'أرباح اليوم' : "Today's earnings"}
            </p>
            <p className="text-xl font-bold font-mono-tabular text-[#FBBF24] mt-1">
              {todayEarnings} {isAr ? 'ج.م' : 'EGP'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B3D43] p-3.5">
            <p className="text-xs text-[#9AC2C4]">
              {isAr ? 'رحلات مكتملة اليوم' : 'Completed today'}
            </p>
            <p className="text-xl font-bold font-mono-tabular text-white mt-1">
              {3 + completedIds.length}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[#0B3D43] p-3.5 flex items-center gap-3">
            <Wallet className="w-5 h-5 text-[#1CB5AE] shrink-0" />
            <div>
              <p className="text-xs text-[#9AC2C4]">
                {isAr ? 'رصيد المحفظة' : 'Wallet'}
              </p>
              <p className="text-base font-bold font-mono-tabular text-white">
                {profile.walletBalance} {isAr ? 'ج.م' : 'EGP'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Accepted Trip or Incoming Requests */}
      {activeReq ? (
        <section className="rounded-3xl bg-white border border-[#DCE6E4] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#072E33]">
              {tripStep === 'enroute'
                ? externalStage === 'arrived'
                  ? isAr
                    ? 'وصلت إلى موقع الراكب'
                    : 'Arrived at rider pickup'
                  : isAr
                  ? 'في الطريق لاستلام الراكب'
                  : 'Heading to pickup rider'
                : externalStage === 'completed'
                ? isAr
                  ? 'وصلت إلى الوجهة — جاهز للإنهاء'
                  : 'Arrived at dropoff — ready to complete'
                : isAr
                ? 'الرحلة قيد التنفيذ'
                : 'Trip in progress'}
            </h2>
            <span className="text-xs font-semibold text-[#0E6B6D]">
              {isAr ? activeReq.riderNameAr : activeReq.riderNameEn}
            </span>
          </div>

          <div className="space-y-2 text-sm text-[#072E33]">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0E6B6D] shrink-0" />
              <span>{isAr ? activeReq.pickupAr : activeReq.pickupEn}</span>
            </div>
            <div className="flex items-center gap-2 text-[#4F6D70]">
              <Navigation className="w-4 h-4 text-[#F5820D] shrink-0" />
              <span>{isAr ? activeReq.destAr : activeReq.destEn}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {tripStep === 'enroute' ? (
              <button
                type="button"
                data-testid="captain-start-trip-btn"
                disabled={pendingAction !== null}
                onClick={handleStartTrip}
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white font-bold text-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {pendingAction === 'start'
                  ? isAr
                    ? 'جاري بدء الرحلة...'
                    : 'Starting Trip...'
                  : isAr
                  ? 'بدء الرحلة مع الراكب'
                  : 'Start Trip'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="captain-complete-trip-btn"
                disabled={pendingAction !== null}
                onClick={handleFinishTrip}
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#F5820D] hover:bg-[#DF7408] text-[#072E33] font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {pendingAction === 'complete'
                    ? isAr
                      ? 'جاري إنهاء الرحلة...'
                      : 'Completing Trip...'
                    : isAr
                    ? 'إنهاء الرحلة وتحصيل الأجرة'
                    : 'Complete Trip'}
                </span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-white border border-[#DCE6E4] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#072E33]">
              {isAr ? 'طلبات الرحلات القريبة' : 'Nearby Ride Requests'}
            </h2>
            <span className="text-xs text-[#557478]">
              {isOnline
                ? isAr
                  ? `${availableRequests.length} طلبات متاحة`
                  : `${availableRequests.length} available`
                : isAr
                ? 'فعّل وضع المتاح للاستقبال'
                : 'Go online to accept'}
            </span>
          </div>

          {!isOnline ? (
            <div className="rounded-2xl bg-[#F6F9F8] border border-[#E2ECEA] p-6 text-center space-y-3">
              <Car className="w-8 h-8 text-[#0E6B6D] mx-auto" />
              <p className="text-sm font-semibold text-[#072E33]">
                {isAr
                  ? 'أنت الآن في وضع غير متاح'
                  : 'You are currently offline'}
              </p>
              <button
                type="button"
                onClick={onToggleOnline}
                className="min-h-[44px] px-5 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white text-xs font-bold"
              >
                {isAr ? 'ابدأ استقبال الرحلات' : 'Start Accepting Trips'}
              </button>
            </div>
          ) : availableRequests.length === 0 ? (
            <p className="text-sm text-[#557478] py-4 text-center">
              {isAr
                ? 'أحسنت! تم إتمام جميع الطلبات القريبة حالياً.'
                : 'Great work! All nearby ride requests have been completed.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EAF0EF]">
              {availableRequests.map((req) => {
                const p = isAr ? req.pickupAr : req.pickupEn;
                const d = isAr ? req.destAr : req.destEn;
                const est = calculateRideEstimate(p, d, req.tier, lang, pricing);
                return (
                  <div
                    key={req.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs text-[#557478]">
                        {isAr ? req.riderNameAr : req.riderNameEn} ·{' '}
                        <span className="font-mono-tabular">
                          {est.distanceKm} km · {est.durationMinutes}m
                        </span>
                      </p>
                      <p className="text-sm font-bold text-[#072E33] truncate">
                        {p}
                      </p>
                      <p className="text-xs text-[#4F6D70] truncate">{d}</p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-base font-extrabold font-mono-tabular text-[#0E6B6D]">
                        {est.fareAmount} {est.currency}
                      </span>
                      <button
                        type="button"
                        data-testid={`captain-accept-btn-${req.id}`}
                        disabled={pendingAction !== null}
                        onClick={() => handleAccept(req)}
                        className="min-h-[42px] px-4 rounded-xl bg-[#072F34] hover:bg-[#0E6B6D] text-white text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {pendingAction === 'accept'
                          ? isAr
                            ? 'جاري القبول...'
                            : 'Accepting...'
                          : isAr
                          ? 'قبول الرحلة'
                          : 'Accept Trip'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Captain KYC Document Verification Card */}
      <section
        data-testid="captain-kyc-section"
        className="rounded-3xl bg-white border border-[#DCE6E4] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-[#0E6B6D]" />
            <div>
              <h2 className="text-base font-bold text-[#072E33]">
                {isAr ? 'توثيق وثائق الكابتن (KYC)' : 'Captain KYC Verification'}
              </h2>
              <p className="text-xs text-[#557478]">
                {isAr
                  ? 'أرسل بيانات الهوية ورخصة القيادة ورخصة المركبة للمراجعة من لوحة الإدارة'
                  : 'Submit National ID, Driver License & Vehicle Registration for admin review'}
              </p>
            </div>
          </div>
          {kycRecord && (
            <span
              className={`px-3 py-1 rounded-xl text-xs font-bold ${
                kycRecord.status === 'approved'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : kycRecord.status === 'rejected'
                  ? 'bg-red-50 text-red-800 border border-red-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {kycRecord.status === 'approved'
                ? isAr
                  ? 'موثّق ومعتمد ✓'
                  : 'Verified ✓'
                : kycRecord.status === 'rejected'
                ? isAr
                  ? 'مرفوض — يرجى إعادة التقديم'
                  : 'Rejected — Resubmit'
                : isAr
                ? 'قيد المراجعة'
                : 'Pending Review'}
            </span>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmitKyc(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={kycNationalId}
            onChange={(e) => setKycNationalId(e.target.value)}
            placeholder={isAr ? 'الرقم القومي' : 'National ID'}
            className="min-h-[42px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-xs font-mono-tabular text-[#072E33]"
          />
          <input
            type="text"
            value={kycLicense}
            onChange={(e) => setKycLicense(e.target.value)}
            placeholder={isAr ? 'رقم رخصة القيادة' : 'Driver License #'}
            className="min-h-[42px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-xs font-mono-tabular text-[#072E33]"
          />
          <input
            type="text"
            value={kycVehicleReg}
            onChange={(e) => setKycVehicleReg(e.target.value)}
            placeholder={isAr ? 'رقم رخصة السيارة' : 'Vehicle Reg #'}
            className="min-h-[42px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-xs font-mono-tabular text-[#072E33]"
          />
          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#0E6B6D] font-semibold">
              {kycNotice || kycRecord?.reviewNote || ''}
            </span>
            <button
              type="submit"
              disabled={kycSubmitting}
              className="min-h-[40px] px-4 rounded-xl bg-[#072F34] hover:bg-[#0E6B6D] text-white text-xs font-bold disabled:opacity-60"
            >
              {kycSubmitting
                ? isAr
                  ? 'جارٍ الإرسال...'
                  : 'Submitting...'
                : isAr
                ? 'إرسال الوثائق للمراجعة'
                : 'Submit KYC'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
