import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Car,
  Check,
  CheckCircle2,
  DollarSign,
  Headphones,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ActiveRide,
  AdminMetrics,
  AdminOperationalModuleId,
  CaptainRecord,
  PaymentMethodId,
  PricingConfig,
  RideHistoryItem,
  RideTier,
  RiderAccountRecord,
  SafetyAudioEventLog,
  SafetyAudioSession,
  StudioLanguage,
  SupportTicket,
  UserProfile,
  VehicleMarkerConfig,
} from '../../types/tawseela.ts';
import {
  DEFAULT_PRICING_CONFIG,
  INITIAL_RIDERS,
  validateCaptainInput,
  validateRideHistoryPatch,
  validateTicketInput,
  type CaptainPatch,
  type RideHistoryPatch,
} from '../../utils/tawseela.ts';
import { SafetyAudioAdminPanel } from './SafetyAudioAdminPanel.tsx';
import { MapMarkerSettingsPanel } from '../app/MapMarkerSettingsPanel.tsx';
import { AdminCaptainLeaderboardPanel } from './AdminCaptainLeaderboardPanel.tsx';
import { AdminRiderRatingsPanel } from './AdminRiderRatingsPanel.tsx';
import { AdminLiveSupportPanel } from './AdminLiveSupportPanel.tsx';
import type { AdminSupportChatApi } from '../../hooks/useSupportChat.ts';

type AdminTab = AdminOperationalModuleId;

interface AdminViewProps {
  lang: StudioLanguage;
  metrics: AdminMetrics;
  captains: CaptainRecord[];
  pricing: PricingConfig;
  history: RideHistoryItem[];
  activeRide: ActiveRide | null;
  tickets: SupportTicket[];
  profile: UserProfile;
  onAddCaptain: (name: string, vehicle: string, plate: string) => void;
  onEditCaptain: (id: string, patch: CaptainPatch) => void;
  onDeleteCaptain: (id: string) => void;
  onToggleCaptainStatus: (id: string) => void;
  onSavePricing: (next: PricingConfig) => void;
  onAdminCompleteActiveRide: () => void;
  onAdminCancelActiveRide: () => void;
  onEditActiveRide: (patch: { pickup: string; destination: string; fareAmount: number }) => void;
  onDiscardActiveRide: () => void;
  onEditRideHistory: (id: string, patch: RideHistoryPatch) => void;
  onDeleteRideHistory: (id: string) => void;
  onToggleTicketStatus: (id: string) => void;
  onEditTicket: (
    id: string,
    patch: {
      topic: string;
      message: string;
      userName: string;
      status: 'open' | 'resolved';
    }
  ) => void;
  onDeleteTicket: (id: string) => void;
  onAdminUpdateProfile: (patch: Partial<UserProfile>, message?: string) => void;
  onResetDemoData: () => void;
  safetyWsConnected: boolean;
  safetySessions: SafetyAudioSession[];
  safetyLogs: SafetyAudioEventLog[];
  listeningRideId: string | null;
  receivedAudioChunks: number;
  onToggleListenAudio: (rideId: string) => void;
  onSendSafetyAlert: (
    rideId: string,
    severity: 'checkin' | 'warning',
    customMessage?: string
  ) => void;
  onResolveSafetySos: (rideId: string) => void;
  markerConfig: VehicleMarkerConfig;
  onSaveMarkerConfig: (next: VehicleMarkerConfig) => void;
  onPreviewMap: () => void;
  riders?: RiderAccountRecord[];
  syncingFirestoreRiders?: boolean;
  firestoreSyncCount?: number;
  firestoreSyncError?: string | null;
  hasMoreFirestoreRiders?: boolean;
  onSyncFirestoreRiders?: () => void;
  onLoadMoreFirestoreRiders?: () => void;
  onRateRiderOnRide?: (rideId: string, rating: number) => void;
  onAddDirectRiderRating?: (riderId: string, rating: number) => void;
  adminSupportChat?: AdminSupportChatApi;
  controlledTab?: AdminOperationalModuleId;
  onControlledTabChange?: (tab: AdminOperationalModuleId) => void;
  hideChrome?: boolean;
}

export const AdminView: React.FC<AdminViewProps> = ({
  lang,
  metrics,
  captains,
  pricing,
  history,
  activeRide,
  tickets,
  profile,
  onAddCaptain,
  onEditCaptain,
  onDeleteCaptain,
  onToggleCaptainStatus,
  onSavePricing,
  onAdminCompleteActiveRide,
  onAdminCancelActiveRide,
  onEditActiveRide,
  onDiscardActiveRide,
  onEditRideHistory,
  onDeleteRideHistory,
  onToggleTicketStatus,
  onEditTicket,
  onDeleteTicket,
  onAdminUpdateProfile,
  onResetDemoData,
  safetyWsConnected,
  safetySessions,
  safetyLogs,
  listeningRideId,
  receivedAudioChunks,
  onToggleListenAudio,
  onSendSafetyAlert,
  onResolveSafetySos,
  markerConfig,
  onSaveMarkerConfig,
  onPreviewMap,
  riders = INITIAL_RIDERS,
  syncingFirestoreRiders = false,
  firestoreSyncCount = 0,
  firestoreSyncError = null,
  hasMoreFirestoreRiders = false,
  onSyncFirestoreRiders,
  onLoadMoreFirestoreRiders,
  onRateRiderOnRide,
  onAddDirectRiderRating,
  adminSupportChat,
  controlledTab,
  onControlledTabChange,
  hideChrome = false,
}) => {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<AdminTab>('captains');
  const effectiveTab: AdminTab = controlledTab ?? activeTab;
  const switchTab = (next: AdminTab) => {
    if (onControlledTabChange) {
      onControlledTabChange(next);
    } else {
      setActiveTab(next);
    }
  };
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  // Captains search, filter, add, edit, delete
  const [captainSearch, setCaptainSearch] = useState('');
  const [captainFilter, setCaptainFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [newName, setNewName] = useState('');
  const [newVehicle, setNewVehicle] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [captainError, setCaptainError] = useState<string | null>(null);

  const [editingCaptainId, setEditingCaptainId] = useState<string | null>(null);
  const [editCapName, setEditCapName] = useState('');
  const [editCapVehicle, setEditCapVehicle] = useState('');
  const [editCapPlate, setEditCapPlate] = useState('');
  const [editCapRating, setEditCapRating] = useState(4.9);
  const [editCapTrips, setEditCapTrips] = useState(0);
  const [editCapStatus, setEditCapStatus] = useState<'active' | 'suspended'>('active');
  const [editCapError, setEditCapError] = useState<string | null>(null);
  const [confirmDeleteCaptainId, setConfirmDeleteCaptainId] = useState<string | null>(null);

  // Pricing draft state
  const [draftPricing, setDraftPricing] = useState<PricingConfig>(pricing);
  const [pricingSaved, setPricingSaved] = useState(false);

  useEffect(() => {
    setDraftPricing(pricing);
  }, [pricing]);

  // Operations search, filter, edit, delete
  const [rideSearch, setRideSearch] = useState('');
  const [rideFilter, setRideFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [editingActiveRide, setEditingActiveRide] = useState(false);
  const [activePickupDraft, setActivePickupDraft] = useState('');
  const [activeDestDraft, setActiveDestDraft] = useState('');
  const [activeFareDraft, setActiveFareDraft] = useState(0);
  const [activeRideError, setActiveRideError] = useState<string | null>(null);
  const [confirmDeleteActiveRide, setConfirmDeleteActiveRide] = useState(false);

  const [editingRideId, setEditingRideId] = useState<string | null>(null);
  const [editRidePickup, setEditRidePickup] = useState('');
  const [editRideDest, setEditRideDest] = useState('');
  const [editRideDriver, setEditRideDriver] = useState('');
  const [editRideFare, setEditRideFare] = useState(0);
  const [editRideDistance, setEditRideDistance] = useState(5);
  const [editRideTier, setEditRideTier] = useState<RideTier>('comfort');
  const [editRideStatus, setEditRideStatus] = useState<'completed' | 'cancelled'>('completed');
  const [editRideError, setEditRideError] = useState<string | null>(null);
  const [confirmDeleteRideId, setConfirmDeleteRideId] = useState<string | null>(null);

  // Support tickets edit & delete
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [editTicketTopic, setEditTicketTopic] = useState('');
  const [editTicketMessage, setEditTicketMessage] = useState('');
  const [editTicketUser, setEditTicketUser] = useState('');
  const [editTicketStatus, setEditTicketStatus] = useState<'open' | 'resolved'>('open');
  const [editTicketError, setEditTicketError] = useState<string | null>(null);
  const [confirmDeleteTicketId, setConfirmDeleteTicketId] = useState<string | null>(null);

  // Rider profile & wallet admin draft
  const [riderName, setRiderName] = useState(profile.name);
  const [riderPhone, setRiderPhone] = useState(profile.phone);
  const [riderHome, setRiderHome] = useState(profile.homeAddress);
  const [riderWork, setRiderWork] = useState(profile.workAddress);
  const [riderWallet, setRiderWallet] = useState(profile.walletBalance);
  const [riderPayment, setRiderPayment] = useState<PaymentMethodId>(profile.preferredPayment);
  const [riderError, setRiderError] = useState<string | null>(null);
  const [confirmClearAddresses, setConfirmClearAddresses] = useState(false);
  const [confirmZeroWallet, setConfirmZeroWallet] = useState(false);

  useEffect(() => {
    setRiderName(profile.name);
    setRiderPhone(profile.phone);
    setRiderHome(profile.homeAddress);
    setRiderWork(profile.workAddress);
    setRiderWallet(profile.walletBalance);
    setRiderPayment(profile.preferredPayment);
  }, [profile]);

  const currencyLabel = isAr ? 'ج.م' : 'EGP';

  const filteredCaptains = useMemo(() => {
    const q = captainSearch.trim().toLowerCase();
    return captains.filter((c) => {
      if (captainFilter !== 'all' && c.status !== captainFilter) return false;
      if (!q) return true;
      return (
        c.nameAr.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.vehicleAr.toLowerCase().includes(q) ||
        c.vehicleEn.toLowerCase().includes(q) ||
        c.plate.toLowerCase().includes(q)
      );
    });
  }, [captains, captainSearch, captainFilter]);

  const filteredRides = useMemo(() => {
    const q = rideSearch.trim().toLowerCase();
    return history.filter((r) => {
      if (rideFilter !== 'all' && r.status !== rideFilter) return false;
      if (!q) return true;
      return (
        r.pickup.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q) ||
        r.driverName.toLowerCase().includes(q)
      );
    });
  }, [history, rideSearch, rideFilter]);

  const handleCreateCaptain = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCaptainInput(newName, newVehicle, newPlate, lang);
    if (!check.valid) {
      setCaptainError(check.error ?? null);
      return;
    }
    setCaptainError(null);
    onAddCaptain(newName.trim(), newVehicle.trim(), newPlate.trim());
    setNewName('');
    setNewVehicle('');
    setNewPlate('');
  };

  const startEditCaptain = (cap: CaptainRecord) => {
    setConfirmDeleteCaptainId(null);
    setEditCapError(null);
    setEditingCaptainId(cap.id);
    setEditCapName(isAr ? cap.nameAr : cap.nameEn);
    setEditCapVehicle(isAr ? cap.vehicleAr : cap.vehicleEn);
    setEditCapPlate(cap.plate);
    setEditCapRating(cap.rating);
    setEditCapTrips(cap.completedTrips);
    setEditCapStatus(cap.status);
  };

  const handleSaveEditCaptain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCaptainId) return;
    const check = validateCaptainInput(editCapName, editCapVehicle, editCapPlate, lang);
    if (!check.valid) {
      setEditCapError(check.error ?? null);
      return;
    }
    setEditCapError(null);
    onEditCaptain(editingCaptainId, {
      name: editCapName,
      vehicle: editCapVehicle,
      plate: editCapPlate,
      rating: editCapRating,
      completedTrips: editCapTrips,
      status: editCapStatus,
    });
    setEditingCaptainId(null);
  };

  const handlePricingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePricing({
      baseFare: Math.max(5, Number(draftPricing.baseFare) || DEFAULT_PRICING_CONFIG.baseFare),
      perKmRate: Math.max(1, Number(draftPricing.perKmRate) || DEFAULT_PRICING_CONFIG.perKmRate),
      standardMultiplier: Math.max(0.5, Number(draftPricing.standardMultiplier) || 1),
      comfortMultiplier: Math.max(0.8, Number(draftPricing.comfortMultiplier) || 1.32),
      flashMultiplier: Math.max(1, Number(draftPricing.flashMultiplier) || 1.55),
    });
    setPricingSaved(true);
    window.setTimeout(() => setPricingSaved(false), 2500);
  };

  const handleResetPricing = () => {
    setDraftPricing(DEFAULT_PRICING_CONFIG);
    onSavePricing(DEFAULT_PRICING_CONFIG);
    setPricingSaved(true);
    window.setTimeout(() => setPricingSaved(false), 2500);
  };

  const startEditActiveRide = () => {
    if (!activeRide) return;
    setConfirmDeleteActiveRide(false);
    setActiveRideError(null);
    setActivePickupDraft(activeRide.pickup);
    setActiveDestDraft(activeRide.destination);
    setActiveFareDraft(activeRide.estimate.fareAmount);
    setEditingActiveRide(true);
  };

  const handleSaveActiveRideEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activePickupDraft.trim().length < 2 || activeDestDraft.trim().length < 2) {
      setActiveRideError(
        isAr ? 'يرجى إدخال نقطة الانطلاق والوجهة' : 'Please enter valid pickup and destination'
      );
      return;
    }
    setActiveRideError(null);
    onEditActiveRide({
      pickup: activePickupDraft,
      destination: activeDestDraft,
      fareAmount: activeFareDraft,
    });
    setEditingActiveRide(false);
  };

  const startEditRideHistory = (ride: RideHistoryItem) => {
    setConfirmDeleteRideId(null);
    setEditRideError(null);
    setEditingRideId(ride.id);
    setEditRidePickup(ride.pickup);
    setEditRideDest(ride.destination);
    setEditRideDriver(ride.driverName);
    setEditRideFare(ride.fareAmount);
    setEditRideDistance(ride.distanceKm);
    setEditRideTier(ride.tier);
    setEditRideStatus(ride.status);
  };

  const handleSaveRideHistoryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRideId) return;
    const check = validateRideHistoryPatch(
      editRidePickup,
      editRideDest,
      editRideDriver,
      editRideFare,
      lang
    );
    if (!check.valid) {
      setEditRideError(check.error ?? null);
      return;
    }
    setEditRideError(null);
    onEditRideHistory(editingRideId, {
      pickup: editRidePickup,
      destination: editRideDest,
      driverName: editRideDriver,
      fareAmount: editRideFare,
      distanceKm: editRideDistance,
      tier: editRideTier,
      status: editRideStatus,
    });
    setEditingRideId(null);
  };

  const startEditTicket = (tkt: SupportTicket) => {
    setConfirmDeleteTicketId(null);
    setEditTicketError(null);
    setEditingTicketId(tkt.id);
    setEditTicketTopic(tkt.topic);
    setEditTicketMessage(tkt.message);
    setEditTicketUser(tkt.userName ?? '');
    setEditTicketStatus(tkt.status);
  };

  const handleSaveTicketEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicketId) return;
    const check = validateTicketInput(editTicketTopic, editTicketMessage, lang);
    if (!check.valid) {
      setEditTicketError(check.error ?? null);
      return;
    }
    setEditTicketError(null);
    onEditTicket(editingTicketId, {
      topic: editTicketTopic,
      message: editTicketMessage,
      userName: editTicketUser,
      status: editTicketStatus,
    });
    setEditingTicketId(null);
  };

  const handleSaveRiderProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (riderName.trim().length < 2) {
      setRiderError(isAr ? 'يرجى إدخال اسم الراكب' : 'Please enter rider name');
      return;
    }
    if (riderPhone.trim().length < 6) {
      setRiderError(isAr ? 'يرجى إدخال رقم هاتف صحيح' : 'Please enter a valid phone number');
      return;
    }
    setRiderError(null);
    onAdminUpdateProfile({
      name: riderName.trim(),
      phone: riderPhone.trim(),
      homeAddress: riderHome.trim(),
      workAddress: riderWork.trim(),
      walletBalance: Math.max(0, Math.round(Number(riderWallet) || 0)),
      preferredPayment: riderPayment,
    });
  };

  const liveAudioLabel =
    safetySessions.length > 0
      ? isAr
        ? `البث الصوتي والأمان (${safetySessions.length})`
        : `Safety Audio (${safetySessions.length})`
      : isAr
      ? 'البث الصوتي والأمان'
      : 'Safety Audio';

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'captains', label: isAr ? 'الكباتن والأسطول' : 'Fleet & Captains' },
    { id: 'leaderboard', label: isAr ? 'لوحة شرف الكباتن' : 'Captain Leaderboard' },
    { id: 'pricing', label: isAr ? 'التسعير والتعريفة' : 'Pricing Rules' },
    { id: 'map-markers', label: isAr ? 'أيقونات الخريطة' : 'Map Markers' },
    { id: 'operations', label: isAr ? 'عمليات الرحلات' : 'Ride Operations' },
    { id: 'safety-audio', label: liveAudioLabel },
    {
      id: 'live-chat',
      label:
        adminSupportChat && adminSupportChat.totalUnread > 0
          ? isAr
            ? `الشات المباشر (${adminSupportChat.totalUnread})`
            : `Live Chat (${adminSupportChat.totalUnread})`
          : isAr
          ? 'الشات المباشر'
          : 'Live Chat',
    },
    { id: 'tickets', label: isAr ? 'تذاكر الدعم' : 'Support Desk' },
    { id: 'rider', label: isAr ? 'بيانات الراكب والمحفظة' : 'Rider & Wallet' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {!hideChrome && (
        <>
          {/* Admin Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0E6B6D]">
                <ShieldCheck className="w-4 h-4" />
                <span>{isAr ? 'لوحة تحكم توصيلة · صلاحيات كاملة' : 'Tawseela Administration · Full Access'}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#072E33] mt-1 tracking-tight">
                {isAr ? 'مسئول النظام والإدارة' : 'System Admin & Management'}
              </h1>
              <p className="text-sm text-[#537377] mt-1">
                {isAr
                  ? 'صلاحية كاملة للإضافة والتعديل والحذف عبر الكباتن، الرحلات، تذاكر الدعم، التعريفة، وبيانات الراكب.'
                  : 'Full create, edit, and delete control across captains, rides, support tickets, pricing, and rider wallet.'}
              </p>
            </div>

            <div className="shrink-0">
              {confirmResetAll ? (
                <div className="flex items-center gap-2 bg-white border border-red-200 rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold text-red-700">
                    {isAr ? 'استعادة البيانات؟' : 'Reset all data?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmResetAll(false);
                      setEditingCaptainId(null);
                      setEditingRideId(null);
                      setEditingTicketId(null);
                    }}
                    className="min-h-[32px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                  >
                    {isAr ? 'تأكيد الاستعادة' : 'Confirm Reset'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(false)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(true)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#D4E0DE] bg-white hover:border-[#0E6B6D] text-xs font-semibold text-[#476467] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استعادة البيانات الافتراضية' : 'Reset Demo Data'}</span>
                </button>
              )}
            </div>
          </div>

          {/* 4-Column Tabular KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#537377]">
                <span>{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
                <DollarSign className="w-4 h-4 text-[#F5820D]" />
              </div>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-2">
                {metrics.totalRevenue} {currencyLabel}
              </p>
              <p className="text-xs text-[#6B888B] mt-0.5 font-mono-tabular">
                {metrics.completedRides} {isAr ? 'رحلة مكتملة' : 'completed'}
              </p>
            </div>

            <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#537377]">
                <span>{isAr ? 'إجمالي الرحلات' : 'Total Rides'}</span>
                <Car className="w-4 h-4 text-[#0E6B6D]" />
              </div>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-2">
                {metrics.totalRides}
              </p>
              <p className="text-xs text-[#6B888B] mt-0.5">
                {activeRide
                  ? isAr
                    ? '1 رحلة نشطة الآن'
                    : '1 ride live now'
                  : isAr
                  ? 'لا توجد رحلة جارية'
                  : 'No active trip'}
              </p>
            </div>

            <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#537377]">
                <span>{isAr ? 'الكباتن النشطون' : 'Active Captains'}</span>
                <Users className="w-4 h-4 text-[#0E6B6D]" />
              </div>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-2">
                {metrics.activeCaptains}
              </p>
              <p className="text-xs text-[#6B888B] mt-0.5 font-mono-tabular">
                {isAr ? `من أصل ${captains.length}` : `of ${captains.length} registered`}
              </p>
            </div>

            <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#537377]">
                <span>{isAr ? 'تذاكر مفتوحة' : 'Open Tickets'}</span>
                <Headphones className="w-4 h-4 text-[#F5820D]" />
              </div>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-2">
                {metrics.openTickets}
              </p>
              <p className="text-xs text-[#6B888B] mt-0.5 font-mono-tabular">
                {isAr ? `إجمالي ${tickets.length}` : `${tickets.length} total`}
              </p>
            </div>
          </div>

          {/* Segmented Navigation Tabs */}
          <div
            role="tablist"
            aria-label={isAr ? 'أقسام الإدارة' : 'Admin Sections'}
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E8EEEC] rounded-2xl w-full lg:w-fit"
          >
            {tabs.map((tab) => {
              const active = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#072E33] text-white shadow-xs'
                      : 'text-[#476467] hover:text-[#072E33]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* TAB 1: FLEET & CAPTAINS */}
      {effectiveTab === 'captains' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Captains Table */}
          <div className="lg:col-span-8 bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B888B] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  aria-label={isAr ? 'بحث في الكباتن' : 'Search captains'}
                  value={captainSearch}
                  onChange={(e) => setCaptainSearch(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث بالاسم، السيارة، أو رقم اللوحة...'
                      : 'Search by name, vehicle, or plate...'
                  }
                  className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F1F5F4] rounded-xl shrink-0">
                {(
                  [
                    { id: 'all', label: isAr ? 'الكل' : 'All' },
                    { id: 'active', label: isAr ? 'نشط' : 'Active' },
                    { id: 'suspended', label: isAr ? 'موقوف' : 'Suspended' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCaptainFilter(f.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      captainFilter === f.id
                        ? 'bg-white text-[#072E33] shadow-xs'
                        : 'text-[#537377] hover:text-[#072E33]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredCaptains.length === 0 ? (
              <p className="text-sm text-[#537377] py-8 text-center">
                {captains.length === 0
                  ? isAr
                    ? 'لا يوجد كباتن مسجلون حالياً. يمكنك إضافة كابتن جديد من النموذج الجانبي.'
                    : 'No captains registered. Add a new captain from the side form.'
                  : isAr
                  ? 'لا توجد نتائج مطابقة لبحثك في الأسطول.'
                  : 'No captains match your filter.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5ECEA] text-xs text-[#537377]">
                      <th className="py-2.5 pe-3 text-start font-semibold">
                        {isAr ? 'الكابتن' : 'Captain'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? 'المركبة واللوحة' : 'Vehicle & Plate'}
                      </th>
                      <th className="py-2.5 px-3 text-end font-semibold">
                        {isAr ? 'الرحلات' : 'Trips'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? 'الحالة' : 'Status'}
                      </th>
                      <th className="py-2.5 ps-3 text-end font-semibold">
                        {isAr ? 'إدارة' : 'Manage'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F2] text-sm">
                    {filteredCaptains.map((cap) => {
                      const isActive = cap.status === 'active';
                      const capName = isAr ? cap.nameAr : cap.nameEn;
                      const confirmingDelete = confirmDeleteCaptainId === cap.id;
                      const isEditingRow = editingCaptainId === cap.id;
                      return (
                        <tr
                          key={cap.id}
                          className={isEditingRow ? 'bg-[#F0F7F6]' : 'hover:bg-[#F9FBFA]'}
                        >
                          <td className="py-3 pe-3">
                            <p className="font-bold text-[#072E33]">{capName}</p>
                            <p className="text-xs font-mono-tabular text-[#537377]">
                              {cap.rating} ★
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-[#0B2226]">
                              {isAr ? cap.vehicleAr : cap.vehicleEn}
                            </p>
                            <p className="text-xs font-mono-tabular text-[#537377]">
                              {cap.plate}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-end font-mono-tabular font-semibold text-[#072E33]">
                            {cap.completedTrips}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                isActive ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {isActive ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {isActive
                                  ? isAr
                                    ? 'متاح'
                                    : 'Active'
                                  : isAr
                                  ? 'موقوف'
                                  : 'Suspended'}
                              </span>
                            </span>
                          </td>
                          <td className="py-3 ps-3 text-end">
                            {confirmingDelete ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  aria-label={
                                    isAr ? `تأكيد حذف الكابتن ${capName}` : `Confirm delete ${capName}`
                                  }
                                  onClick={() => {
                                    onDeleteCaptain(cap.id);
                                    setConfirmDeleteCaptainId(null);
                                    if (editingCaptainId === cap.id) {
                                      setEditingCaptainId(null);
                                    }
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap"
                                >
                                  {isAr ? 'تأكيد الحذف' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCaptainId(null)}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                                >
                                  {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onToggleCaptainStatus(cap.id)}
                                  aria-label={
                                    isActive
                                      ? isAr
                                        ? `إيقاف الكابتن ${capName}`
                                        : `Suspend ${capName}`
                                      : isAr
                                      ? `تفعيل الكابتن ${capName}`
                                      : `Activate ${capName}`
                                  }
                                  className="min-h-[34px] px-2.5 rounded-lg border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] whitespace-nowrap"
                                >
                                  {isActive
                                    ? isAr
                                      ? 'إيقاف'
                                      : 'Suspend'
                                    : isAr
                                    ? 'تفعيل'
                                    : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditCaptain(cap)}
                                  aria-label={
                                    isAr ? `تعديل الكابتن ${capName}` : `Edit captain ${capName}`
                                  }
                                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center justify-center gap-1"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{isAr ? 'تعديل' : 'Edit'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCaptainId(cap.id)}
                                  aria-label={
                                    isAr ? `حذف الكابتن ${capName}` : `Delete captain ${capName}`
                                  }
                                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right Form: Edit Captain OR Add New Captain */}
          {editingCaptainId ? (
            <form
              onSubmit={handleSaveEditCaptain}
              className="lg:col-span-4 bg-white border-2 border-[#0E6B6D] rounded-2xl p-5 flex flex-col gap-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#072E33]">
                  {isAr ? 'تعديل بيانات الكابتن' : 'Edit Captain'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingCaptainId(null)}
                  aria-label={isAr ? 'إلغاء التعديل' : 'Cancel edit'}
                  className="min-w-[32px] min-h-[32px] rounded-lg hover:bg-[#F1F5F4] flex items-center justify-center text-[#537377]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="edit-cap-name"
                  className="block text-xs font-semibold text-[#476467] mb-1"
                >
                  {isAr ? 'اسم الكابتن' : 'Captain Name'}
                </label>
                <input
                  id="edit-cap-name"
                  type="text"
                  value={editCapName}
                  onChange={(e) => {
                    setEditCapError(null);
                    setEditCapName(e.target.value);
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-cap-vehicle"
                  className="block text-xs font-semibold text-[#476467] mb-1"
                >
                  {isAr ? 'نوع السيارة واللون' : 'Vehicle Model & Color'}
                </label>
                <input
                  id="edit-cap-vehicle"
                  type="text"
                  value={editCapVehicle}
                  onChange={(e) => {
                    setEditCapError(null);
                    setEditCapVehicle(e.target.value);
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-cap-plate"
                  className="block text-xs font-semibold text-[#476467] mb-1"
                >
                  {isAr ? 'رقم اللوحة' : 'License Plate'}
                </label>
                <input
                  id="edit-cap-plate"
                  type="text"
                  value={editCapPlate}
                  onChange={(e) => {
                    setEditCapError(null);
                    setEditCapPlate(e.target.value);
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-cap-rating"
                    className="block text-xs font-semibold text-[#476467] mb-1"
                  >
                    {isAr ? 'التقييم' : 'Rating'}
                  </label>
                  <input
                    id="edit-cap-rating"
                    type="number"
                    min={1}
                    max={5}
                    step={0.01}
                    value={editCapRating}
                    onChange={(e) => setEditCapRating(Number(e.target.value))}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-cap-trips"
                    className="block text-xs font-semibold text-[#476467] mb-1"
                  >
                    {isAr ? 'الرحلات' : 'Trips'}
                  </label>
                  <input
                    id="edit-cap-trips"
                    type="number"
                    min={0}
                    step={1}
                    value={editCapTrips}
                    onChange={(e) => setEditCapTrips(Number(e.target.value))}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-cap-status"
                  className="block text-xs font-semibold text-[#476467] mb-1"
                >
                  {isAr ? 'الحالة' : 'Status'}
                </label>
                <select
                  id="edit-cap-status"
                  value={editCapStatus}
                  onChange={(e) => setEditCapStatus(e.target.value as 'active' | 'suspended')}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                >
                  <option value="active">{isAr ? 'متاح' : 'Active'}</option>
                  <option value="suspended">{isAr ? 'موقوف' : 'Suspended'}</option>
                </select>
              </div>

              {editCapError && (
                <p className="text-xs font-semibold text-red-600">{editCapError}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{isAr ? 'حفظ التعديلات' : 'Save Changes'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCaptainId(null)}
                  className="min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleCreateCaptain}
              className="lg:col-span-4 bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-4"
            >
              <h2 className="text-base font-bold text-[#072E33]">
                {isAr ? 'إضافة كابتن جديد للأسطول' : 'Add Captain to Fleet'}
              </h2>

              <div>
                <label
                  htmlFor="cap-name"
                  className="block text-xs font-semibold text-[#476467] mb-1.5"
                >
                  {isAr ? 'اسم الكابتن' : 'Captain Name'}
                </label>
                <input
                  id="cap-name"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setCaptainError(null);
                    setNewName(e.target.value);
                  }}
                  placeholder={isAr ? 'مثال: مصطفى الشريف' : 'e.g. Mostafa El-Sherif'}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              <div>
                <label
                  htmlFor="cap-vehicle"
                  className="block text-xs font-semibold text-[#476467] mb-1.5"
                >
                  {isAr ? 'نوع السيارة واللون' : 'Vehicle Model & Color'}
                </label>
                <input
                  id="cap-vehicle"
                  type="text"
                  value={newVehicle}
                  onChange={(e) => {
                    setCaptainError(null);
                    setNewVehicle(e.target.value);
                  }}
                  placeholder={isAr ? 'مثال: إم جي 5 · برتقالي' : 'e.g. MG 5 · Amber'}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              <div>
                <label
                  htmlFor="cap-plate"
                  className="block text-xs font-semibold text-[#476467] mb-1.5"
                >
                  {isAr ? 'رقم اللوحة' : 'License Plate'}
                </label>
                <input
                  id="cap-plate"
                  type="text"
                  value={newPlate}
                  onChange={(e) => {
                    setCaptainError(null);
                    setNewPlate(e.target.value);
                  }}
                  placeholder={isAr ? 'مثال: ب س د 6120' : 'e.g. BSD 6120'}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              {captainError && (
                <p className="text-xs font-semibold text-red-600">{captainError}</p>
              )}

              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة الكابتن' : 'Add Captain'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: PRICING & FARE RULES */}
      {effectiveTab === 'pricing' && (
        <form
          onSubmit={handlePricingSubmit}
          className="bg-white border border-[#DCE5E3] rounded-2xl p-6 flex flex-col gap-5 max-w-3xl"
        >
          <div>
            <h2 className="text-base font-bold text-[#072E33]">
              {isAr
                ? 'ضبط تعريفة الرحلات (تُطبق فوراً على الحجوزات)'
                : 'Fare & Multiplier Rules (Live Across Booking)'}
            </h2>
            <p className="text-xs text-[#537377] mt-1">
              {isAr
                ? 'أي تعديل هنا ينعكس مباشرة على حساب الأجرة في شاشة حجز رحلة جديدة.'
                : 'Updating these rules immediately recalculates quotes on the New Ride screen.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="price-base"
                className="block text-xs font-semibold text-[#476467] mb-1.5"
              >
                {isAr ? `فتحة العداد الأساسية (${currencyLabel})` : `Base Fare (${currencyLabel})`}
              </label>
              <input
                id="price-base"
                type="number"
                min={5}
                step={1}
                value={draftPricing.baseFare}
                onChange={(e) =>
                  setDraftPricing((p) => ({ ...p, baseFare: Number(e.target.value) }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
              />
            </div>

            <div>
              <label
                htmlFor="price-perkm"
                className="block text-xs font-semibold text-[#476467] mb-1.5"
              >
                {isAr ? `سعر الكيلومتر (${currencyLabel})` : `Rate per km (${currencyLabel})`}
              </label>
              <input
                id="price-perkm"
                type="number"
                min={1}
                step={0.1}
                value={draftPricing.perKmRate}
                onChange={(e) =>
                  setDraftPricing((p) => ({ ...p, perKmRate: Number(e.target.value) }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E8EEED]">
            <div>
              <label
                htmlFor="mult-standard"
                className="block text-xs font-semibold text-[#476467] mb-1.5"
              >
                {isAr ? 'معامل فئة اقتصادي' : 'Standard Multiplier'}
              </label>
              <input
                id="mult-standard"
                type="number"
                min={0.5}
                step={0.01}
                value={draftPricing.standardMultiplier}
                onChange={(e) =>
                  setDraftPricing((p) => ({
                    ...p,
                    standardMultiplier: Number(e.target.value),
                  }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
              />
            </div>

            <div>
              <label
                htmlFor="mult-comfort"
                className="block text-xs font-semibold text-[#476467] mb-1.5"
              >
                {isAr ? 'معامل فئة مريح' : 'Comfort Multiplier'}
              </label>
              <input
                id="mult-comfort"
                type="number"
                min={0.8}
                step={0.01}
                value={draftPricing.comfortMultiplier}
                onChange={(e) =>
                  setDraftPricing((p) => ({
                    ...p,
                    comfortMultiplier: Number(e.target.value),
                  }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
              />
            </div>

            <div>
              <label
                htmlFor="mult-flash"
                className="block text-xs font-semibold text-[#476467] mb-1.5"
              >
                {isAr ? 'معامل فئة فلاش ⚡' : 'Flash ⚡ Multiplier'}
              </label>
              <input
                id="mult-flash"
                type="number"
                min={1}
                step={0.01}
                value={draftPricing.flashMultiplier}
                onChange={(e) =>
                  setDraftPricing((p) => ({
                    ...p,
                    flashMultiplier: Number(e.target.value),
                  }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs font-semibold text-[#0E6B6D]">
              {pricingSaved
                ? isAr
                  ? 'تم تحديث التسعير بنجاح ✓'
                  : 'Pricing rules updated ✓'
                : ''}
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetPricing}
                className="min-h-[44px] px-4 rounded-xl border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#476467] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
              </button>

              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold"
              >
                {isAr ? 'حفظ التسعير' : 'Save Pricing'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: RIDE OPERATIONS */}
      {effectiveTab === 'operations' && (
        <div className="flex flex-col gap-5">
          {activeRide && (
            <div className="bg-[#072E33] text-white rounded-2xl p-5 flex flex-col gap-4">
              {editingActiveRide ? (
                <form onSubmit={handleSaveActiveRideEdit} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#FBBF24]">
                      {isAr ? 'تعديل الرحلة النشطة' : 'Edit Live Ride'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditingActiveRide(false)}
                      className="text-xs text-[#A9CCCE] hover:text-white"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="active-pickup" className="block text-[11px] text-[#A9CCCE] mb-1">
                        {isAr ? 'نقطة الانطلاق' : 'Pickup'}
                      </label>
                      <input
                        id="active-pickup"
                        type="text"
                        value={activePickupDraft}
                        onChange={(e) => setActivePickupDraft(e.target.value)}
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#0D464D] border border-[#1E5C63] text-xs text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="active-dest" className="block text-[11px] text-[#A9CCCE] mb-1">
                        {isAr ? 'الوجهة' : 'Destination'}
                      </label>
                      <input
                        id="active-dest"
                        type="text"
                        value={activeDestDraft}
                        onChange={(e) => setActiveDestDraft(e.target.value)}
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#0D464D] border border-[#1E5C63] text-xs text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="active-fare" className="block text-[11px] text-[#A9CCCE] mb-1">
                        {isAr ? `الأجرة (${currencyLabel})` : `Fare (${currencyLabel})`}
                      </label>
                      <input
                        id="active-fare"
                        type="number"
                        min={0}
                        value={activeFareDraft}
                        onChange={(e) => setActiveFareDraft(Number(e.target.value))}
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#0D464D] border border-[#1E5C63] text-xs font-mono-tabular text-white"
                      />
                    </div>
                  </div>
                  {activeRideError && (
                    <p className="text-xs font-semibold text-amber-300">{activeRideError}</p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      className="min-h-[36px] px-4 rounded-xl bg-[#F5820D] hover:bg-[#e07408] text-xs font-bold text-white"
                    >
                      {isAr ? 'حفظ الرحلة النشطة' : 'Save Live Ride'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#FBBF24]">
                      {isAr ? 'رحلة نشطة حالياً' : 'Live Ride in Progress'} ·{' '}
                      {activeRide.driverName}
                    </p>
                    <p className="text-sm font-bold">
                      {activeRide.pickup} → {activeRide.destination}
                    </p>
                    <p className="text-xs font-mono-tabular text-[#A9CCCE]">
                      {activeRide.estimate.fareAmount} {activeRide.estimate.currency} ·{' '}
                      {activeRide.estimate.distanceKm} km
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeRide.stage === 'in-progress' && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('safety-audio')}
                        className="min-h-[38px] px-3 rounded-xl bg-[#F5820D] hover:bg-[#e07408] text-xs font-bold text-white inline-flex items-center gap-1.5"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>{isAr ? 'البث الصوتي' : 'Live Audio'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={startEditActiveRide}
                      className="min-h-[38px] px-3 rounded-xl bg-[#103D43] hover:bg-[#165159] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onAdminCompleteActiveRide}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#0E6B6D] hover:bg-[#138082] text-xs font-bold text-white"
                    >
                      {isAr ? 'إنهاء إداري' : 'Force Complete'}
                    </button>
                    <button
                      type="button"
                      onClick={onAdminCancelActiveRide}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#103D43] hover:bg-amber-700 text-xs font-semibold text-white"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    {confirmDeleteActiveRide ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDiscardActiveRide();
                            setConfirmDeleteActiveRide(false);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white"
                        >
                          {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteActiveRide(false)}
                          className="min-h-[38px] px-2.5 rounded-xl bg-[#103D43] text-xs text-white"
                        >
                          {isAr ? 'تراجع' : 'Back'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteActiveRide(true)}
                        aria-label={isAr ? 'حذف الرحلة النشطة' : 'Delete live ride'}
                        className="min-h-[38px] px-3 rounded-xl bg-red-700/80 hover:bg-red-600 text-xs font-semibold text-white inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Inline Edit Panel for Ride History */}
          {editingRideId && (
            <form
              onSubmit={handleSaveRideHistoryEdit}
              className="bg-white border-2 border-[#0E6B6D] rounded-2xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#072E33]">
                  {isAr ? 'تعديل سجل الرحلة' : 'Edit Ride Record'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingRideId(null)}
                  className="text-xs font-semibold text-[#537377] hover:text-[#072E33]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="edit-ride-pickup" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'نقطة الانطلاق' : 'Pickup'}
                  </label>
                  <input
                    id="edit-ride-pickup"
                    type="text"
                    value={editRidePickup}
                    onChange={(e) => {
                      setEditRideError(null);
                      setEditRidePickup(e.target.value);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-ride-dest" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'الوجهة' : 'Destination'}
                  </label>
                  <input
                    id="edit-ride-dest"
                    type="text"
                    value={editRideDest}
                    onChange={(e) => {
                      setEditRideError(null);
                      setEditRideDest(e.target.value);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-ride-driver" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'الكابتن' : 'Captain'}
                  </label>
                  <input
                    id="edit-ride-driver"
                    type="text"
                    value={editRideDriver}
                    onChange={(e) => {
                      setEditRideError(null);
                      setEditRideDriver(e.target.value);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="edit-ride-fare" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? `القيمة (${currencyLabel})` : `Fare (${currencyLabel})`}
                  </label>
                  <input
                    id="edit-ride-fare"
                    type="number"
                    min={0}
                    step={1}
                    value={editRideFare}
                    onChange={(e) => {
                      setEditRideError(null);
                      setEditRideFare(Number(e.target.value));
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-ride-dist" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'المسافة (كم)' : 'Distance (km)'}
                  </label>
                  <input
                    id="edit-ride-dist"
                    type="number"
                    min={0.5}
                    step={0.1}
                    value={editRideDistance}
                    onChange={(e) => setEditRideDistance(Number(e.target.value))}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-ride-tier" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'الفئة' : 'Tier'}
                  </label>
                  <select
                    id="edit-ride-tier"
                    value={editRideTier}
                    onChange={(e) => setEditRideTier(e.target.value as RideTier)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                  >
                    <option value="standard">{isAr ? 'اقتصادي' : 'Standard'}</option>
                    <option value="comfort">{isAr ? 'مريح' : 'Comfort'}</option>
                    <option value="flash">{isAr ? 'فلاش ⚡' : 'Flash ⚡'}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-ride-status" className="block text-xs font-semibold text-[#476467] mb-1">
                    {isAr ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    id="edit-ride-status"
                    value={editRideStatus}
                    onChange={(e) => setEditRideStatus(e.target.value as 'completed' | 'cancelled')}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                  >
                    <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
                    <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
                  </select>
                </div>
              </div>

              {editRideError && (
                <p className="text-xs font-semibold text-red-600">{editRideError}</p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRideId(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-bold"
                >
                  {isAr ? 'حفظ التعديلات' : 'Save Ride'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B888B] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  aria-label={isAr ? 'بحث في الرحلات' : 'Search rides'}
                  value={rideSearch}
                  onChange={(e) => setRideSearch(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث بالمسار أو اسم الكابتن...'
                      : 'Search by route or driver...'
                  }
                  className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F1F5F4] rounded-xl shrink-0">
                {(
                  [
                    { id: 'all', label: isAr ? 'الكل' : 'All' },
                    { id: 'completed', label: isAr ? 'مكتملة' : 'Completed' },
                    { id: 'cancelled', label: isAr ? 'ملغاة' : 'Cancelled' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRideFilter(f.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      rideFilter === f.id
                        ? 'bg-white text-[#072E33] shadow-xs'
                        : 'text-[#537377] hover:text-[#072E33]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredRides.length === 0 ? (
              <p className="text-sm text-[#537377] py-8 text-center">
                {isAr ? 'لا توجد رحلات مطابقة.' : 'No matching rides found.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5ECEA] text-xs text-[#537377]">
                      <th className="py-2.5 pe-3 text-start font-semibold">
                        {isAr ? 'المسار' : 'Route'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? 'الكابتن' : 'Captain'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-semibold">
                        {isAr ? 'الحالة' : 'Status'}
                      </th>
                      <th className="py-2.5 px-3 text-end font-semibold">
                        {isAr ? 'القيمة' : 'Fare'}
                      </th>
                      <th className="py-2.5 ps-3 text-end font-semibold">
                        {isAr ? 'إدارة' : 'Manage'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F2] text-sm">
                    {filteredRides.map((r) => {
                      const routeLabel = `${r.pickup} → ${r.destination}`;
                      const confirmingDelete = confirmDeleteRideId === r.id;
                      const isEditingRow = editingRideId === r.id;
                      return (
                        <tr
                          key={r.id}
                          className={isEditingRow ? 'bg-[#F0F7F6]' : 'hover:bg-[#F9FBFA]'}
                        >
                          <td className="py-3 pe-3">
                            <p className="font-semibold text-[#072E33]">{routeLabel}</p>
                            <p className="text-xs text-[#537377]">
                              {r.timestamp} · {r.distanceKm} km
                            </p>
                          </td>
                          <td className="py-3 px-3 text-[#0B2226]">{r.driverName}</td>
                          <td className="py-3 px-3 text-xs font-semibold">
                            <span
                              className={
                                r.status === 'completed'
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                              }
                            >
                              {r.status === 'completed'
                                ? isAr
                                  ? 'مكتملة'
                                  : 'Completed'
                                : isAr
                                ? 'ملغاة'
                                : 'Cancelled'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-end font-mono-tabular font-bold text-[#072E33]">
                            {r.fareAmount} {r.currency}
                          </td>
                          <td className="py-3 ps-3 text-end">
                            {confirmingDelete ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  aria-label={
                                    isAr ? `تأكيد حذف الرحلة ${routeLabel}` : `Confirm delete ride ${routeLabel}`
                                  }
                                  onClick={() => {
                                    onDeleteRideHistory(r.id);
                                    setConfirmDeleteRideId(null);
                                    if (editingRideId === r.id) {
                                      setEditingRideId(null);
                                    }
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap"
                                >
                                  {isAr ? 'تأكيد الحذف' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteRideId(null)}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                                >
                                  {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => startEditRideHistory(r)}
                                  aria-label={
                                    isAr ? `تعديل الرحلة ${routeLabel}` : `Edit ride ${routeLabel}`
                                  }
                                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center justify-center gap-1"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{isAr ? 'تعديل' : 'Edit'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteRideId(r.id)}
                                  aria-label={
                                    isAr ? `حذف الرحلة ${routeLabel}` : `Delete ride ${routeLabel}`
                                  }
                                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SUPPORT DESK */}
      {effectiveTab === 'tickets' && (
        <div className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-3">
          {tickets.length === 0 ? (
            <p className="text-sm text-[#537377] py-8 text-center">
              {isAr ? 'لا توجد تذاكر دعم حالياً.' : 'No support tickets right now.'}
            </p>
          ) : (
            tickets.map((tkt) => {
              const isOpen = tkt.status === 'open';
              const isEditing = editingTicketId === tkt.id;
              const confirmingDelete = confirmDeleteTicketId === tkt.id;

              if (isEditing) {
                return (
                  <form
                    key={tkt.id}
                    onSubmit={handleSaveTicketEdit}
                    className="border-2 border-[#0E6B6D] rounded-2xl p-4 flex flex-col gap-3 bg-[#F8FAF9]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#072E33]">
                        {isAr ? 'تعديل تذكرة الدعم' : 'Edit Support Ticket'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingTicketId(null)}
                        className="text-xs text-[#537377] hover:text-[#072E33]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="tkt-topic-edit" className="block text-xs font-semibold text-[#476467] mb-1">
                          {isAr ? 'العنوان' : 'Topic'}
                        </label>
                        <input
                          id="tkt-topic-edit"
                          type="text"
                          value={editTicketTopic}
                          onChange={(e) => {
                            setEditTicketError(null);
                            setEditTicketTopic(e.target.value);
                          }}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-[#D4E0DE] bg-white text-sm text-[#072E33]"
                        />
                      </div>
                      <div>
                        <label htmlFor="tkt-user-edit" className="block text-xs font-semibold text-[#476467] mb-1">
                          {isAr ? 'اسم العميل' : 'Customer'}
                        </label>
                        <input
                          id="tkt-user-edit"
                          type="text"
                          value={editTicketUser}
                          onChange={(e) => setEditTicketUser(e.target.value)}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-[#D4E0DE] bg-white text-sm text-[#072E33]"
                        />
                      </div>
                      <div>
                        <label htmlFor="tkt-status-edit" className="block text-xs font-semibold text-[#476467] mb-1">
                          {isAr ? 'الحالة' : 'Status'}
                        </label>
                        <select
                          id="tkt-status-edit"
                          value={editTicketStatus}
                          onChange={(e) =>
                            setEditTicketStatus(e.target.value as 'open' | 'resolved')
                          }
                          className="w-full min-h-[38px] px-3 rounded-xl border border-[#D4E0DE] bg-white text-sm text-[#072E33]"
                        >
                          <option value="open">{isAr ? 'مفتوحة' : 'Open'}</option>
                          <option value="resolved">{isAr ? 'تم الحل' : 'Resolved'}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="tkt-msg-edit" className="block text-xs font-semibold text-[#476467] mb-1">
                        {isAr ? 'التفاصيل' : 'Details'}
                      </label>
                      <textarea
                        id="tkt-msg-edit"
                        rows={2}
                        value={editTicketMessage}
                        onChange={(e) => {
                          setEditTicketError(null);
                          setEditTicketMessage(e.target.value);
                        }}
                        className="w-full p-3 rounded-xl border border-[#D4E0DE] bg-white text-sm text-[#072E33]"
                      />
                    </div>

                    {editTicketError && (
                      <p className="text-xs font-semibold text-red-600">{editTicketError}</p>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTicketId(null)}
                        className="min-h-[38px] px-4 rounded-xl border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="min-h-[38px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-bold"
                      >
                        {isAr ? 'حفظ التذكرة' : 'Save Ticket'}
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <article
                  key={tkt.id}
                  className="border border-[#E5ECEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#537377]">
                      <span
                        className={`font-semibold ${
                          isOpen ? 'text-[#B45309]' : 'text-emerald-700'
                        }`}
                      >
                        {isOpen
                          ? isAr
                            ? 'مفتوحة'
                            : 'Open'
                          : isAr
                          ? 'تم الحل'
                          : 'Resolved'}
                      </span>
                      <span>·</span>
                      <span>{tkt.userName || (isAr ? 'عميل توصيلة' : 'Rider')}</span>
                      <span>·</span>
                      <span>{tkt.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#072E33]">{tkt.topic}</h3>
                    <p className="text-xs text-[#476467] leading-relaxed">
                      {tkt.message}
                    </p>
                  </div>

                  {confirmingDelete ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={
                          isAr ? `تأكيد حذف التذكرة ${tkt.topic}` : `Confirm delete ticket ${tkt.topic}`
                        }
                        onClick={() => {
                          onDeleteTicket(tkt.id);
                          setConfirmDeleteTicketId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicketId(null)}
                        className="min-h-[38px] px-3 rounded-xl border border-[#D4E0DE] text-xs font-semibold text-[#476467]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleTicketStatus(tkt.id)}
                        aria-label={
                          isOpen
                            ? isAr
                              ? `تحديد التذكرة ${tkt.topic} كمحلولة`
                              : `Mark ${tkt.topic} resolved`
                            : isAr
                            ? `إعادة فتح التذكرة ${tkt.topic}`
                            : `Reopen ${tkt.topic}`
                        }
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                          isOpen
                            ? 'bg-[#072E33] hover:bg-[#0D464D] text-white'
                            : 'border border-[#D4E0DE] hover:border-[#0E6B6D] text-[#072E33]'
                        }`}
                      >
                        {isOpen
                          ? isAr
                            ? 'تحديد كمحلولة'
                            : 'Mark Resolved'
                          : isAr
                          ? 'إعادة فتح'
                          : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditTicket(tkt)}
                        aria-label={
                          isAr ? `تعديل التذكرة ${tkt.topic}` : `Edit ticket ${tkt.topic}`
                        }
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center justify-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicketId(tkt.id)}
                        aria-label={
                          isAr ? `حذف التذكرة ${tkt.topic}` : `Delete ticket ${tkt.topic}`
                        }
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 5: RIDER RATINGS, PROFILE & WALLET MANAGEMENT */}
      {effectiveTab === 'rider' && (
        <div className="flex flex-col gap-6">
          <AdminRiderRatingsPanel
            lang={lang}
            riders={riders}
            history={history}
            activeProfile={profile}
            syncingFirestore={syncingFirestoreRiders}
            firestoreSyncCount={firestoreSyncCount}
            firestoreSyncError={firestoreSyncError}
            hasMoreFirestoreRiders={hasMoreFirestoreRiders}
            onSyncFirestoreRiders={onSyncFirestoreRiders}
            onLoadMoreFirestoreRiders={onLoadMoreFirestoreRiders}
            onRateRiderOnRide={onRateRiderOnRide ?? (() => undefined)}
            onAddDirectRiderRating={onAddDirectRiderRating ?? (() => undefined)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveRiderProfile}
            className="lg:col-span-8 bg-white border border-[#DCE5E3] rounded-2xl p-6 flex flex-col gap-4"
          >
            <div>
              <h2 className="text-base font-bold text-[#072E33]">
                {isAr ? 'تعديل بيانات الراكب والمحفظة' : 'Edit Rider Account & Wallet'}
              </h2>
              <p className="text-xs text-[#537377] mt-1">
                {isAr
                  ? 'تحكم كامل في اسم الراكب، رقم الهاتف، العناوين المحفوظة، ورصيد المحفظة.'
                  : 'Full administrative control over rider profile, saved addresses, and wallet balance.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-rider-name" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? 'اسم الراكب' : 'Rider Name'}
                </label>
                <input
                  id="admin-rider-name"
                  type="text"
                  value={riderName}
                  onChange={(e) => {
                    setRiderError(null);
                    setRiderName(e.target.value);
                  }}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                />
              </div>

              <div>
                <label htmlFor="admin-rider-phone" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <input
                  id="admin-rider-phone"
                  type="text"
                  value={riderPhone}
                  onChange={(e) => {
                    setRiderError(null);
                    setRiderPhone(e.target.value);
                  }}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-rider-home" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? 'عنوان المنزل' : 'Home Address'}
                </label>
                <input
                  id="admin-rider-home"
                  type="text"
                  value={riderHome}
                  onChange={(e) => setRiderHome(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                />
              </div>

              <div>
                <label htmlFor="admin-rider-work" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? 'عنوان العمل' : 'Work Address'}
                </label>
                <input
                  id="admin-rider-work"
                  type="text"
                  value={riderWork}
                  onChange={(e) => setRiderWork(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-rider-wallet" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? `رصيد المحفظة (${currencyLabel})` : `Wallet Balance (${currencyLabel})`}
                </label>
                <input
                  id="admin-rider-wallet"
                  type="number"
                  min={0}
                  step={1}
                  value={riderWallet}
                  onChange={(e) => setRiderWallet(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm font-mono-tabular text-[#072E33]"
                />
              </div>

              <div>
                <label htmlFor="admin-rider-payment" className="block text-xs font-semibold text-[#476467] mb-1.5">
                  {isAr ? 'وسيلة الدفع المفضلة' : 'Preferred Payment'}
                </label>
                <select
                  id="admin-rider-payment"
                  value={riderPayment}
                  onChange={(e) => setRiderPayment(e.target.value as PaymentMethodId)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
                >
                  <option value="card">{isAr ? 'بطاقة بنكية' : 'Bank Card'}</option>
                  <option value="wallet">{isAr ? 'محفظة توصيلة' : 'Tawseela Wallet'}</option>
                  <option value="cash">{isAr ? 'نقداً للكابتن' : 'Cash'}</option>
                </select>
              </div>
            </div>

            {riderError && (
              <p className="text-xs font-semibold text-red-600">{riderError}</p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold"
              >
                {isAr ? 'حفظ بيانات الراكب' : 'Save Rider Account'}
              </button>
            </div>
          </form>

          {/* Quick Destructive Admin Actions for Rider */}
          <div className="lg:col-span-4 bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#072E33]">
              <Wallet className="w-4 h-4 text-[#F5820D]" />
              <span>{isAr ? 'إجراءات سريعة على الحساب' : 'Quick Account Actions'}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#E5ECEA]">
              <p className="text-xs font-semibold text-[#537377]">
                {isAr ? 'الرصيد الحالي في المحفظة' : 'Current Wallet Balance'}
              </p>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#072E33] mt-1">
                {profile.walletBalance} {currencyLabel}
              </p>
            </div>

            {confirmClearAddresses ? (
              <div className="p-3 rounded-xl border border-red-200 bg-red-50 flex flex-col gap-2">
                <p className="text-xs font-semibold text-red-800">
                  {isAr ? 'هل تريد حذف عنوان المنزل والعمل؟' : 'Clear home and work addresses?'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAdminUpdateProfile(
                        { homeAddress: '', workAddress: '' },
                        isAr ? 'تم حذف العناوين المحفوظة للراكب.' : 'Saved rider addresses cleared.'
                      );
                      setConfirmClearAddresses(false);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                  >
                    {isAr ? 'تأكيد الحذف' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAddresses(false)}
                    className="min-h-[34px] px-3 rounded-lg border border-[#D4E0DE] bg-white text-xs font-semibold text-[#476467]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAddresses(true)}
                className="min-h-[42px] px-4 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-bold text-red-700 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'حذف العناوين المحفوظة' : 'Delete Saved Addresses'}</span>
              </button>
            )}

            {confirmZeroWallet ? (
              <div className="p-3 rounded-xl border border-red-200 bg-red-50 flex flex-col gap-2">
                <p className="text-xs font-semibold text-red-800">
                  {isAr ? 'هل تريد تصفير رصيد المحفظة؟' : 'Reset wallet balance to 0?'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAdminUpdateProfile(
                        { walletBalance: 0 },
                        isAr ? 'تم تصفير رصيد محفظة الراكب.' : 'Rider wallet balance set to 0.'
                      );
                      setConfirmZeroWallet(false);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                  >
                    {isAr ? 'تأكيد التصفير' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmZeroWallet(false)}
                    className="min-h-[34px] px-3 rounded-lg border border-[#D4E0DE] bg-white text-xs font-semibold text-[#476467]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmZeroWallet(true)}
                className="min-h-[42px] px-4 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-bold text-red-700 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصفير المحفظة' : 'Zero Wallet Balance'}</span>
              </button>
            )}
          </div>
          </div>
        </div>
      )}
      {/* TAB: GOOGLE MAPS VEHICLE MARKERS */}
      {effectiveTab === 'map-markers' && (
        <MapMarkerSettingsPanel
          lang={lang}
          markerConfig={markerConfig}
          onSaveMarkerConfig={onSaveMarkerConfig}
          onPreviewOnMap={onPreviewMap}
        />
      )}

      {/* TAB: CAPTAIN PERFORMANCE LEADERBOARD */}
      {effectiveTab === 'leaderboard' && (
        <AdminCaptainLeaderboardPanel
          lang={lang}
          captains={captains}
          history={history}
          onToggleCaptainStatus={onToggleCaptainStatus}
          onOpenFleetManagement={() => switchTab('captains')}
        />
      )}

      {/* TAB: LIVE SAFETY AUDIO MONITORING */}
      {effectiveTab === 'safety-audio' && (
        <SafetyAudioAdminPanel
          lang={lang}
          wsConnected={safetyWsConnected}
          sessions={safetySessions}
          logs={safetyLogs}
          listeningRideId={listeningRideId}
          receivedChunks={receivedAudioChunks}
          onToggleListen={onToggleListenAudio}
          onSendAlert={onSendSafetyAlert}
          onResolveSos={onResolveSafetySos}
          onOpenOperations={() => switchTab('operations')}
        />
      )}

      {/* TAB: LIVE CUSTOMER SUPPORT CHAT */}
      {effectiveTab === 'live-chat' && adminSupportChat && (
        <AdminLiveSupportPanel lang={lang} adminChat={adminSupportChat} />
      )}
    </div>
  );
};
