import React from 'react';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Clock,
  Navigation,
  Radio,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  StudioLanguage,
  ToastNotification,
  ToastVariant,
} from '../../types/tawseela.ts';

interface ToastContainerProps {
  toasts: ToastNotification[];
  lang: StudioLanguage;
  showTrackAction?: boolean;
  onTrackRide?: () => void;
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    surface: string;
    iconWrap: string;
    iconColor: string;
    titleColor: string;
  }
> = {
  info: {
    surface: 'bg-white border-[#CBE0DD]',
    iconWrap: 'bg-[#EAF5F4]',
    iconColor: 'text-[#0E6B6D]',
    titleColor: 'text-[#072E33]',
  },
  warning: {
    surface: 'bg-white border-[#F3D9B1]',
    iconWrap: 'bg-[#FEF4E6]',
    iconColor: 'text-[#D97706]',
    titleColor: 'text-[#072E33]',
  },
  success: {
    surface: 'bg-white border-[#C4E4D0]',
    iconWrap: 'bg-[#ECF8F1]',
    iconColor: 'text-[#16A34A]',
    titleColor: 'text-[#072E33]',
  },
  error: {
    surface: 'bg-white border-[#F2C6C6]',
    iconWrap: 'bg-[#FDEEEE]',
    iconColor: 'text-[#DC2626]',
    titleColor: 'text-[#072E33]',
  },
};

function renderToastIcon(toast: ToastNotification, className: string) {
  if (toast.rideStage === 'audio-live') return <Radio className={className} />;
  if (toast.rideStage === 'sos') return <ShieldAlert className={className} />;
  if (toast.rideStage === 'admin-checkin') return <Radio className={className} />;
  if (toast.rideStage === 'matching') return <Clock className={className} />;
  if (toast.rideStage === 'arriving') return <Car className={className} />;
  if (toast.rideStage === 'arrived') return <CheckCircle2 className={className} />;
  if (toast.rideStage === 'in-progress') return <Navigation className={className} />;
  if (toast.variant === 'success') return <CheckCircle2 className={className} />;
  if (toast.variant === 'error') return <AlertCircle className={className} />;
  return <Car className={className} />;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  lang,
  showTrackAction = false,
  onTrackRide,
  onDismiss,
}) => {
  const isAr = lang === 'ar';

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label={isAr ? 'إشعارات حالة الرحلة' : 'Ride status notifications'}
      data-testid="toast-container"
      className="fixed top-16 inset-x-3 lg:top-auto lg:bottom-6 lg:inset-x-auto lg:end-6 z-50 flex flex-col gap-2.5 lg:w-[380px] lg:max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const styles = VARIANT_STYLES[toast.variant];
        const isUrgent = toast.variant === 'error';
        const canTrack =
          showTrackAction &&
          onTrackRide &&
          (toast.rideStage === 'matching' ||
            toast.rideStage === 'arriving' ||
            toast.rideStage === 'arrived' ||
            toast.rideStage === 'in-progress' ||
            toast.rideStage === 'updated');

        return (
          <div
            key={toast.id}
            role={isUrgent ? 'alert' : 'status'}
            aria-live={isUrgent ? 'assertive' : 'polite'}
            data-testid="ride-toast"
            data-stage={toast.rideStage ?? 'general'}
            className={`tawseela-toast-enter pointer-events-auto rounded-2xl border p-4 shadow-lg shadow-[#072E33]/8 ${styles.surface}`}
          >
            <div className="flex items-start gap-3">
              <div
                aria-hidden="true"
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${styles.iconWrap}`}
              >
                {renderToastIcon(toast, `w-4.5 h-4.5 ${styles.iconColor}`)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p
                    className={`text-sm font-bold leading-snug ${styles.titleColor}`}
                  >
                    {toast.title}
                  </p>
                  <span className="text-[11px] text-[#6E8B8F] font-mono-tabular whitespace-nowrap shrink-0">
                    {toast.timestamp}
                  </span>
                </div>

                <p className="text-xs text-[#4C6A6E] leading-relaxed mt-1">
                  {toast.description}
                </p>

                {canTrack && (
                  <button
                    type="button"
                    onClick={() => {
                      onTrackRide();
                      onDismiss(toast.id);
                    }}
                    className="mt-2 text-xs font-bold text-[#0E6B6D] hover:text-[#072E33] transition-colors inline-flex items-center gap-1"
                  >
                    {isAr ? 'متابعة الرحلة الآن' : 'Track live ride'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label={
                  isAr
                    ? `إغلاق إشعار ${toast.title}`
                    : `Dismiss ${toast.title} notification`
                }
                className="min-w-[32px] min-h-[32px] -m-1 rounded-lg flex items-center justify-center text-[#6E8B8F] hover:text-[#072E33] hover:bg-[#F1F5F4] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
