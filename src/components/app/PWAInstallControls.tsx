import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall.ts';
import {
  buildPwaBuilderReportUrl,
  DEFAULT_ANDROID_PACKAGE_STATUS,
  isValidZipBytes,
  resolvePreferredAppUrl,
  type AndroidPackageStatus,
} from '../../utils/androidPackaging.ts';

interface PWAInstallButtonProps {
  lang: StudioLanguage;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [androidStatus, setAndroidStatus] = useState<AndroidPackageStatus>(
    DEFAULT_ANDROID_PACKAGE_STATUS
  );
  const [downloadingBundle, setDownloadingBundle] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  useEffect(() => {
    if (!showGuideModal) return;
    let active = true;
    fetch('/api/android/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AndroidPackageStatus | null) => {
        if (active && data && data.appId) {
          setAndroidStatus(data);
        }
      })
      .catch(() => {
        // Keep safe fallback defaults
      });
    return () => {
      active = false;
    };
  }, [showGuideModal]);

  if (isInstalled) {
    return null;
  }

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const preferredPublicUrl = resolvePreferredAppUrl(currentOrigin);
  const pwabuilderUrl = buildPwaBuilderReportUrl(preferredPublicUrl);

  const handleOpenModal = () => {
    setShowGuideModal(true);
  };

  const handleCopyAppUrl = async () => {
    if (!preferredPublicUrl) return;
    try {
      await navigator.clipboard.writeText(preferredPublicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleDownloadAndroidZip = async () => {
    if (downloadingBundle) return;
    setDownloadingBundle(true);
    setDownloadError(null);
    setDownloadSuccess(false);
    try {
      const separator = androidStatus.bundleDownloadUrl.includes('?') ? '&' : '?';
      const response = await fetch(`${androidStatus.bundleDownloadUrl}${separator}t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/zip, application/octet-stream' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!isValidZipBytes(bytes)) {
        throw new Error('INVALID_ZIP_SIGNATURE');
      }

      const blob = new Blob([bytes], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = androidStatus.bundleFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      setDownloadSuccess(true);
      window.setTimeout(() => setDownloadSuccess(false), 3500);
    } catch {
      setDownloadError(
        isAr
          ? 'تعذر التحقق من سلامة ملف ZIP. حدّث الصفحة وحاول مرة أخرى أو استخدم زر PWABuilder أدناه.'
          : 'Could not verify the ZIP archive integrity. Refresh the page and retry, or use PWABuilder below.'
      );
    } finally {
      setDownloadingBundle(false);
    }
  };

  const modalNode =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            dir={isAr ? 'rtl' : 'ltr'}
            aria-label={isAr ? 'تثبيت التطبيق على أندرويد واستخراج APK' : 'Install Android App & Export APK'}
            data-testid="pwa-install-guide-modal"
            className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#072F34] text-white px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="w-5 h-5 text-[#FFC014] shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold">
                      {isAr ? 'نسخة الأندرويد (APK) وتثبيت التطبيق' : 'Tawseela Android APK & Mobile Install'}
                    </h3>
                    <p className="text-xs text-[#8CF2F6]">
                      {isAr
                        ? 'مشروع Capacitor + Gradle أصلي جاهز للبناء والتصدير'
                        : 'Native Capacitor + Gradle project synced and ready for APK build'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="pwa-guide-close-btn"
                  onClick={() => setShowGuideModal(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 flex flex-col gap-3.5 text-xs leading-relaxed max-h-[80vh] overflow-y-auto">
                {/* Native Android Package Readiness Bar */}
                <div
                  data-testid="android-package-status-strip"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0E6B6D] shrink-0" />
                    <span className="font-bold text-slate-900">{androidStatus.appName}</span>
                    <span dir="ltr" className="font-mono-tabular text-slate-500">
                      {androidStatus.appId} · v{androidStatus.versionName}
                    </span>
                  </div>
                  <span className="font-semibold text-[#0E6B6D]">
                    {isAr
                      ? `${androidStatus.permissions.length} صلاحيات أندرويد · ${androidStatus.syncedAssetsCount} ملف مدمج`
                      : `${androidStatus.permissions.length} permissions · ${androidStatus.syncedAssetsCount} assets synced`}
                  </span>
                </div>

                {/* Option 1: Download Pre-Synced Native Android Project ZIP */}
                <div className="rounded-xl border border-[#0E6B6D]/25 bg-[#F2F8F7] p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#072F34] text-[13px]">
                        {isAr
                          ? '1. تحميل مشروع Android الجاهز لبناء APK (Capacitor + Gradle)'
                          : '1. Download Pre-Synced Android Project (Capacitor + Gradle)'}
                      </p>
                      <p className="text-slate-700 mt-1">
                        {isAr
                          ? 'يتضمن مجلد android/ بالكامل مع ملفات التطبيق المدمجة، أيقونات توصيلة، صلاحيات GPS والميكروفون، وسكربت build-apk.sh وملف GitHub Actions لبناء app-debug.apk تلقائياً.'
                          : 'Includes the full android/ Gradle project with synced web assets, Tawseela launcher icons, GPS & audio permissions, build-apk.sh, and GitHub Actions cloud APK workflow.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={downloadingBundle}
                      data-testid="download-android-project-btn"
                      onClick={() => void handleDownloadAndroidZip()}
                      className="min-h-[38px] px-4 rounded-xl bg-[#072F34] hover:bg-[#0B454C] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      {downloadSuccess ? (
                        <Check className="w-4 h-4 text-[#8CF2F6]" />
                      ) : (
                        <FolderArchive className="w-4 h-4 text-[#FFC014]" />
                      )}
                      <span>
                        {downloadingBundle
                          ? isAr
                            ? 'جاري تجهيز والتحقق من ZIP...'
                            : 'Packaging & verifying ZIP...'
                          : downloadSuccess
                          ? isAr
                            ? 'تم تحميل ملف ZIP سليم بنجاح'
                            : 'Verified ZIP Downloaded'
                          : isAr
                          ? 'تحميل مشروع Android (ZIP)'
                          : 'Download Android Project (ZIP)'}
                      </span>
                    </button>
                    <span dir="ltr" className="text-[11px] font-mono-tabular text-slate-600">
                      ./gradlew assembleDebug → app-debug.apk
                    </span>
                  </div>
                  {downloadError && (
                    <p role="alert" className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {downloadError}
                    </p>
                  )}
                </div>

                {/* Option 2: Instant Cloud Signed APK via PWABuilder */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col gap-2.5">
                  <p className="font-bold text-slate-900 text-[13px]">
                    {isAr
                      ? '2. استخراج ملف APK موقّع سحابياً خلال 30 ثانية (بدون Android Studio)'
                      : '2. Generate a Signed APK Online in 30 Seconds (PWABuilder)'}
                  </p>
                  <p className="text-slate-600">
                    {isAr
                      ? 'اضغط فتح PWABuilder أو انسخ رابط التطبيق العام أدناه لتوليد ملف app-release-signed.apk جاهز للتثبيت المباشر على هواتف أندرويد أو النشر على Google Play.'
                      : 'Open PWABuilder directly or copy your public app URL below to download a signed Android APK and Google Play AAB without local Android tooling.'}
                  </p>

                  {preferredPublicUrl && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <code
                        dir="ltr"
                        className="flex-1 min-w-[200px] px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono-tabular text-slate-700 truncate"
                      >
                        {preferredPublicUrl}
                      </code>
                      <button
                        type="button"
                        data-testid="copy-apk-url-btn"
                        onClick={handleCopyAppUrl}
                        className="min-h-[34px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedUrl ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy URL'}</span>
                      </button>
                      <a
                        href={pwabuilderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="open-pwabuilder-btn"
                        className="min-h-[34px] px-3 rounded-lg border border-[#0E6B6D]/40 bg-[#F2F8F7] hover:bg-[#E4F2F0] text-[#072F34] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                      >
                        <span>{isAr ? 'توليد APK عبر PWABuilder' : 'Open PWABuilder'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Option 3: Direct Mobile Install (PWA) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      {isIOS
                        ? isAr
                          ? '3. التثبيت المباشر على iPhone / iPad'
                          : '3. Install on iPhone / iPad (Safari)'
                        : isAr
                        ? '3. التثبيت الفوري على هاتف أندرويد (بدون تحميل APK)'
                        : '3. Instant Android Install (Chrome PWA)'}
                    </p>
                    {isInstallable && (
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="min-h-[32px] px-3 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5557] text-white text-xs font-bold"
                      >
                        {isAr ? 'تثبيت الآن' : 'Install Now'}
                      </button>
                    )}
                  </div>
                  <p className="text-slate-600">
                    {isIOS
                      ? isAr
                        ? 'اضغط زر المشاركة (Share) في Safari ثم اختر "إضافة إلى الشاشة الرئيسية".'
                        : 'Tap Share in Safari, then choose Add to Home Screen.'
                      : isAr
                      ? 'افتح الرابط في Chrome على أندرويد ثم اضغط القائمة (⋮) واختر "تثبيت التطبيق" ليعمل بملء الشاشة وأيقونة توصيلة.'
                      : 'Open the URL in Chrome on Android, tap the menu (⋮), and select Install App for a fullscreen native-like experience.'}
                  </p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={handleOpenModal}
        className="w-full min-h-[40px] px-3 rounded-xl bg-[#0D4A50] hover:bg-[#105A61] border border-[#26EEF7]/25 text-[#E8F8F8] text-xs font-bold flex items-center justify-between gap-2 transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#FFC014] shrink-0" />
          <span>{isAr ? 'تثبيت على الهاتف / APK' : 'Android APK / Install'}</span>
        </span>
        <Download className="w-3.5 h-3.5 text-[#8CF2F6] shrink-0" />
      </button>

      {modalNode}
    </>
  );
};

export const OfflineIndicator: React.FC<{ lang: StudioLanguage }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="pwa-offline-banner"
      className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم عرض البيانات المخزنة مؤقتاً.'
          : 'Offline Mode — Cached data is active.'}
      </span>
    </div>
  );
};
