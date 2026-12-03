export interface AndroidPackageStatus {
  appId: string;
  appName: string;
  versionName: string;
  versionCode: number;
  minSdk: number;
  targetSdk: number;
  permissions: string[];
  hasAndroidProject: boolean;
  hasGithubWorkflow: boolean;
  syncedAssetsCount: number;
  bundleReady: boolean;
  bundleFilename: string;
  bundleDownloadUrl: string;
}

export const TAWSEELA_SHARED_PUBLIC_URL =
  'https://ais-pre-ul7wz2relhr3wsrowcgfsg-662723196578.europe-west2.run.app';

export const DEFAULT_ANDROID_PACKAGE_STATUS: AndroidPackageStatus = {
  appId: 'eg.tawseela.app',
  appName: 'توصيلة — Tawseela',
  versionName: '1.0.0',
  versionCode: 1,
  minSdk: 23,
  targetSdk: 35,
  permissions: [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ],
  hasAndroidProject: true,
  hasGithubWorkflow: true,
  syncedAssetsCount: 0,
  bundleReady: true,
  bundleFilename: 'tawseela-android-apk-project-v1.0.0.zip',
  bundleDownloadUrl: '/api/android/apk-project.zip',
};

export function sanitizeVersionTag(versionName: string): string {
  const cleaned = versionName.trim().replace(/[^0-9A-Za-z._-]/g, '');
  return cleaned || '1.0.0';
}

export function getAndroidBundleFilename(versionName = '1.0.0'): string {
  return `tawseela-android-apk-project-v${sanitizeVersionTag(versionName)}.zip`;
}

export function resolvePreferredAppUrl(currentOrigin: string, sharedUrl = TAWSEELA_SHARED_PUBLIC_URL): string {
  const trimmedCurrent = currentOrigin.trim().replace(/\/+$/, '');
  const trimmedShared = sharedUrl.trim().replace(/\/+$/, '');

  if (
    trimmedCurrent &&
    /^https:\/\//i.test(trimmedCurrent) &&
    !trimmedCurrent.includes('localhost') &&
    !trimmedCurrent.includes('127.0.0.1') &&
    !trimmedCurrent.includes('ais-dev-')
  ) {
    return trimmedCurrent;
  }
  if (trimmedShared && /^https:\/\//i.test(trimmedShared)) {
    return trimmedShared;
  }
  return trimmedCurrent;
}

export function buildPwaBuilderReportUrl(appUrl: string): string {
  const normalized = appUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(normalized)) {
    return 'https://www.pwabuilder.com/';
  }
  return `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(normalized)}`;
}

/**
 * Verifies that a downloaded binary buffer starts with the standard PKZIP local file header
 * (0x50 0x4B 0x03 0x04) and meets the minimum End-of-Central-Directory length (22 bytes),
 * preventing HTML fallback pages or JSON errors from ever being saved as a corrupted .zip file.
 */
export function isValidZipBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 22) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}
