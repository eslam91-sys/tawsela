import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Briefcase,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  FileDown,
  Globe,
  Home as HomeIcon,
  KeyRound,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Phone,
  Plus,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  Zap,
} from 'lucide-react';
import type {
  ActiveRide,
  GlobalAppControlConfig,
  PaymentMethodId,
  RideEstimate,
  RideHistoryItem,
  RideTier,
  StudioLanguage,
  SupportTicket,
  UserProfile,
} from '../../types/tawseela.ts';
import type { BroadcasterSafetyState } from '../../hooks/useSafetyAudio.ts';
import type { CustomerSupportChatApi } from '../../hooks/useSupportChat.ts';
import { LiveSupportChatPanel } from './LiveSupportChatPanel.tsx';
import { AiAssistantPanel } from './AiAssistantPanel.tsx';
import { CountryPhoneInput } from './CountryPhoneInput.tsx';
import { downloadRideInvoicePdf } from '../../utils/rideInvoicePdf.ts';
import { DEFAULT_PAGE_SIZE } from '../../utils/performance.ts';
import {
  formatCurrency,
  formatDistance,
  formatLocalDateTime,
  getMessages,
} from '../../i18n/index.ts';
import { WORLD_COUNTRIES } from '../../utils/countries.ts';
import type { PaymentGatewaySummaryDto } from '../../services/platformApi.ts';
import {
  formatCountdownClock,
  type LiveTripTelemetry,
} from '../../utils/routeSimulation.ts';
import {
  QUICK_PLACES,
  buildWaveformBars,
  formatAudioDuration,
  validateRideInputs,
  type LatLngPoint,
} from '../../utils/tawseela.ts';
import {
  CitySkylineScene,
  TawseelaCarSvg,
  TealMapGridSvg,
} from './TawseelaArtwork.tsx';
import { PlacesAutocompleteInput } from './PlacesAutocompleteInput.tsx';

/* ---------------- HOME HERO VIEW (Reference Image 3) ---------------- */

export const HomeHeroView: React.FC<{
  lang: StudioLanguage;
  profile: UserProfile;
  recentRide?: RideHistoryItem;
  onStartBooking: (presetPickup?: string, presetDest?: string) => void;
}> = ({ lang, profile, recentRide, onStartBooking }) => {
  const isAr = lang === 'ar';

  return (
    <div className="flex flex-col gap-5">
      {/* Hero Banner matching Reference Image 3 */}
      <div className="relative rounded-3xl overflow-hidden bg-[#06282D] text-white min-h-[340px] flex flex-col justify-between p-6 sm:p-8 shadow-lg">
        <div className="absolute inset-0 opacity-85 pointer-events-none">
          <CitySkylineScene showCars={false} className="w-full h-full object-cover" />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#052125] via-[#06282D]/60 to-[#052125]/80 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-md">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
            {isAr
              ? `أهلاً ${profile.name.split(' ')[0]}، إلى أين وجهتك؟`
              : `Hello ${profile.name.split(' ')[0]}, where are we heading?`}
          </h1>
          <p className="text-sm text-[#B8D4D5] mt-1.5">
            {isAr
              ? 'احجز مشوارك في ثوانٍ مع توصيلة بتسعير واضح وسائقين موثوقين.'
              : 'Book your ride in seconds with upfront fares and verified Tawseela captains.'}
          </p>
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4">
          <button
            type="button"
            onClick={() => onStartBooking()}
            className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#0E6B6D] hover:bg-[#138082] text-white font-bold text-base shadow-lg transition-transform active:scale-[0.98] whitespace-nowrap"
          >
            {isAr ? 'احجز رحلة' : 'Book a ride'}
          </button>

          <div className="w-48 sm:w-56 self-end sm:self-auto pointer-events-none">
            <TawseelaCarSvg className="w-full h-auto" />
          </div>
        </div>
      </div>

      {/* Saved Places & Quick Re-book */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() =>
            onStartBooking(
              isAr ? 'موقعي الحالي' : 'Current Location',
              profile.homeAddress
            )
          }
          className="text-start bg-white border border-[#DCE5E3] hover:border-[#0E6B6D] rounded-2xl p-4 flex items-center gap-3.5 transition-colors min-h-[68px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EEF6F5] text-[#0E6B6D] flex items-center justify-center shrink-0">
            <HomeIcon className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-[#072E33]">
              {isAr ? 'الذهاب للمنزل' : 'Go Home'}
            </span>
            <span className="block text-xs text-[#537377] truncate">
              {profile.homeAddress}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onStartBooking(profile.homeAddress, profile.workAddress)
          }
          className="text-start bg-white border border-[#DCE5E3] hover:border-[#0E6B6D] rounded-2xl p-4 flex items-center gap-3.5 transition-colors min-h-[68px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FFF4E5] text-[#F5820D] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-[#072E33]">
              {isAr ? 'الذهاب للعمل' : 'Go to Work'}
            </span>
            <span className="block text-xs text-[#537377] truncate">
              {profile.workAddress}
            </span>
          </span>
        </button>
      </div>

      {recentRide && (
        <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#537377]">
              {isAr ? 'آخر رحلة' : 'Last trip'} · {recentRide.timestamp}
            </p>
            <p className="text-sm font-bold text-[#072E33] truncate mt-0.5">
              {recentRide.pickup} → {recentRide.destination}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onStartBooking(recentRide.pickup, recentRide.destination)
            }
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EEF6F5] hover:bg-[#DFEFED] text-[#072E33] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#0E6B6D]" />
            <span>{isAr ? 'إعادة الحجز' : 'Book again'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

/* ---------------- NEW RIDE BOOKING VIEW (Reference Image 4) ---------------- */

export const NewRideView: React.FC<{
  lang: StudioLanguage;
  pickup: string;
  destination: string;
  tier: RideTier;
  paymentMethod: PaymentMethodId;
  estimate: RideEstimate;
  activeCountryCode?: string;
  locationBiasCenter?: LatLngPoint | null;
  availableGateways?: PaymentGatewaySummaryDto[];
  pickMode?: 'pickup' | 'destination' | null;
  hasMapsApiKey?: boolean;
  globalControl?: GlobalAppControlConfig;
  promoCodeInput?: string;
  promoDiscountAmount?: number;
  appliedPromoCode?: string | null;
  onChangeCountryCode?: (countryCode: string) => void;
  onChangePromoCode?: (val: string) => void;
  onChangePickup: (val: string) => void;
  onChangeDestination: (val: string) => void;
  onSelectPickupPlace?: (val: string, coords?: LatLngPoint, countryCode?: string) => void;
  onSelectDestinationPlace?: (val: string, coords?: LatLngPoint, countryCode?: string) => void;
  onTogglePickMode?: (target: 'pickup' | 'destination') => void;
  onSwapLocations: () => void;
  onChangeTier: (tier: RideTier) => void;
  onChangePayment: (method: PaymentMethodId) => void;
  onConfirmRide: () => void;
}> = ({
  lang,
  pickup,
  destination,
  tier,
  paymentMethod,
  estimate,
  activeCountryCode = 'GLOBAL',
  locationBiasCenter = null,
  availableGateways = [],
  pickMode = null,
  hasMapsApiKey = false,
  globalControl,
  promoCodeInput = '',
  promoDiscountAmount = 0,
  appliedPromoCode = null,
  onChangeCountryCode,
  onChangePromoCode,
  onChangePickup,
  onChangeDestination,
  onSelectPickupPlace,
  onSelectDestinationPlace,
  onTogglePickMode,
  onSwapLocations,
  onChangeTier,
  onChangePayment,
  onConfirmRide,
}) => {
  const [pickupErr, setPickupErr] = useState<string | undefined>();
  const [destErr, setDestErr] = useState<string | undefined>();
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmLockRef = useRef(false);
  const isAr = lang === 'ar';
  const enabledTiers = globalControl?.enabledTiers ?? {
    standard: true,
    comfort: true,
    flash: true,
  };
  const enabledPayments = globalControl?.enabledPayments ?? {
    card: true,
    wallet: true,
    cash: true,
  };
  const surgeMultiplier = globalControl?.surgeMultiplier ?? 1;

  useEffect(() => {
    return () => {
      confirmLockRef.current = false;
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmLockRef.current || isConfirming) return;
    const res = validateRideInputs(pickup, destination, lang);
    setPickupErr(res.pickupError);
    setDestErr(res.destinationError);
    if (res.valid) {
      // Rule 5 (Idempotency & Double-Tap Protection): lock CTA immediately on tap
      confirmLockRef.current = true;
      setIsConfirming(true);
      onConfirmRide();
      window.setTimeout(() => {
        confirmLockRef.current = false;
        setIsConfirming(false);
      }, 900);
    }
  };

  const places = QUICK_PLACES[lang];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="relative rounded-3xl overflow-hidden bg-[#0B3F45] text-white shadow-xl p-6 sm:p-7 flex flex-col gap-5"
    >
      {/* Teal Map Grid Backdrop matching Image 4 */}
      <div className="absolute inset-0 opacity-85 pointer-events-none">
        <TealMapGridSvg />
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F2EFE2] tracking-tight">
          {isAr ? 'رحلة جديدة' : 'New Ride'}
        </h1>
        <div className="flex items-center gap-2">
          {onChangeCountryCode && (
            <label className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl bg-[#072F34]/90 border border-[#165960] text-xs font-semibold text-[#D6E6E5]">
              <Globe className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
              <select
                aria-label={isAr ? 'الدولة والعملة' : 'Service country & currency'}
                data-testid="booking-country-select"
                value={activeCountryCode}
                onChange={(e) => onChangeCountryCode(e.target.value)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none max-w-[140px]"
              >
                <option value="GLOBAL" className="bg-[#072F34]">
                  {isAr ? 'عالمي (USD)' : 'Global (USD)'}
                </option>
                {WORLD_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#072F34]">
                    {c.flag} {isAr ? c.nameAr : c.nameEn} ({c.currency})
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            onClick={onSwapLocations}
            aria-label={isAr ? 'تبديل نقطتي الانطلاق والوجهة' : 'Swap pickup and destination'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#072F34]/90 hover:bg-[#0E6B6D] text-[#B8D4D5] hover:text-white flex items-center justify-center transition-colors"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pickup & Destination Inputs */}
      <div className="relative z-20 flex flex-col gap-3">
        <div>
          <label
            htmlFor="booking-pickup"
            className="block text-xs font-medium text-[#B8D4D5] mb-1"
          >
            {isAr ? 'نقطة الانطلاق' : 'Pickup location'}
          </label>
          {hasMapsApiKey ? (
            <PlacesAutocompleteInput
              id="booking-pickup"
              lang={lang}
              value={pickup}
              placeholder={getMessages(lang).maps.pickupPlaceholder}
              hasError={Boolean(pickupErr)}
              icon={<MapPin className="w-4 h-4 text-[#1CB5AE] shrink-0" />}
              showGpsButton={true}
              locationBiasCenter={locationBiasCenter}
              isPickingOnMap={pickMode === 'pickup'}
              onTogglePickOnMap={
                onTogglePickMode ? () => onTogglePickMode('pickup') : undefined
              }
              onChangeText={(val) => {
                setPickupErr(undefined);
                onChangePickup(val);
              }}
              onSelectPlace={(address, coords, countryCode) => {
                setPickupErr(undefined);
                if (onSelectPickupPlace) {
                  onSelectPickupPlace(address, coords, countryCode);
                } else {
                  onChangePickup(address);
                }
              }}
            />
          ) : (
            <div
              className={`flex items-center gap-2.5 px-4 min-h-[50px] rounded-2xl bg-[#072F34] border transition-colors ${
                pickupErr ? 'border-red-400' : 'border-[#165960] focus-within:border-[#F5820D]'
              }`}
            >
              <MapPin className="w-4 h-4 text-[#1CB5AE] shrink-0" />
              <input
                id="booking-pickup"
                type="text"
                value={pickup}
                onChange={(e) => {
                  setPickupErr(undefined);
                  onChangePickup(e.target.value);
                }}
                placeholder={isAr ? 'أدخل موقع الانطلاق' : 'Enter pickup location'}
                className="w-full bg-transparent text-sm font-medium text-[#F2F6F4] placeholder:text-[#7DA4A7] focus:outline-none"
              />
            </div>
          )}
          {pickupErr && (
            <p className="mt-1 text-xs font-semibold text-[#FDE047]">{pickupErr}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="booking-destination"
            className="block text-xs font-medium text-[#B8D4D5] mb-1"
          >
            {isAr ? 'وجهة الوصول' : 'Destination'}
          </label>
          {hasMapsApiKey ? (
            <PlacesAutocompleteInput
              id="booking-destination"
              lang={lang}
              value={destination}
              placeholder={getMessages(lang).maps.destinationPlaceholder}
              hasError={Boolean(destErr)}
              icon={<Navigation className="w-4 h-4 text-[#F5820D] shrink-0" />}
              locationBiasCenter={locationBiasCenter}
              isPickingOnMap={pickMode === 'destination'}
              onTogglePickOnMap={
                onTogglePickMode ? () => onTogglePickMode('destination') : undefined
              }
              onChangeText={(val) => {
                setDestErr(undefined);
                onChangeDestination(val);
              }}
              onSelectPlace={(address, coords, countryCode) => {
                setDestErr(undefined);
                if (onSelectDestinationPlace) {
                  onSelectDestinationPlace(address, coords, countryCode);
                } else {
                  onChangeDestination(address);
                }
              }}
            />
          ) : (
            <div
              className={`flex items-center gap-2.5 px-4 min-h-[50px] rounded-2xl bg-[#072F34] border transition-colors ${
                destErr ? 'border-red-400' : 'border-[#165960] focus-within:border-[#F5820D]'
              }`}
            >
              <Navigation className="w-4 h-4 text-[#F5820D] shrink-0" />
              <input
                id="booking-destination"
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestErr(undefined);
                  onChangeDestination(e.target.value);
                }}
                placeholder={isAr ? 'أدخل الوجهة' : 'Enter destination'}
                className="w-full bg-transparent text-sm font-medium text-[#F2F6F4] placeholder:text-[#7DA4A7] focus:outline-none"
              />
            </div>
          )}
          {destErr && (
            <p className="mt-1 text-xs font-semibold text-[#FDE047]">{destErr}</p>
          )}
        </div>

        {/* Quick landmark destination choices */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {places.map((place) => (
            <button
              key={place.label}
              type="button"
              onClick={() => {
                setDestErr(undefined);
                onChangeDestination(place.address);
              }}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[#072F34]/85 hover:bg-[#0E6B6D] text-xs font-medium text-[#D6E6E5] transition-colors whitespace-nowrap"
            >
              {place.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Tier Selection */}
      <div className="relative z-10 grid grid-cols-3 gap-2.5">
        {(
          [
            {
              id: 'standard' as const,
              name: isAr ? 'اقتصادي' : 'Standard',
              eta: isAr ? '5 د' : '5m',
            },
            {
              id: 'comfort' as const,
              name: isAr ? 'مريح' : 'Comfort',
              eta: isAr ? '4 د' : '4m',
            },
            {
              id: 'flash' as const,
              name: isAr ? 'فلاش ⚡' : 'Flash ⚡',
              eta: isAr ? '2 د' : '2m',
            },
          ] as const
        ).map((item) => {
          const isEnabled = enabledTiers[item.id];
          const active = tier === item.id && isEnabled;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!isEnabled}
              onClick={() => isEnabled && onChangeTier(item.id)}
              className={`min-h-[60px] px-3 py-2.5 rounded-2xl border text-start transition-colors flex flex-col justify-between ${
                !isEnabled
                  ? 'bg-[#072F34]/40 border-[#12454B] text-[#5D8386] opacity-60 cursor-not-allowed'
                  : active
                  ? 'bg-[#0E6B6D] border-[#FBBF24] text-white'
                  : 'bg-[#072F34]/90 border-[#165960] text-[#CBE0E0] hover:border-[#248A92]'
              }`}
            >
              <span className="text-xs font-bold flex items-center justify-between gap-1">
                <span>{item.name}</span>
                {item.id === 'flash' && isEnabled && (
                  <Zap className="w-3.5 h-3.5 text-[#FBBF24]" />
                )}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#9DC5C7]">
                {isEnabled ? item.eta : isAr ? 'موقوف' : 'Paused'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Promo Code Input */}
      {onChangePromoCode && (
        <div className="relative z-10 flex items-center justify-between gap-3 bg-[#072F34]/85 rounded-2xl px-4 py-2.5 border border-[#165960]">
          <input
            type="text"
            aria-label={isAr ? 'كود الخصم' : 'Promo code'}
            value={promoCodeInput}
            onChange={(e) => onChangePromoCode(e.target.value.toUpperCase())}
            placeholder={isAr ? 'لديك كود خصم؟ (مثال: TAWSEELA20)' : 'Promo code? (e.g. TAWSEELA20)'}
            className="flex-1 min-w-0 bg-transparent text-xs font-mono-tabular uppercase text-[#F2F6F4] placeholder:text-[#7DA4A7] focus:outline-none"
          />
          {appliedPromoCode && promoDiscountAmount > 0 ? (
            <span className="text-[11px] font-bold font-mono-tabular text-[#5EEAD4] whitespace-nowrap">
              {appliedPromoCode} (-{promoDiscountAmount} {estimate.currency})
            </span>
          ) : promoCodeInput.trim().length > 0 ? (
            <span className="text-[11px] text-[#FDE047] whitespace-nowrap">
              {isAr ? 'كود غير فعّال' : 'Invalid code'}
            </span>
          ) : null}
        </div>
      )}

      {/* Fare Estimate + Car + Payment */}
      <div className="relative z-10 flex flex-col gap-2.5 bg-[#072F34]/95 rounded-2xl px-4 py-3 border border-[#165960]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#9DC5C7] flex items-center gap-2">
              <span>{getMessages(lang).pricing.estimatedFare}</span>
              {surgeMultiplier > 1 && (
                <span className="text-[11px] font-mono-tabular font-bold text-[#FBBF24]">
                  ×{surgeMultiplier.toFixed(1)}
                </span>
              )}
            </p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span
                data-testid="booking-fare-formatted"
                className="text-xl font-extrabold font-mono-tabular text-[#F5820D]"
              >
                {formatCurrency(estimate.fareAmount, estimate.currency, lang)}
              </span>
              <span className="text-xs font-mono-tabular text-[#B8D4D5]">
                {formatDistance(estimate.distanceKm, estimate.distanceUnit ?? 'km', lang)} · {estimate.durationMinutes}m
              </span>
            </div>
          </div>

          <select
            aria-label={isAr ? 'طريقة الدفع' : 'Payment method'}
            value={paymentMethod}
            onChange={(e) => onChangePayment(e.target.value as PaymentMethodId)}
            className="min-h-[40px] px-3 rounded-xl bg-[#0B3F45] border border-[#1B6B73] text-xs font-semibold text-white focus:outline-none"
          >
            {enabledPayments.card && (
              <option value="card">{isAr ? 'Stripe / بطاقة دولية' : 'Stripe / Card'}</option>
            )}
            {enabledPayments.wallet && (
              <option value="wallet">{isAr ? 'محفظة توصيلة' : 'Wallet'}</option>
            )}
            {enabledPayments.cash && (
              <option value="cash">{isAr ? 'نقداً' : 'Cash'}</option>
            )}
          </select>
        </div>

        {availableGateways.length > 0 && (
          <div className="pt-2 border-t border-[#124A50] flex flex-wrap items-center gap-1.5 text-[11px] text-[#9DC5C7]">
            <span className="font-semibold text-[#5EEAD4]">
              {isAr ? 'البوابات المتاحة:' : 'Gateways:'}
            </span>
            {availableGateways.map((gw) => (
              <span
                key={gw.id}
                className="px-2 py-0.5 rounded-md bg-[#0B3F45] border border-[#1A5E66] text-[#DCECEB]"
              >
                {isAr ? gw.displayNameAr : gw.displayNameEn}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Orange Car + Confirm CTA matching Image 4 */}
      <div className="relative z-10 flex flex-col gap-3">
        <div className="w-52 mx-auto -my-1 pointer-events-none">
          <TawseelaCarSvg className="w-full h-auto" />
        </div>

        <button
          type="submit"
          data-testid="confirm-ride-btn"
          disabled={isConfirming}
          aria-busy={isConfirming}
          className="w-full min-h-[54px] rounded-2xl bg-[#0E6B6D] hover:bg-[#138082] text-white font-bold text-lg shadow-lg transition-transform active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed"
        >
          {isConfirming
            ? isAr
              ? 'جاري تأكيد الرحلة...'
              : 'Confirming Ride...'
            : isAr
            ? 'تأكيد الرحلة'
            : 'Confirm'}
        </button>
      </div>
    </form>
  );
};

/* ---------------- LIVE ACTIVE RIDE TRACKING VIEW ---------------- */

export const ActiveRideView: React.FC<{
  lang: StudioLanguage;
  ride: ActiveRide;
  riderName?: string;
  liveTelemetry?: LiveTripTelemetry | null;
  safetyAudio: BroadcasterSafetyState;
  onToggleAudioMute: () => void;
  onRetryMicrophone: () => void;
  onTriggerSos: () => void;
  onAdvanceStage: () => void;
  onVerifyPin?: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onRateAndFinish: (rating: number) => void;
  onCancelRide: () => void;
}> = ({
  lang,
  ride,
  riderName,
  liveTelemetry,
  safetyAudio,
  onToggleAudioMute,
  onRetryMicrophone,
  onTriggerSos,
  onAdvanceStage,
  onVerifyPin,
  onRateAndFinish,
  onCancelRide,
}) => {
  const [selectedStars, setSelectedStars] = useState(5);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'advance' | 'cancel' | 'rate' | 'pin' | null>(null);
  const actionLockRef = useRef(false);
  const isAr = lang === 'ar';

  const runGuardedAction = (
    action: 'advance' | 'cancel' | 'rate',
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
  const audioBars = buildWaveformBars(
    safetyAudio.muted ? 0 : safetyAudio.audioLevel,
    12
  );

  const syncedTelemetry =
    liveTelemetry && liveTelemetry.stage === ride.stage ? liveTelemetry : null;
  const arrivingMinutes = syncedTelemetry
    ? syncedTelemetry.remainingMinutes
    : ride.estimate.etaMinutes;
  const tripRemainingMinutes = syncedTelemetry
    ? syncedTelemetry.remainingMinutes
    : ride.estimate.durationMinutes;
  const liveClockLabel = syncedTelemetry
    ? formatCountdownClock(syncedTelemetry.remainingSeconds)
    : null;
  const displayedDistanceKm =
    ride.stage === 'arrived' || ride.stage === 'completed'
      ? 0
      : syncedTelemetry
      ? syncedTelemetry.remainingDistanceKm
      : ride.estimate.distanceKm;

  const stageLabel: Record<ActiveRide['stage'], { title: string; sub: string }> = {
    matching: {
      title: isAr ? 'تم إيجاد كابتن قريب منك' : 'Captain matched nearby',
      sub: isAr
        ? `${ride.driverName} جاهز للانطلاق نحوك`
        : `${ride.driverName} is heading to your pickup point`,
    },
    arriving: {
      title: isAr
        ? `في الطريق إليك · يصل خلال ${Math.max(1, arrivingMinutes)} د`
        : `Driver en route · arriving in ${Math.max(1, arrivingMinutes)} min`,
      sub: liveClockLabel
        ? isAr
          ? `الوقت المتبقي ${liveClockLabel} · المسافة ${displayedDistanceKm.toFixed(1)} كم`
          : `ETA ${liveClockLabel} · ${displayedDistanceKm.toFixed(1)} km away`
        : `${ride.vehicleModel} · ${ride.vehiclePlate}`,
    },
    arrived: {
      title: isAr ? 'وصل السائق إلى موقعك' : 'Driver has arrived',
      sub: isAr
        ? `${ride.driverName} ينتظرك الآن عند نقطة الانطلاق (${ride.vehiclePlate})`
        : `${ride.driverName} is waiting at pickup (${ride.vehiclePlate})`,
    },
    'in-progress': {
      title: isAr ? 'جاري التوصيل إلى الوجهة' : 'On trip to destination',
      sub: liveClockLabel
        ? isAr
          ? `الوقت المتبقي ${liveClockLabel} (~${Math.max(1, tripRemainingMinutes)} د) · ${displayedDistanceKm.toFixed(1)} كم`
          : `Remaining ${liveClockLabel} (~${Math.max(1, tripRemainingMinutes)} min) · ${displayedDistanceKm.toFixed(1)} km`
        : isAr
        ? `الوقت المتبقي ~ ${ride.estimate.durationMinutes} دقيقة`
        : `Estimated arrival in ~${ride.estimate.durationMinutes} min`,
    },
    completed: {
      title: isAr ? 'وصلت بالسلامة!' : 'You have arrived!',
      sub: isAr
        ? 'قيّم رحلتك لإضافتها إلى سجل الرحلات'
        : 'Rate your ride to save the receipt',
    },
  };

  const info = stageLabel[ride.stage];
  const stageOrder = ['matching', 'arriving', 'arrived', 'in-progress', 'completed'] as const;

  return (
    <div
      data-testid="active-ride-card"
      data-stage={ride.stage}
      className="bg-white border border-[#DCE5E3] rounded-3xl p-6 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr ? 'متابعة الرحلة المباشرة' : 'Live Trip Status'}
          </p>
          <h1
            data-testid="active-ride-status-title"
            className="text-xl sm:text-2xl font-extrabold text-[#072E33] mt-1"
          >
            {info.title}
          </h1>
          <p
            data-testid="active-ride-status-sub"
            className="text-sm text-[#537377] mt-0.5 tabular-nums"
          >
            {info.sub}
          </p>
        </div>

        <div className="text-end shrink-0">
          <span className="text-xl font-extrabold font-mono-tabular text-[#F5820D]">
            {formatCurrency(ride.estimate.fareAmount, ride.estimate.currency, lang)}
          </span>
          <p
            data-testid="active-ride-distance"
            className="text-xs font-mono-tabular text-[#537377]"
          >
            {formatDistance(displayedDistanceKm, ride.estimate.distanceUnit ?? 'km', lang)}
          </p>
        </div>
      </div>

      {/* Stage Stepper */}
      <div className="grid grid-cols-5 gap-2" aria-label="Trip progress">
        {stageOrder.map((st, idx) => {
          const currentIdx = stageOrder.indexOf(ride.stage);
          const done = idx <= currentIdx;
          return (
            <div
              key={st}
              className={`h-2 rounded-full transition-colors ${
                done
                  ? ride.stage === 'arrived' && st === 'arrived'
                    ? 'bg-emerald-500'
                    : 'bg-[#F5820D]'
                  : 'bg-[#E5ECEA]'
              }`}
            />
          );
        })}
      </div>

      {/* Captain & Route Card */}
      <div className="bg-[#F6F9F8] border border-[#E2ECEA] rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#072E33] text-white flex items-center justify-center font-bold shrink-0">
              {ride.driverName.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#072E33] truncate">
                {ride.driverName} · {ride.driverRating} ★
              </p>
              <p className="text-xs text-[#537377] truncate">
                {ride.vehicleModel} · {ride.vehiclePlate}
              </p>
            </div>
          </div>

          <a
            href="tel:+18005550199"
            className="min-h-[40px] px-3 rounded-xl border border-[#DCE5E3] bg-white text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5 hover:border-[#0E6B6D] shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[#0E6B6D]" />
            <span>{isAr ? 'اتصال' : 'Call'}</span>
          </a>
        </div>

        <div className="pt-3 border-t border-[#E2ECEA] text-xs space-y-1.5">
          <div className="flex items-center gap-2 text-[#072E33]">
            <MapPin className="w-3.5 h-3.5 text-[#0E6B6D] shrink-0" />
            <span className="truncate font-medium">{ride.pickup}</span>
          </div>
          <div className="flex items-center gap-2 text-[#476467]">
            <Navigation className="w-3.5 h-3.5 text-[#F5820D] shrink-0" />
            <span className="truncate">{ride.destination}</span>
          </div>
        </div>
      </div>

      {/* 4-Digit Ride Verification PIN Security Badge & Gate */}
      {ride.pinCode && (ride.stage === 'matching' || ride.stage === 'arriving' || ride.stage === 'arrived') && (
        <div
          data-testid="ride-pin-card"
          className="rounded-2xl bg-[#FFF8EB] border border-[#F5C97B] p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#072E33] text-[#FBBF24] flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#072E33]">
                  {isAr ? 'رمز التحقق الآمن لبدء الرحلة (PIN)' : 'Ride Verification PIN'}
                </p>
                <p className="text-[11px] text-[#6B5430]">
                  {isAr
                    ? 'شارك هذا الرمز مع الكابتن عند الركوب لتفعيل بدء الرحلة'
                    : 'Share this 4-digit PIN with your captain upon boarding'}
                </p>
              </div>
            </div>
            <span
              data-testid="ride-pin-value"
              className="px-3.5 py-1.5 rounded-xl bg-[#072E33] text-[#FBBF24] font-mono-tabular font-extrabold text-lg tracking-[0.25em] shrink-0"
              dir="ltr"
            >
              {ride.pinCode}
            </span>
          </div>

          {ride.stage === 'arrived' && !ride.pinVerified && onVerifyPin && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-[#F2DAA8]">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                data-testid="ride-pin-input"
                value={pinInput}
                onChange={(e) => {
                  setPinError(null);
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
                placeholder={isAr ? `أدخل رمز PIN (${ride.pinCode})` : `Enter PIN (${ride.pinCode})`}
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white border border-[#DFC086] text-sm font-mono-tabular font-bold text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
                dir="ltr"
              />
              <button
                type="button"
                data-testid="ride-pin-verify-btn"
                disabled={pendingAction !== null}
                onClick={() => {
                  const candidate = pinInput.trim() || ride.pinCode || '';
                  setPendingAction('pin');
                  void onVerifyPin(candidate).then((res) => {
                    if (!res.ok) {
                      setPinError(
                        res.error ||
                          (isAr ? 'رمز التحقق غير صحيح.' : 'Invalid verification PIN.')
                      );
                    } else {
                      setPinError(null);
                      setPinInput('');
                    }
                    setPendingAction(null);
                  });
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0E6B6D] text-white text-xs font-bold whitespace-nowrap disabled:opacity-60"
              >
                {isAr ? 'تأكيد الرمز وبدء الرحلة' : 'Verify PIN & Start'}
              </button>
            </div>
          )}
          {pinError && (
            <p className="text-xs font-semibold text-red-700" role="alert">
              {pinError}
            </p>
          )}
        </div>
      )}

      {/* Pre-trip safety audio notice before ride starts */}
      {(ride.stage === 'arriving' || ride.stage === 'arrived') && (
        <div
          className={`px-4 py-3 rounded-2xl border flex items-center gap-2.5 text-xs ${
            ride.stage === 'arrived'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-[#F2F8F7] border-[#D4E6E4] text-[#2E5458]'
          }`}
        >
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              ride.stage === 'arrived' ? 'text-emerald-600' : 'text-[#0E6B6D]'
            }`}
          />
          <span>
            {ride.stage === 'arrived'
              ? isAr
                ? 'توقفت السيارة عند نقطة الانطلاق. اضغط "بدء الرحلة" فور الركوب للانطلاق نحو الوجهة.'
                : 'Vehicle is stopped at your pickup point. Tap "Start Trip" once onboard to head to your destination.'
              : isAr
              ? 'سيبدأ البث الصوتي المباشر لمركز المتابعة والأمان تلقائياً فور بدء الرحلة لحماية الراكب والكابتن.'
              : 'Live safety audio streaming to Admin Operations activates automatically once the trip begins.'}
          </span>
        </div>
      )}

      {/* Live Safety Audio Shield (Auto-active during in-progress trips) */}
      {ride.stage === 'in-progress' && (
        <div
          data-testid="safety-audio-shield"
          data-alert={safetyAudio.alertLevel}
          className={`rounded-2xl border p-4 flex flex-col gap-3.5 ${
            safetyAudio.alertLevel === 'sos'
              ? 'bg-[#FFF5F5] border-[#DC2626]'
              : 'bg-[#F3F9F8] border-[#C9E1DE]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  safetyAudio.alertLevel === 'sos'
                    ? 'bg-[#FDE2E2] text-[#DC2626]'
                    : 'bg-[#E1F1EF] text-[#0E6B6D]'
                }`}
              >
                {safetyAudio.alertLevel === 'sos' ? (
                  <ShieldAlert className="w-4.5 h-4.5" />
                ) : (
                  <Radio className="w-4.5 h-4.5" />
                )}
              </div>

              <div className="min-w-0">
                <p
                  className={`text-sm font-bold ${
                    safetyAudio.alertLevel === 'sos'
                      ? 'text-[#B91C1C]'
                      : 'text-[#072E33]'
                  }`}
                >
                  {safetyAudio.alertLevel === 'sos'
                    ? isAr
                      ? 'بلاغ طوارئ SOS نشط — البث المباشر مرفوع للإدارة'
                      : 'SOS Emergency Active — Escalated to Admin'
                    : isAr
                    ? 'البث الصوتي المباشر للأمان مفعّل للإدارة'
                    : 'Live Safety Audio Stream Active'}
                </p>
                <p className="text-xs text-[#4C6B6F] mt-0.5">
                  {safetyAudio.micStatus === 'live'
                    ? isAr
                      ? 'يتم بث صوت الرحلة مباشرة لمركز المتابعة لضمان أمان الراكب والكابتن.'
                      : 'Trip audio is streaming live to Operations for rider & captain safety.'
                    : safetyAudio.micStatus === 'muted'
                    ? isAr
                      ? 'الميكروفون مكتوم مؤقتاً — قناة المتابعة لا تزال متصلة.'
                      : 'Microphone muted — safety monitoring channel stays connected.'
                    : safetyAudio.micStatus === 'requesting'
                    ? isAr
                      ? 'جاري طلب إذن الميكروفون لبدء البث الصوتي...'
                      : 'Requesting microphone permission to stream audio...'
                    : isAr
                    ? 'قناة المتابعة متصلة — فعّل إذن الميكروفون لبث الصوت المباشر.'
                    : 'Safety channel connected — enable microphone access to stream live audio.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div
                aria-label={isAr ? 'مؤشر مستوى الصوت' : 'Audio level indicator'}
                className="h-8 px-2.5 rounded-lg bg-white/80 border border-[#D4E4E2] flex items-center gap-1 py-1.5"
              >
                {audioBars.map((h, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      safetyAudio.alertLevel === 'sos'
                        ? 'bg-[#DC2626]'
                        : safetyAudio.micStatus === 'live'
                        ? 'bg-[#0E6B6D]'
                        : 'bg-[#9EBAB6]'
                    }`}
                    style={{ height: `${Math.max(22, h)}%` }}
                  />
                ))}
              </div>
              <span className="text-xs font-mono-tabular font-bold text-[#072E33]">
                {formatAudioDuration(safetyAudio.elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Transparent Admin Listener Presence */}
          {safetyAudio.listenerCount > 0 && (
            <div className="pt-2.5 border-t border-[#D3E5E2] text-xs font-semibold text-[#0E6B6D] flex items-center justify-between gap-2">
              <span>
                {isAr
                  ? 'مركز المتابعة والأمان يستمع الآن للبث المباشر لحمايتك.'
                  : 'Safety Operations supervisor is listening live now.'}
              </span>
              <span className="font-mono-tabular text-[#072E33] shrink-0">
                {safetyAudio.listenerCount} {isAr ? 'مشرف' : 'active'}
              </span>
            </div>
          )}

          {/* Last real-time message from Admin */}
          {safetyAudio.lastAdminMessage && (
            <div
              className={`pt-2.5 border-t text-xs flex items-start justify-between gap-2 ${
                safetyAudio.lastAdminMessage.severity === 'warning'
                  ? 'border-[#F3D9B1] text-[#92400E]'
                  : 'border-[#D3E5E2] text-[#072E33]'
              }`}
            >
              <span className="font-medium leading-relaxed">
                {safetyAudio.lastAdminMessage.text}
              </span>
              <span className="font-mono-tabular text-[11px] text-[#648185] shrink-0">
                {safetyAudio.lastAdminMessage.timestamp}
              </span>
            </div>
          )}

          {/* Safety Audio Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {safetyAudio.micStatus === 'permission-denied' ||
            safetyAudio.micStatus === 'unsupported' ? (
              <button
                type="button"
                onClick={onRetryMicrophone}
                className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#C6DCD9] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Mic className="w-3.5 h-3.5 text-[#0E6B6D]" />
                <span>
                  {isAr ? 'تفعيل الميكروفون' : 'Enable Microphone'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleAudioMute}
                className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#C6DCD9] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {safetyAudio.muted ? (
                  <>
                    <Mic className="w-3.5 h-3.5 text-[#0E6B6D]" />
                    <span>{isAr ? 'إلغاء كتم الصوت' : 'Unmute Mic'}</span>
                  </>
                ) : (
                  <>
                    <MicOff className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>{isAr ? 'كتم الميكروفون' : 'Mute Mic'}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onTriggerSos}
              disabled={safetyAudio.alertLevel === 'sos'}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                safetyAudio.alertLevel === 'sos'
                  ? 'bg-[#DC2626]/90 text-white cursor-default'
                  : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {safetyAudio.alertLevel === 'sos'
                  ? isAr
                    ? 'تم إرسال بلاغ SOS'
                    : 'SOS Alert Active'
                  : isAr
                  ? 'بلاغ طوارئ SOS'
                  : 'Emergency SOS'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive Trip Actions */}
      {ride.stage !== 'completed' ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="active-ride-advance-btn"
            disabled={pendingAction !== null}
            onClick={() => runGuardedAction('advance', onAdvanceStage)}
            className="flex-1 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0E6B6D] hover:bg-[#127D7F] text-white font-bold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {ride.stage === 'matching'
              ? isAr
                ? 'تأكيد تحرك الكابتن'
                : 'Start Captain Approach'
              : ride.stage === 'arriving'
              ? isAr
                ? 'تأكيد وصول السائق للموقع'
                : 'Mark Driver Arrived'
              : ride.stage === 'arrived'
              ? isAr
                ? 'بدء الرحلة'
                : 'Start Trip'
              : isAr
              ? 'إنهاء الرحلة عند الوصول'
              : 'Complete Trip'}
          </button>

          <button
            type="button"
            data-testid="active-ride-cancel-btn"
            disabled={pendingAction !== null}
            onClick={() => runGuardedAction('cancel', onCancelRide)}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#DCE5E3] hover:border-red-300 hover:bg-red-50 text-sm font-semibold text-[#537377] hover:text-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pt-2">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                disabled={pendingAction === 'rate'}
                onClick={() => setSelectedStars(star)}
                aria-label={`${star} stars`}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#FFF4E5] disabled:opacity-60"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= selectedStars
                      ? 'fill-[#F5820D] text-[#F5820D]'
                      : 'text-[#C5D3D1]'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="active-ride-invoice-btn"
              onClick={() => downloadRideInvoicePdf({ ...ride, userRating: selectedStars }, lang, riderName)}
              className="w-full min-h-[50px] px-4 rounded-2xl border border-[#C6DCD9] bg-[#F3F9F8] hover:bg-[#E5F2F0] text-[#072E33] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FileDown className="w-4 h-4 text-[#0E6B6D]" />
              <span>{isAr ? 'تحميل الفاتورة PDF' : 'Download PDF Invoice'}</span>
            </button>

            <button
              type="button"
              data-testid="active-ride-rate-btn"
              disabled={pendingAction === 'rate'}
              onClick={() => runGuardedAction('rate', () => onRateAndFinish(selectedStars))}
              className="w-full min-h-[50px] rounded-2xl bg-[#072E33] hover:bg-[#0D464D] text-white font-bold text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {pendingAction === 'rate'
                ? isAr
                  ? 'جاري حفظ التقييم...'
                  : 'Saving Rating...'
                : isAr
                ? 'حفظ التقييم وإنهاء'
                : 'Submit Rating & Finish'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- PROFILE VIEW ---------------- */

export const ProfileView: React.FC<{
  lang: StudioLanguage;
  profile: UserProfile;
  completedCount: number;
  onSaveProfile: (patch: Partial<UserProfile>) => void;
}> = ({ lang, profile, completedCount, onSaveProfile }) => {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    profile.emergencyContactPhone ?? ''
  );
  const [homeAddress, setHomeAddress] = useState(profile.homeAddress);
  const [workAddress, setWorkAddress] = useState(profile.workAddress);
  const [saved, setSaved] = useState(false);
  const isAr = lang === 'ar';
  const msgs = getMessages(lang);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile({
      name: name.trim(),
      phone: phone.trim(),
      emergencyContactPhone: emergencyContactPhone.trim(),
      homeAddress: homeAddress.trim(),
      workAddress: workAddress.trim(),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-[#DCE5E3] rounded-3xl p-6 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[#F5820D] text-[#072E33] flex items-center justify-center font-extrabold text-lg">
            {profile.name.slice(0, 1)}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#072E33]">
              {isAr ? 'الملف الشخصي' : 'Profile'}
            </h1>
            <p className="text-xs text-[#537377] font-mono-tabular">
              {completedCount} {isAr ? 'رحلة مكتملة' : 'completed rides'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="prof-name"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {isAr ? 'الاسم الكامل' : 'Full Name'}
          </label>
          <input
            id="prof-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
          />
        </div>
        <div>
          <label
            htmlFor="prof-phone"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {msgs.auth.mobileLabel}
          </label>
          <CountryPhoneInput
            id="prof-phone"
            testId="profile-phone-picker"
            lang={lang}
            value={phone}
            defaultCountryCode={profile.countryCode || 'US'}
            onChange={(e164) => setPhone(e164)}
          />
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="prof-emergency-phone"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {msgs.auth.emergencyContactLabel}
          </label>
          <CountryPhoneInput
            id="prof-emergency-phone"
            testId="profile-emergency-phone-picker"
            lang={lang}
            value={emergencyContactPhone}
            defaultCountryCode={profile.countryCode || 'US'}
            onChange={(e164) => setEmergencyContactPhone(e164)}
          />
          <p className="text-[11px] text-[#537377] mt-1">
            {msgs.auth.emergencyContactHint}
          </p>
        </div>
        <div>
          <label
            htmlFor="prof-home"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {isAr ? 'عنوان المنزل' : 'Home Address'}
          </label>
          <input
            id="prof-home"
            type="text"
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
          />
        </div>
        <div>
          <label
            htmlFor="prof-work"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {isAr ? 'عنوان العمل' : 'Work Address'}
          </label>
          <input
            id="prof-work"
            type="text"
            value={workAddress}
            onChange={(e) => setWorkAddress(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-semibold text-[#0E6B6D]">
          {saved ? (isAr ? 'تم حفظ التعديلات ✓' : 'Changes saved ✓') : ''}
        </span>
        <button
          type="submit"
          className="min-h-[44px] px-6 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold"
        >
          {isAr ? 'حفظ البيانات' : 'Save Profile'}
        </button>
      </div>
    </form>
  );
};

/* ---------------- PAYMENT VIEW ---------------- */

export const PaymentView: React.FC<{
  lang: StudioLanguage;
  profile: UserProfile;
  onSelectPayment: (method: PaymentMethodId) => void;
  onTopUpWallet: (amount: number) => void;
}> = ({ lang, profile, onSelectPayment, onTopUpWallet }) => {
  const isAr = lang === 'ar';

  const methods: Array<{
    id: PaymentMethodId;
    title: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'card',
      title: isAr ? 'بطاقة فيزا •••• 4821' : 'Visa Card •••• 4821',
      sub: isAr ? 'خصم تلقائي عند انتهاء الرحلة' : 'Auto-charged at trip completion',
      icon: CreditCard,
    },
    {
      id: 'wallet',
      title: isAr ? 'محفظة توصيلة' : 'Tawseela Wallet',
      sub: `${profile.walletBalance} ${isAr ? 'ج.م رصيد متاح' : 'EGP available'}`,
      icon: Wallet,
    },
    {
      id: 'cash',
      title: isAr ? 'الدفع نقداً' : 'Cash',
      sub: isAr ? 'ادفع للكابتن مباشرة عند الوصول' : 'Pay your captain directly on arrival',
      icon: Car,
    },
  ];

  return (
    <div className="bg-white border border-[#DCE5E3] rounded-3xl p-6 flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#072E33]">
          {isAr ? 'الدفع والمحفظة' : 'Payment & Wallet'}
        </h1>
        <p className="text-sm text-[#537377] mt-1">
          {isAr
            ? 'اختر وسيلة الدفع الافتراضية أو اشحن رصيد محفظة توصيلة.'
            : 'Choose your default payment method or top up your Tawseela wallet.'}
        </p>
      </div>

      <div className="bg-[#072E33] text-white rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#9DC5C7]">
            {isAr ? 'رصيد محفظة توصيلة' : 'Tawseela Wallet Balance'}
          </p>
          <p className="text-3xl font-extrabold font-mono-tabular text-[#FBBF24] mt-1">
            {profile.walletBalance} {isAr ? 'ج.م' : 'EGP'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[100, 250].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onTopUpWallet(amt)}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0E6B6D] hover:bg-[#138082] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">{amt}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {methods.map((m) => {
          const Icon = m.icon;
          const active = profile.preferredPayment === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectPayment(m.id)}
              className={`min-h-[64px] px-4 py-3 rounded-2xl border text-start flex items-center justify-between gap-3 transition-colors ${
                active
                  ? 'bg-[#EEF6F5] border-[#0E6B6D]'
                  : 'bg-white border-[#DCE5E3] hover:border-[#9EB7B5]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#072E33] text-[#FBBF24]'
                      : 'bg-[#F4F8F7] text-[#476467]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#072E33]">{m.title}</p>
                  <p className="text-xs text-[#537377]">{m.sub}</p>
                </div>
              </div>
              {active && <CheckCircle2 className="w-5 h-5 text-[#0E6B6D] shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- RIDE HISTORY VIEW ---------------- */

export const RideHistoryView: React.FC<{
  lang: StudioLanguage;
  history: RideHistoryItem[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onRebook: (pickup: string, destination: string) => void;
}> = ({ lang, history, isLoading = false, error = null, onRetry, onRebook }) => {
  const isAr = lang === 'ar';
  const [visibleLimit, setVisibleLimit] = useState(DEFAULT_PAGE_SIZE);
  const visibleHistory = history.slice(0, visibleLimit);
  const hasMore = visibleLimit < history.length;

  return (
    <div
      data-testid="ride-history-view"
      className="bg-white border border-[#DCE5E3] rounded-3xl p-6 flex flex-col gap-4"
    >
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-extrabold text-[#072E33]">
          {isAr ? 'سجل الرحلات' : 'Ride History'}
        </h1>
        <span className="text-xs font-mono-tabular font-semibold text-[#0E6B6D]">
          {history.length} {isAr ? 'رحلات' : 'trips'}
        </span>
      </div>

      {isLoading ? (
        /* Layout-matched Skeleton state (Rule 5) */
        <div className="flex flex-col gap-3" aria-busy="true" data-testid="ride-history-skeleton">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="border border-[#E4ECEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse"
            >
              <div className="space-y-2 flex-1">
                <div className="h-3 w-40 bg-slate-200 rounded" />
                <div className="h-4 w-64 max-w-full bg-slate-200 rounded" />
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="h-4 w-16 bg-slate-200 rounded" />
                <div className="h-9 w-24 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        /* Error state with Retry (Rule 5) */
        <div
          role="alert"
          data-testid="ride-history-error"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center space-y-3"
        >
          <p className="text-sm font-bold text-red-800">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
            </button>
          )}
        </div>
      ) : history.length === 0 ? (
        /* Empty state (Rule 5) */
        <div
          data-testid="ride-history-empty"
          className="rounded-2xl bg-[#F8FAF9] border border-[#E4ECEA] py-10 px-4 text-center space-y-1.5"
        >
          <Clock className="w-6 h-6 text-[#7B9598] mx-auto" />
          <p className="text-sm font-semibold text-[#072E33]">
            {isAr ? 'لا توجد رحلات مسجلة بعد.' : 'No trips recorded yet.'}
          </p>
          <p className="text-xs text-[#537377]">
            {isAr
              ? 'ستظهر رحلاتك المكتملة والملغاة هنا فور إتمام أول حجز.'
              : 'Your completed and cancelled trips will appear here after your first booking.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {visibleHistory.map((item) => (
              <article
                key={item.id}
                className="border border-[#E4ECEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#537377]">
                    <Clock className="w-3.5 h-3.5 text-[#0E6B6D]" />
                    <span>
                      {item.createdAtUtc
                        ? formatLocalDateTime(item.createdAtUtc, lang)
                        : item.timestamp}
                    </span>
                    <span>·</span>
                    <span>{item.driverName}</span>
                    {item.rating && (
                      <>
                        <span>·</span>
                        <span className="text-[#F5820D] font-semibold">
                          {item.rating} ★
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#072E33] truncate">
                    {item.pickup} → {item.destination}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="text-sm font-extrabold font-mono-tabular text-[#072E33]">
                    {item.status === 'cancelled'
                      ? isAr
                        ? 'ملغاة'
                        : 'Cancelled'
                      : formatCurrency(item.fareAmount, item.currency, lang)}
                  </span>
                  {item.status === 'completed' && (
                    <button
                      type="button"
                      data-testid={`history-invoice-btn-${item.id}`}
                      onClick={() => downloadRideInvoicePdf(item, lang, item.riderName)}
                      className="min-h-[38px] px-3 rounded-xl border border-[#D4E0DE] bg-white hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#0E6B6D]" />
                      <span>{isAr ? 'فاتورة PDF' : 'PDF'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRebook(item.pickup, item.destination)}
                    className="min-h-[38px] px-3 rounded-xl bg-[#EEF6F5] hover:bg-[#DFEFED] text-xs font-semibold text-[#072E33] whitespace-nowrap"
                  >
                    {isAr ? 'إعادة الحجز' : 'Re-book'}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {hasMore && (
            <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#EBF0EF]">
              <span className="text-xs font-mono-tabular text-[#537377]">
                {isAr
                  ? `عرض ${visibleHistory.length} من أصل ${history.length}`
                  : `Showing ${visibleHistory.length} of ${history.length}`}
              </span>
              <button
                type="button"
                data-testid="ride-history-load-more"
                onClick={() => setVisibleLimit((prev) => prev + DEFAULT_PAGE_SIZE)}
                className="min-h-[38px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-bold transition-colors"
              >
                {isAr ? `عرض ${DEFAULT_PAGE_SIZE} رحلات إضافية` : `Load ${DEFAULT_PAGE_SIZE} more`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

/* ---------------- SUPPORT VIEW ---------------- */

export const SupportView: React.FC<{
  lang: StudioLanguage;
  tickets: SupportTicket[];
  supportChat?: CustomerSupportChatApi;
  supportPhone?: string;
  userRole?: string;
  activeRideId?: string;
  onSubmitTicket: (topic: string, message: string) => void;
}> = ({ lang, tickets, supportChat, supportPhone, userRole, activeRideId, onSubmitTicket }) => {
  const [activeMode, setActiveMode] = useState<'chat' | 'ai' | 'tickets'>(
    supportChat ? 'chat' : 'ai'
  );
  const [topic, setTopic] = useState(lang === 'ar' ? 'استفسار عن رحلة' : 'Trip issue');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const isAr = lang === 'ar';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError(
        isAr ? 'يرجى كتابة تفاصيل الطلب (5 أحرف على الأقل)' : 'Please describe your issue (at least 5 characters)'
      );
      return;
    }
    setError(null);
    onSubmitTicket(topic, message.trim());
    setMessage('');
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={isAr ? 'قنوات الدعم والمساعدة' : 'Support Channels'}
        className="bg-white border border-[#DCE5E3] rounded-2xl p-1.5 grid grid-cols-3 gap-1.5"
      >
        {supportChat && (
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'chat'}
            data-testid="support-tab-live-chat"
            onClick={() => setActiveMode('chat')}
            className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeMode === 'chat'
                ? 'bg-[#072E33] text-white'
                : 'text-[#476467] hover:bg-[#F2F6F5]'
            }`}
          >
            <span>{isAr ? 'الشات المباشر' : 'Live Chat'}</span>
            {supportChat.unreadCount > 0 && (
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#F5820D] text-[#072E33] text-xs font-extrabold font-mono-tabular flex items-center justify-center">
                {supportChat.unreadCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'ai'}
          data-testid="support-tab-ai-assistant"
          onClick={() => setActiveMode('ai')}
          className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
            activeMode === 'ai'
              ? 'bg-[#072E33] text-[#FBBF24]'
              : 'text-[#476467] hover:bg-[#F2F6F5]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'المساعد الذكي' : 'AI Assistant'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'tickets'}
          data-testid="support-tab-tickets"
          onClick={() => setActiveMode('tickets')}
          className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            activeMode === 'tickets'
              ? 'bg-[#072E33] text-white'
              : 'text-[#476467] hover:bg-[#F2F6F5]'
          }`}
        >
          {isAr ? `تذاكر الدعم (${tickets.length})` : `Tickets (${tickets.length})`}
        </button>
      </div>

      {activeMode === 'chat' && supportChat ? (
        <LiveSupportChatPanel
          lang={lang}
          chat={supportChat}
          supportPhone={supportPhone}
        />
      ) : activeMode === 'ai' ? (
        <AiAssistantPanel
          lang={lang}
          userRole={userRole}
          activeRideId={activeRideId}
        />
      ) : (
        <div className="bg-white border border-[#DCE5E3] rounded-3xl p-6 flex flex-col gap-5">
          <div>
            <h1 className="text-xl font-extrabold text-[#072E33]">
              {isAr ? 'الدعم والمساعدة' : 'Tawseela Support'}
            </h1>
            <p className="text-sm text-[#537377] mt-1">
              {isAr
                ? 'أرسل استفسارك وسيتواصل معك فريق دعم توصيلة فوراً.'
                : 'Send us a note and our support team will respond promptly.'}
            </p>
          </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label
            htmlFor="sup-topic"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {isAr ? 'الموضوع' : 'Topic'}
          </label>
          <select
            id="sup-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33]"
          >
            <option value={isAr ? 'استفسار عن رحلة' : 'Trip issue'}>
              {isAr ? 'استفسار عن رحلة' : 'Trip issue'}
            </option>
            <option value={isAr ? 'مفقودات داخل السيارة' : 'Lost item'}>
              {isAr ? 'مفقودات داخل السيارة' : 'Lost item'}
            </option>
            <option value={isAr ? 'الدفع والمحفظة' : 'Payment & wallet'}>
              {isAr ? 'الدفع والمحفظة' : 'Payment & wallet'}
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="sup-msg"
            className="block text-xs font-semibold text-[#476467] mb-1.5"
          >
            {isAr ? 'الرسالة' : 'Message'}
          </label>
          <textarea
            id="sup-msg"
            rows={3}
            value={message}
            onChange={(e) => {
              setError(null);
              setMessage(e.target.value);
            }}
            placeholder={
              isAr ? 'اشرح لنا كيف يمكننا مساعدتك...' : 'Tell us how we can help...'
            }
            className="w-full p-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
          />
          {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
        </div>

        <button
          type="submit"
          className="self-start min-h-[44px] px-6 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold"
        >
          {isAr ? 'إرسال الطلب' : 'Send Request'}
        </button>
      </form>

      {tickets.length > 0 && (
        <div className="pt-4 border-t border-[#E8EEED] space-y-2">
          <p className="text-xs font-semibold text-[#476467]">
            {isAr ? 'الطلبات المرسلة' : 'Recent tickets'}
          </p>
          {tickets.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-xl bg-[#F6F9F8] border border-[#E2ECEA] text-xs"
            >
              <div className="flex items-center justify-between font-semibold text-[#072E33]">
                <span>{t.topic}</span>
                <span className="text-[#537377]">{t.createdAt}</span>
              </div>
              <p className="text-[#476467] mt-1">{t.message}</p>
            </div>
          ))}
        </div>
      )}
        </div>
      )}
    </div>
  );
};
