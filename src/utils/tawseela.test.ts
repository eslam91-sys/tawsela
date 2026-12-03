import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPANY_PDF_PAGE_HEIGHT_PX,
  COMPANY_PDF_PAGE_WIDTH_PX,
  buildCompanyPdfContentModel,
  buildCompanyPdfFilename,
  buildCompanyPdfMetadata,
  getCompanyPdfBrandPalette,
  wrapCanvasTextLines,
} from './companyProfilePdf.ts';
import {
  DEFAULT_ANDROID_PACKAGE_STATUS,
  TAWSEELA_SHARED_PUBLIC_URL,
  buildPwaBuilderReportUrl,
  getAndroidBundleFilename,
  isValidZipBytes,
  resolvePreferredAppUrl,
  sanitizeVersionTag,
} from './androidPackaging.ts';
import {
  DEFAULT_PRICING_CONFIG,
  INITIAL_CAPTAINS,
  INITIAL_RIDE_HISTORY,
  INITIAL_RIDERS,
  INITIAL_SUPPORT_TICKETS,
  computeRiderRatings,
  rateRiderForCompletedRide,
  addDirectRiderTripRating,
  mergeFirestoreRiders,
  calculateRideEstimate,
  validateRideInputs,
  validateCaptainInput,
  createActiveRide,
  advanceRideStage,
  applyWalletRidePayment,
  topUpWalletBalance,
  buildHistoryEntryFromActiveRide,
  computeAdminMetrics,
  updateCaptainRecord,
  deleteCaptainRecord,
  validateRideHistoryPatch,
  updateRideHistoryItem,
  deleteRideHistoryItem,
  validateTicketInput,
  updateSupportTicket,
  deleteSupportTicket,
  calculateFareFromMetrics,
  interpolateRoutePoint,
  isMapsQuotaError,
  isMapsBillingOrAuthError,
  isConfiguredMapsApiKey,
  normalizePhoneNumber,
  validateEmailAuthInput,
  validatePhoneAuthInput,
  validateOtpCode,
  sanitizeUserAccountFields,
  mapFirebaseAuthError,
  computeDashboardAnalytics,
  filterDashboardRides,
  buildDashboardCsv,
  buildRideStatusToast,
  enqueueToast,
  dismissToast,
  formatAudioDuration,
  computeNormalizedAudioLevel,
  buildWaveformBars,
  upsertSafetySession,
  removeSafetySession,
  DEFAULT_VEHICLE_MARKER_CONFIG,
  getVehicleCategoryForTier,
  resolveVehicleMarkerStyle,
  getCaptainVehicleCategory,
  sanitizeVehicleMarkerConfig,
  DEFAULT_COMPANY_INFO,
  DEFAULT_GLOBAL_APP_CONTROL,
  INITIAL_ADMIN_DEPARTMENTS,
  INITIAL_PROMO_CODES,
  INITIAL_SYSADMIN_FOLLOWUPS,
  ADMIN_MODULE_CATALOG,
  ADMIN_PERMISSION_CATALOG,
  ALL_ADMIN_PERMISSIONS,
  addCompanyBranch,
  buildCompanyProfileTextSummary,
  buildSystemMonitorSnapshot,
  buildSystemMonitorCsv,
  removeCompanyBranch,
  sanitizeCompanyInfo,
  updateCompanyBranch,
  validateCompanyBranchInput,
  validateCompanyInfo,
  validateSysAdminFollowUpInput,
  createSysAdminFollowUp,
  cycleSysAdminFollowUpStatus,
  deleteSysAdminFollowUp,
  deriveDefaultDepartmentPermissions,
  getDepartmentPermissions,
  toggleDepartmentPermission,
  toggleDepartmentModule,
  applyDepartmentAccessPreset,
  validateDepartmentInput,
  createAdminDepartment,
  updateAdminDepartment,
  deleteAdminDepartment,
  toggleAdminDepartmentStatus,
  addTaskToDepartment,
  toggleDepartmentTask,
  deleteDepartmentTask,
  sanitizeGlobalAppControl,
  applyPromoDiscount,
  applySurgeToEstimate,
  appendAdminAuditEntry,
  buildCaptainLeaderboard,
  buildLeaderboardCsv,
} from './tawseela.ts';

test('calculateRideEstimate honors custom pricing rules', () => {
  const baseEst = calculateRideEstimate(
    'Tahrir Square',
    'Cairo Airport',
    'standard',
    'en',
    DEFAULT_PRICING_CONFIG
  );
  const higherEst = calculateRideEstimate(
    'Tahrir Square',
    'Cairo Airport',
    'standard',
    'en',
    { ...DEFAULT_PRICING_CONFIG, baseFare: 45, perKmRate: 10 }
  );
  assert.ok(higherEst.fareAmount > baseEst.fareAmount);
});

test('validateRideInputs catches empty or identical pickup and destination', () => {
  const emptyRes = validateRideInputs('', '', 'en');
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.pickupError);
  assert.ok(emptyRes.destinationError);

  const sameRes = validateRideInputs('Maadi', 'maadi', 'ar');
  assert.equal(sameRes.valid, false);

  const okRes = validateRideInputs('Zamalek', 'New Cairo', 'en');
  assert.equal(okRes.valid, true);
});

test('validateCaptainInput rejects missing fields and accepts complete captain', () => {
  assert.equal(validateCaptainInput('', 'Elantra', 'ABC 123', 'en').valid, false);
  assert.equal(validateCaptainInput('Ali', '', 'ABC 123', 'en').valid, false);
  assert.equal(validateCaptainInput('Ali', 'Elantra', '1', 'en').valid, false);
  assert.equal(validateCaptainInput('Ali Hassan', 'Hyundai Elantra', 'س ط ن 1029', 'ar').valid, true);
});

test('createActiveRide skips suspended captains and advances lifecycle', () => {
  const onlyOneActive = INITIAL_CAPTAINS.map((c, idx) => ({
    ...c,
    status: idx === 0 ? ('active' as const) : ('suspended' as const),
  }));
  const ride = createActiveRide(
    'Maadi',
    'Zamalek',
    'flash',
    'wallet',
    'en',
    DEFAULT_PRICING_CONFIG,
    onlyOneActive
  );
  assert.equal(ride.driverName, onlyOneActive[0].nameEn);
  assert.equal(advanceRideStage(ride.stage), 'arriving');
  assert.equal(advanceRideStage('arriving'), 'arrived');
  assert.equal(advanceRideStage('arrived'), 'in-progress');
  assert.equal(advanceRideStage('in-progress'), 'completed');
});

test('wallet payment and topUpWalletBalance update balance safely', () => {
  assert.equal(applyWalletRidePayment(350, 120, 'wallet'), 230);
  assert.equal(applyWalletRidePayment(50, 120, 'wallet'), 0);
  assert.equal(topUpWalletBalance(230, 100), 330);
});

test('computeAdminMetrics aggregates completed revenue, active captains, and open tickets', () => {
  const activeRide = createActiveRide('Zamalek', 'Cairo Airport', 'comfort', 'card', 'en');
  const metrics = computeAdminMetrics(
    INITIAL_RIDE_HISTORY,
    INITIAL_CAPTAINS,
    INITIAL_SUPPORT_TICKETS,
    activeRide
  );
  assert.equal(metrics.totalRides, INITIAL_RIDE_HISTORY.length + 1);
  assert.equal(metrics.completedRides, 2);
  assert.equal(metrics.totalRevenue, 196);
  assert.equal(metrics.activeCaptains, 3);
  assert.equal(metrics.openTickets, 1);

  const entry = buildHistoryEntryFromActiveRide(activeRide, 'en', 'completed', 5);
  assert.equal(entry.status, 'completed');
});

test('admin CRUD helpers update and delete captains, rides, and support tickets', () => {
  const updatedCaps = updateCaptainRecord(INITIAL_CAPTAINS, 'cap-1', {
    name: 'كريم المنصوري المعدل',
    vehicle: 'تويوتا كامري · أبيض',
    plate: 'أ ب ج 9999',
    rating: 4.98,
    completedTrips: 400,
    status: 'suspended',
  });
  assert.equal(updatedCaps[0].nameAr, 'كريم المنصوري المعدل');
  assert.equal(updatedCaps[0].status, 'suspended');
  assert.equal(updatedCaps[0].completedTrips, 400);

  const afterDelCap = deleteCaptainRecord(updatedCaps, 'cap-1');
  assert.equal(afterDelCap.length, INITIAL_CAPTAINS.length - 1);
  assert.equal(afterDelCap.some((c) => c.id === 'cap-1'), false);

  assert.equal(validateRideHistoryPatch('', 'B', 'Driver', 50, 'en').valid, false);
  assert.equal(validateRideHistoryPatch('A1', 'B1', 'Driver', -10, 'en').valid, false);
  assert.equal(validateRideHistoryPatch('Maadi', 'Zamalek', 'Karim', 95, 'en').valid, true);

  const updatedHistory = updateRideHistoryItem(INITIAL_RIDE_HISTORY, 'ride-101', {
    pickup: 'الزمالك',
    destination: 'التجمع الخامس',
    driverName: 'كريم',
    fareAmount: 150,
    distanceKm: 18.2,
    tier: 'flash',
    status: 'completed',
  });
  assert.equal(updatedHistory[0].fareAmount, 150);
  assert.equal(updatedHistory[0].pickup, 'الزمالك');
  assert.equal(deleteRideHistoryItem(updatedHistory, 'ride-101').length, INITIAL_RIDE_HISTORY.length - 1);

  assert.equal(validateTicketInput('', 'msg', 'en').valid, false);
  assert.equal(validateTicketInput('Billing', 'ok', 'en').valid, false);
  const updatedTickets = updateSupportTicket(INITIAL_SUPPORT_TICKETS, 'tkt-201', {
    topic: 'تعديل أجرة الرحلة',
    message: 'تم رد الفرق لمحفظة العميل.',
    userName: 'سارة محمود',
    status: 'resolved',
  });
  assert.equal(updatedTickets[0].status, 'resolved');
  assert.equal(deleteSupportTicket(updatedTickets, 'tkt-201').length, INITIAL_SUPPORT_TICKETS.length - 1);
});

test('Google Maps route metrics fare, polyline interpolation, and quota detection work accurately', () => {
  const est = calculateFareFromMetrics(10, 22, 'comfort', 'ar', DEFAULT_PRICING_CONFIG);
  assert.equal(est.distanceKm, 10);
  assert.equal(est.durationMinutes, 22);
  assert.equal(est.currency, 'ج.م');
  assert.equal(est.fareAmount, Math.round((18 + 10 * 6.2) * 1.32));

  const path = [
    { lat: 30.0444, lng: 31.2357 },
    { lat: 30.08, lng: 31.32 },
    { lat: 30.1219, lng: 31.4056 },
  ];
  const arriving = interpolateRoutePoint(path, 'arriving');
  const completed = interpolateRoutePoint(path, 'completed');
  assert.ok(arriving && arriving.lat > 30.0444 && arriving.lat < 30.1219);
  assert.deepEqual(completed, path[2]);
  assert.equal(interpolateRoutePoint([], 'matching'), null);

  assert.equal(isMapsQuotaError(new Error('RESOURCE_EXHAUSTED: 429')), true);
  assert.equal(isMapsQuotaError('OVER_QUERY_LIMIT'), true);
  assert.equal(isMapsQuotaError(new Error('No route found')), false);
});

test('isConfiguredMapsApiKey rejects empty or placeholder keys and accepts real keys', () => {
  assert.equal(isConfiguredMapsApiKey(undefined), false);
  assert.equal(isConfiguredMapsApiKey(''), false);
  assert.equal(isConfiguredMapsApiKey('MY_GOOGLE_MAPS_API_KEY'), false);
  assert.equal(isConfiguredMapsApiKey('YOUR_API_KEY'), false);
  assert.equal(isConfiguredMapsApiKey('key with spaces'), false);
  assert.equal(isConfiguredMapsApiKey('AIzaSyD-exampleRealKeyValue1234567890'), true);
});

test('phone normalization and auth validators enforce Rider vs Captain requirements', () => {
  assert.equal(normalizePhoneNumber('0100 123 4567'), '+201001234567');
  assert.equal(normalizePhoneNumber('00201112223334'), '+201112223334');
  assert.equal(normalizePhoneNumber('+201223334445'), '+201223334445');

  // Captain registration requires vehicle model & license plate
  const missingVehicle = validateEmailAuthInput(
    {
      mode: 'register',
      name: 'كريم محمد',
      email: 'karim@example.com',
      password: 'secret123',
      phone: '01001234567',
      role: 'captain',
      vehicleModel: '',
      vehiclePlate: '',
    },
    'ar'
  );
  assert.equal(missingVehicle.valid, false);

  const validCaptain = validateEmailAuthInput(
    {
      mode: 'register',
      name: 'كريم محمد',
      email: 'karim@example.com',
      password: 'secret123',
      phone: '01001234567',
      role: 'captain',
      vehicleModel: 'هيونداي إلنترا',
      vehiclePlate: 'س ط ن 4821',
    },
    'ar'
  );
  assert.equal(validCaptain.valid, true);

  const validRiderPhone = validatePhoneAuthInput(
    {
      mode: 'register',
      name: 'سارة علي',
      phone: '01001234567',
      role: 'rider',
      vehicleModel: '',
      vehiclePlate: '',
    },
    'ar'
  );
  assert.equal(validRiderPhone.valid, true);
  assert.equal(validRiderPhone.normalizedPhone, '+201001234567');

  assert.equal(validateOtpCode('12345', 'en').valid, false);
  assert.equal(validateOtpCode('123456', 'en').valid, true);

  const sanitized = sanitizeUserAccountFields({
    name: 'A'.repeat(120),
    email: 'test@example.com',
    phone: '+201001234567',
    role: 'captain',
    authProvider: 'google',
    vehicleModel: 'Toyota Corolla',
    vehiclePlate: 'ABC 123',
  });
  assert.equal(sanitized.name.length, 80);
  assert.equal(sanitized.role, 'captain');

  const mappedErr = mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }, 'ar');
  assert.equal(mappedErr.needsConsoleEnable, 'email');

  const popupErr = mapFirebaseAuthError({ code: 'auth/popup-blocked' }, 'ar');
  assert.equal(popupErr.code, 'auth/popup-blocked');
  assert.match(popupErr.message, /Pop-ups|المنبثقة/);

  const domainErr = mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'ar');
  assert.equal(domainErr.code, 'auth/unauthorized-domain');
  assert.match(domainErr.message, /Authorized domains/);

  const recaptchaErr = mapFirebaseAuthError(
    new Error('reCAPTCHA has already been rendered in this element'),
    'ar'
  );
  assert.equal(recaptchaErr.code, 'auth/captcha-check-failed');
  assert.equal(recaptchaErr.needsConsoleEnable, 'phone');

  const firestoreErr = mapFirebaseAuthError(
    new Error(JSON.stringify({ error: 'Missing or insufficient permissions (permission-denied)' })),
    'ar'
  );
  assert.equal(firestoreErr.code, 'firestore/permission-denied');

  const unknownCodeErr = mapFirebaseAuthError({ code: 'auth/custom-future-code' }, 'ar');
  assert.match(unknownCodeErr.message, /auth\/custom-future-code/);
});

test('dashboard analytics, ride filtering, and CSV export compute accurate metrics', () => {
  const today = computeDashboardAnalytics(
    INITIAL_RIDE_HISTORY,
    INITIAL_CAPTAINS,
    INITIAL_SUPPORT_TICKETS,
    null,
    'today',
    'ar'
  );
  const week = computeDashboardAnalytics(
    INITIAL_RIDE_HISTORY,
    INITIAL_CAPTAINS,
    INITIAL_SUPPORT_TICKETS,
    null,
    '7d',
    'ar'
  );
  const month = computeDashboardAnalytics(
    INITIAL_RIDE_HISTORY,
    INITIAL_CAPTAINS,
    INITIAL_SUPPORT_TICKETS,
    null,
    '30d',
    'en'
  );

  assert.ok(today.totalRevenue > 0);
  assert.ok(week.totalRevenue > today.totalRevenue);
  assert.ok(month.totalRevenue > week.totalRevenue);
  assert.equal(today.series.length, 6);
  assert.equal(week.series.length, 7);
  assert.equal(month.series.length, 4);
  assert.equal(today.tierBreakdown.length, 3);
  assert.equal(today.paymentBreakdown.length, 3);
  assert.equal(today.topCaptains[0].status, 'active');

  const completedOnly = filterDashboardRides(INITIAL_RIDE_HISTORY, '', 'completed');
  assert.ok(completedOnly.every((r) => r.status === 'completed'));

  const noMatches = filterDashboardRides(INITIAL_RIDE_HISTORY, 'zzzz-unknown-route', 'all');
  assert.equal(noMatches.length, 0);

  const csv = buildDashboardCsv(INITIAL_RIDE_HISTORY);
  assert.match(csv, /^ID,Pickup,Destination,Driver,Tier/);
  assert.equal(csv.split('\n').length, INITIAL_RIDE_HISTORY.length + 1);
});

test('ride status toast builder and queue helpers cover all lifecycle transitions', () => {
  const ride = createActiveRide('Tahrir Square', 'Cairo Airport', 'flash', 'card', 'en');

  const matching = buildRideStatusToast('matching', ride, 'en');
  assert.equal(matching.variant, 'info');
  assert.equal(matching.rideStage, 'matching');
  assert.match(matching.title, /Matching/);

  const arriving = buildRideStatusToast('arriving', ride, 'ar');
  assert.equal(arriving.variant, 'warning');
  assert.match(arriving.description, new RegExp(ride.driverName));

  const inProgress = buildRideStatusToast('in-progress', ride, 'en');
  assert.equal(inProgress.variant, 'info');
  assert.match(inProgress.description, /Cairo Airport/);

  const arrived = buildRideStatusToast('completed', ride, 'en');
  assert.equal(arrived.variant, 'success');
  assert.match(arrived.title, /arrived/i);

  const rated = buildRideStatusToast('completed', ride, 'en', { rating: 5 });
  assert.match(rated.description, /5\/5/);

  const adminDone = buildRideStatusToast('completed', ride, 'ar', { byAdmin: true });
  assert.match(adminDone.title, /إدارياً/);

  const cancelled = buildRideStatusToast('cancelled', ride, 'en');
  assert.equal(cancelled.variant, 'error');
  assert.match(cancelled.title, /cancelled/i);

  const updated = buildRideStatusToast('updated', ride, 'ar');
  assert.match(updated.description, /←/);

  const discarded = buildRideStatusToast('discarded', ride, 'en');
  assert.equal(discarded.variant, 'warning');

  // Queue caps at 3 newest items and dismiss removes by id
  let queue = enqueueToast([], { id: 't1', timestamp: '10:00', ...matching }, 3);
  queue = enqueueToast(queue, { id: 't2', timestamp: '10:01', ...arriving }, 3);
  queue = enqueueToast(queue, { id: 't3', timestamp: '10:02', ...inProgress }, 3);
  queue = enqueueToast(queue, { id: 't4', timestamp: '10:03', ...arrived }, 3);
  assert.equal(queue.length, 3);
  assert.deepEqual(
    queue.map((t) => t.id),
    ['t4', 't3', 't2']
  );

  const afterDismiss = dismissToast(queue, 't3');
  assert.deepEqual(
    afterDismiss.map((t) => t.id),
    ['t4', 't2']
  );
});

test('safety audio helpers format duration, compute audio RMS, build bars, and sync sessions idempotently', () => {
  assert.equal(formatAudioDuration(0), '00:00');
  assert.equal(formatAudioDuration(65), '01:05');
  assert.equal(formatAudioDuration(3661), '61:01');

  assert.equal(computeNormalizedAudioLevel([]), 0);
  assert.equal(computeNormalizedAudioLevel(new Float32Array([0, 0, 0, 0])), 0);
  const loud = computeNormalizedAudioLevel(new Float32Array([0.5, -0.5, 0.5, -0.5]));
  assert.ok(loud >= 90 && loud <= 100);

  const silentBars = buildWaveformBars(0, 10);
  assert.equal(silentBars.length, 10);
  assert.ok(silentBars.every((h) => h === 14));

  const activeBars = buildWaveformBars(75, 12);
  assert.equal(activeBars.length, 12);
  assert.ok(activeBars.some((h) => h > 40));

  const session = {
    rideId: 'ride-live-1',
    riderName: 'أحمد سامي',
    driverName: 'كريم المنصوري',
    vehicleModel: 'هيونداي إلنترا',
    vehiclePlate: 'س ط ن 4821',
    pickup: 'المعادي',
    destination: 'المطار',
    startedAt: 1700000000000,
    hasMicrophone: true,
    muted: false,
    audioLevel: 42,
    chunkCount: 5,
    listenerCount: 1,
    alertLevel: 'monitoring' as const,
    mimeType: 'audio/pcm;rate=16000',
    lastPacketAt: 1700000005000,
  };

  const added = upsertSafetySession([], session);
  assert.equal(added.length, 1);
  // Idempotent update on same rideId does not duplicate
  const updated = upsertSafetySession(added, { ...session, alertLevel: 'sos' });
  assert.equal(updated.length, 1);
  assert.equal(updated[0].alertLevel, 'sos');

  const removed = removeSafetySession(updated, 'ride-live-1');
  assert.equal(removed.length, 0);

  const ride = createActiveRide('Maadi', 'Airport', 'flash', 'card', 'ar');
  const audioLiveToast = buildRideStatusToast('audio-live', ride, 'ar');
  assert.equal(audioLiveToast.rideStage, 'audio-live');
  assert.match(audioLiveToast.title, /البث الصوتي/);

  const sosToast = buildRideStatusToast('sos', ride, 'en');
  assert.equal(sosToast.variant, 'error');
  assert.match(sosToast.title, /SOS/);

  const checkinToast = buildRideStatusToast('admin-checkin', ride, 'ar');
  assert.equal(checkinToast.variant, 'warning');
});

test('vehicle marker helpers map ride tiers, resolve custom icons, classify fleet captains, and sanitize storage', () => {
  // Tier -> Category mapping (standard = economy, comfort & flash = luxury)
  assert.equal(getVehicleCategoryForTier('standard'), 'economy');
  assert.equal(getVehicleCategoryForTier('comfort'), 'luxury');
  assert.equal(getVehicleCategoryForTier('flash'), 'luxury');

  const customConfig = {
    economy: { iconId: 'eco-compact' as const, accentColor: '#072E33' },
    luxury: { iconId: 'vip-coupe' as const, accentColor: '#D97706' },
  };
  assert.deepEqual(
    resolveVehicleMarkerStyle('standard', customConfig),
    customConfig.economy
  );
  assert.deepEqual(
    resolveVehicleMarkerStyle('comfort', customConfig),
    customConfig.luxury
  );
  assert.deepEqual(
    resolveVehicleMarkerStyle('flash', customConfig),
    customConfig.luxury
  );

  // Fleet captain classification: luxury vehicle keywords win, otherwise deterministic split
  const luxuryCaptain = {
    ...INITIAL_CAPTAINS[0],
    vehicleAr: 'مرسيدس E200 · أسود',
    vehicleEn: 'Mercedes E200 · Black',
  };
  assert.equal(getCaptainVehicleCategory(luxuryCaptain, 0), 'luxury');
  assert.equal(getCaptainVehicleCategory(INITIAL_CAPTAINS[0], 0), 'economy');
  assert.equal(getCaptainVehicleCategory(INITIAL_CAPTAINS[1], 1), 'luxury');

  // Config sanitization falls back safely on invalid or corrupted storage input
  assert.deepEqual(
    sanitizeVehicleMarkerConfig(null),
    DEFAULT_VEHICLE_MARKER_CONFIG
  );
  const partial = sanitizeVehicleMarkerConfig({
    economy: { iconId: 'city-cab', accentColor: 'not-a-hex' },
    luxury: { iconId: 'invalid-icon', accentColor: '#1E293B' },
  });
  assert.equal(partial.economy.iconId, 'city-cab');
  assert.equal(
    partial.economy.accentColor,
    DEFAULT_VEHICLE_MARKER_CONFIG.economy.accentColor
  );
  assert.equal(
    partial.luxury.iconId,
    DEFAULT_VEHICLE_MARKER_CONFIG.luxury.iconId
  );
  assert.equal(partial.luxury.accentColor, '#1E293B');
});

test('administrative departments CRUD and operational tasks helpers enforce validation and immutability', () => {
  const invalid = validateDepartmentInput(
    {
      code: 'A',
      nameAr: '',
      managerName: 'م',
    },
    'ar'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);

  const validInput = {
    code: 'mkt-01',
    nameAr: 'إدارة التسويق والنمو',
    nameEn: 'Marketing & Growth',
    managerName: 'أ. مروة الشافعي',
    descriptionAr: 'إدارة الحملات الترويجية والعروض.',
    descriptionEn: 'Campaigns and promo management.',
    staffCount: 9,
    monthlyBudgetEgp: 72000,
    status: 'active' as const,
    accentColor: '#2563EB',
    modules: ['global-control' as const, 'pricing' as const],
  };

  assert.equal(validateDepartmentInput(validInput, 'ar').valid, true);

  const { departments: created, created: newDept } = createAdminDepartment(
    INITIAL_ADMIN_DEPARTMENTS,
    validInput
  );
  assert.equal(created.length, INITIAL_ADMIN_DEPARTMENTS.length + 1);
  assert.equal(newDept.code, 'MKT-01');
  assert.equal(newDept.nameAr, 'إدارة التسويق والنمو');

  const deptId = newDept.id;
  const updated = updateAdminDepartment(created, deptId, {
    ...validInput,
    staffCount: 14,
  });
  assert.equal(updated[0].staffCount, 14);

  const paused = toggleAdminDepartmentStatus(updated, deptId);
  assert.equal(paused[0].status, 'paused');

  const withTask = addTaskToDepartment(
    paused,
    deptId,
    'إطلاق حملة خصم الصيف',
    'أ. مروة الشافعي',
    'high',
    'ar'
  );
  assert.equal(withTask[0].tasks.length, 1);
  assert.equal(withTask[0].tasks[0].status, 'open');

  const taskId = withTask[0].tasks[0].id;
  const toggledTask = toggleDepartmentTask(withTask, deptId, taskId);
  assert.equal(toggledTask[0].tasks[0].status, 'done');

  const afterTaskDelete = deleteDepartmentTask(toggledTask, deptId, taskId);
  assert.equal(afterTaskDelete[0].tasks.length, 0);

  const afterDeptDelete = deleteAdminDepartment(afterTaskDelete, deptId);
  assert.equal(afterDeptDelete.length, INITIAL_ADMIN_DEPARTMENTS.length);
});

test('global app control sanitization, surge pricing, promo discounts, and audit logging', () => {
  // Cannot disable all ride tiers or all payment methods, out-of-range surge falls back safely
  const safe = sanitizeGlobalAppControl({
    surgeMultiplier: 9.9,
    enabledTiers: { standard: false, comfort: false, flash: false },
    enabledPayments: { card: false, wallet: false, cash: false },
  });
  assert.equal(safe.surgeMultiplier, DEFAULT_GLOBAL_APP_CONTROL.surgeMultiplier);
  assert.equal(safe.enabledTiers.standard, true);
  assert.equal(safe.enabledPayments.cash, true);
  assert.equal(safe.appNameAr, DEFAULT_GLOBAL_APP_CONTROL.appNameAr);

  const validSurge = sanitizeGlobalAppControl({ surgeMultiplier: 1.75 });
  assert.equal(validSurge.surgeMultiplier, 1.75);

  // Surge multiplier applies cleanly to ride estimates
  const baseEst = calculateRideEstimate(
    'Tahrir Square',
    'Cairo Airport',
    'standard',
    'en',
    DEFAULT_PRICING_CONFIG
  );
  const surged = applySurgeToEstimate(baseEst, 1.5);
  assert.equal(surged.fareAmount, Math.round(baseEst.fareAmount * 1.5));

  // Promo discount respects percentage cap and active flag
  const promoApplied = applyPromoDiscount(200, 'tawseela20', INITIAL_PROMO_CODES);
  assert.equal(promoApplied.valid, true);
  assert.equal(promoApplied.discountAmount, 40);
  assert.equal(promoApplied.finalFare, 160);
  assert.equal(promoApplied.matchedPromo?.code, 'TAWSEELA20');

  const invalidPromo = applyPromoDiscount(200, 'EXPIRED999', INITIAL_PROMO_CODES);
  assert.equal(invalidPromo.valid, false);
  assert.equal(invalidPromo.discountAmount, 0);
  assert.equal(invalidPromo.finalFare, 200);

  // Audit log caps list size and prepends newest entry
  const logs = appendAdminAuditEntry([], {
    actor: 'System Admin',
    departmentLabel: 'Operations',
    actionAr: 'تفعيل إعلان',
    actionEn: 'Enabled banner',
    severity: 'success',
  });
  assert.equal(logs.length, 1);
  assert.equal(logs[0].actionEn, 'Enabled banner');
});

test('captain leaderboard ranks by composite performance, rating, and trips, merges live history, filters, and exports CSV', () => {
  // Composite default ranking: Omar (4.95 rating, 489 trips) should lead #1
  const { entries, summary } = buildCaptainLeaderboard(
    INITIAL_CAPTAINS,
    INITIAL_RIDE_HISTORY,
    { lang: 'en', sortBy: 'composite' }
  );
  assert.equal(entries.length, INITIAL_CAPTAINS.length);
  assert.equal(entries[0].rank, 1);
  assert.equal(entries[0].captain.id, 'cap-3');
  assert.equal(summary.topPerformer?.captain.id, 'cap-3');
  assert.equal(summary.activeCount, 3);
  assert.equal(summary.suspendedCount, 1);

  // Live completed ride history adds to captain's total completed trips
  const liveBoost = buildCaptainLeaderboard(
    [
      {
        ...INITIAL_CAPTAINS[0],
        completedTrips: 100,
        rating: 4.95,
      },
      {
        ...INITIAL_CAPTAINS[1],
        completedTrips: 250,
        rating: 4.6,
      },
    ],
    [
      {
        ...INITIAL_RIDE_HISTORY[0],
        id: 'live-1',
        pickup: 'Maadi',
        destination: 'Airport',
        driverName: INITIAL_CAPTAINS[0].nameAr,
        fareAmount: 150,
        status: 'completed',
      },
    ],
    { lang: 'en', sortBy: 'rating' }
  );
  assert.equal(liveBoost.entries[0].captain.id, 'cap-1');
  assert.equal(liveBoost.entries[0].totalTrips, 101);
  assert.equal(liveBoost.entries[0].liveRevenueEgp, 150);

  // Sorting by trips puts highest trip count first
  const byTrips = buildCaptainLeaderboard(
    [
      { ...INITIAL_CAPTAINS[0], completedTrips: 100, rating: 5.0 },
      { ...INITIAL_CAPTAINS[1], completedTrips: 400, rating: 4.5 },
    ],
    [],
    { lang: 'en', sortBy: 'trips' }
  );
  assert.equal(byTrips.entries[0].captain.id, 'cap-2');

  // Filtering by status and search query
  const suspendedOnly = buildCaptainLeaderboard(INITIAL_CAPTAINS, [], {
    lang: 'en',
    statusFilter: 'suspended',
  });
  assert.equal(suspendedOnly.entries.length, 1);
  assert.equal(suspendedOnly.entries[0].captain.id, 'cap-4');

  const searched = buildCaptainLeaderboard(INITIAL_CAPTAINS, [], {
    lang: 'ar',
    searchQuery: 'الهاشمي',
  });
  assert.equal(searched.entries.length, 1);
  assert.equal(searched.entries[0].captain.id, 'cap-3');

  // Empty fleet edge case
  const empty = buildCaptainLeaderboard([], [], { lang: 'en' });
  assert.equal(empty.entries.length, 0);
  assert.equal(empty.summary.topPerformer, null);
  assert.equal(empty.summary.fleetAvgRating, 0);

  // CSV export includes header + rows
  const csv = buildLeaderboardCsv(entries, 'en');
  assert.match(csv, /Rank,Captain Name,Vehicle,Plate,Rating,Completed Trips/);
  assert.match(csv, /Omar Al-Hashimi/);
});

test('Rider Ratings system calculates averages strictly from completed trips and ignores cancelled rides', () => {
  const historyWithCancelled = [
    ...INITIAL_RIDE_HISTORY,
    {
      ...INITIAL_RIDE_HISTORY[0],
      id: 'ride-cancelled-999',
      status: 'cancelled' as const,
      riderId: 'rider-1',
      riderName: 'أحمد سامي',
      riderRating: 1,
    },
  ];

  const overview = computeRiderRatings(INITIAL_RIDERS, historyWithCancelled);
  assert.equal(overview.totalRiders, INITIAL_RIDERS.length);

  // Ahmed Sami has ride-101 (5★) + ride-102 (4★) = 4.50; cancelled ride (1★) must be ignored!
  const ahmed = overview.entries.find((e) => e.rider.id === 'rider-1');
  assert.ok(ahmed);
  assert.equal(ahmed.completedTripsCount, 2);
  assert.equal(ahmed.ratedTripsCount, 2);
  assert.equal(ahmed.averageRating, 4.5);
  assert.equal(ahmed.tier, 'excellent');

  // Top-rated rider should be Nour (5.00★ across 8 trips), watchlist count = 1 (Khaled 3.75★)
  assert.equal(overview.topRatedRider?.rider.id, 'rider-4');
  assert.equal(overview.watchlistCount, 1);

  // Watchlist filter returns only riders < 4.0★
  const watchlistOnly = computeRiderRatings(INITIAL_RIDERS, historyWithCancelled, {
    filter: 'watchlist',
  });
  assert.equal(watchlistOnly.entries.length, 1);
  assert.equal(watchlistOnly.entries[0].rider.id, 'rider-3');

  // Rating a completed ride recalculates average live (change ride-102 from 4★ to 5★ -> 5.00★)
  const rated = rateRiderForCompletedRide(historyWithCancelled, INITIAL_RIDERS, 'ride-102', 5);
  assert.ok(rated.updatedRider);
  assert.equal(rated.updatedRider.riderRatingAverage, 5);
  assert.equal(rated.updatedRider.riderRatingCount, 2);
  assert.equal(rated.updatedRider.riderRatingSum, 10);

  // Attempting to rate a cancelled ride must be a no-op
  const cancelledAttempt = rateRiderForCompletedRide(
    historyWithCancelled,
    INITIAL_RIDERS,
    'ride-cancelled-999',
    5
  );
  assert.equal(cancelledAttempt.updatedRider, null);

  // Direct rating updates historical DB counts accurately (Khaled: 15/4 -> +5 -> 20/5 = 4.00★)
  const direct = addDirectRiderTripRating(INITIAL_RIDERS, INITIAL_RIDE_HISTORY, 'rider-3', 5);
  assert.ok(direct.updatedRider);
  assert.equal(direct.updatedRider.riderRatingCount, 5);
  assert.equal(direct.updatedRider.riderRatingSum, 20);
  assert.equal(direct.updatedRider.riderRatingAverage, 4);

  // Merge Firestore riders deduplicates by email and marks source as firestore
  const merged = mergeFirestoreRiders(INITIAL_RIDERS, [
    {
      id: 'fs-uid-sara',
      uid: 'fs-uid-sara',
      name: 'سارة محمود',
      phone: '+20 101 739 2210',
      email: 'sara.mahmoud@tawseela.eg',
      walletBalance: 600,
      preferredPayment: 'wallet',
      riderRatingAverage: 4.9,
      riderRatingCount: 10,
      riderRatingSum: 49,
      historicalRatedTrips: 10,
      historicalRatingSum: 49,
      source: 'firestore',
    },
  ]);
  assert.equal(merged.length, INITIAL_RIDERS.length);
  const sara = merged.find((r) => r.uid === 'fs-uid-sara');
  assert.ok(sara);
  assert.equal(sara.source, 'firestore');
  assert.equal(sara.riderRatingAverage, 4.9);

  // Sanitization enforces schema bounds for Firestore user documents
  const sanitized = sanitizeUserAccountFields({
    name: 'Test Rider',
    role: 'rider',
    authProvider: 'email',
    riderRatingAverage: 99,
    riderRatingCount: -5,
    riderRatingSum: 99999999,
  });
  assert.equal(sanitized.riderRatingAverage, 5);
  assert.equal(sanitized.riderRatingCount, 0);
  assert.equal(sanitized.riderRatingSum, 5000000);
});

test('expanded departments, 13 control modules (including live-chat), and granular RBAC permissions helpers behave safely', () => {
  assert.equal(INITIAL_ADMIN_DEPARTMENTS.length, 6);
  assert.equal(ADMIN_MODULE_CATALOG.length, 13);
  assert.equal(ADMIN_PERMISSION_CATALOG.length, 13);
  assert.equal(ALL_ADMIN_PERMISSIONS.length, 13);

  // Legacy department without explicit permissions falls back to module-derived permissions
  const legacyDept = {
    ...INITIAL_ADMIN_DEPARTMENTS[0],
    permissions: undefined,
  };
  const derived = getDepartmentPermissions(legacyDept);
  assert.ok(derived.includes('manage_captains'));
  assert.ok(derived.includes('manage_map_icons'));
  assert.deepEqual(deriveDefaultDepartmentPermissions(['pricing', 'rider']), [
    'view_analytics',
    'manage_pricing',
    'export_reports',
    'manage_riders_ratings',
  ]);

  // Toggling a granular permission grants and revokes cleanly
  const targetId = INITIAL_ADMIN_DEPARTMENTS[0].id;
  const granted = toggleDepartmentPermission(
    INITIAL_ADMIN_DEPARTMENTS,
    targetId,
    'view_audit_logs'
  );
  assert.ok(getDepartmentPermissions(granted[0]).includes('view_audit_logs'));

  const revoked = toggleDepartmentPermission(granted, targetId, 'view_audit_logs');
  assert.equal(getDepartmentPermissions(revoked[0]).includes('view_audit_logs'), false);

  // Never allow revoking the very last permission or very last module
  const singlePermList = [
    {
      ...INITIAL_ADMIN_DEPARTMENTS[0],
      permissions: ['view_analytics' as const],
      modules: ['overview' as const],
    },
  ];
  const keepLastPerm = toggleDepartmentPermission(
    singlePermList,
    targetId,
    'view_analytics'
  );
  assert.deepEqual(getDepartmentPermissions(keepLastPerm[0]), ['view_analytics']);

  const keepLastMod = toggleDepartmentModule(singlePermList, targetId, 'overview');
  assert.deepEqual(keepLastMod[0].modules, ['overview']);

  // Toggling an extra control module adds and removes it cleanly
  const addedMod = toggleDepartmentModule(singlePermList, targetId, 'pricing');
  assert.deepEqual(addedMod[0].modules, ['overview', 'pricing']);
  const removedMod = toggleDepartmentModule(addedMod, targetId, 'pricing');
  assert.deepEqual(removedMod[0].modules, ['overview']);

  // Access level presets update permissions, modules, and accessLevel deterministically
  const fullPreset = applyDepartmentAccessPreset(
    INITIAL_ADMIN_DEPARTMENTS,
    targetId,
    'full'
  );
  assert.equal(fullPreset[0].accessLevel, 'full');
  assert.equal(getDepartmentPermissions(fullPreset[0]).length, 13);
  assert.equal(fullPreset[0].modules.length, 13);

  const readonlyPreset = applyDepartmentAccessPreset(fullPreset, targetId, 'readonly');
  assert.equal(readonlyPreset[0].accessLevel, 'readonly');
  assert.deepEqual(getDepartmentPermissions(readonlyPreset[0]), [
    'view_analytics',
    'view_audit_logs',
    'export_reports',
  ]);

  const operationalPreset = applyDepartmentAccessPreset(
    readonlyPreset,
    targetId,
    'operational'
  );
  assert.equal(operationalPreset[0].accessLevel, 'operational');
  assert.ok(getDepartmentPermissions(operationalPreset[0]).length > 0);
});

test('system administrator monitor snapshot prioritizes critical alerts, computes department compliance, and manages follow-ups', () => {
  // Normal snapshot with seeded data has open tickets, urgent tasks, watchlist rider, suspended captain
  const baseSnapshot = buildSystemMonitorSnapshot({
    departments: INITIAL_ADMIN_DEPARTMENTS,
    captains: INITIAL_CAPTAINS,
    history: INITIAL_RIDE_HISTORY,
    activeRide: null,
    tickets: INITIAL_SUPPORT_TICKETS,
    riders: INITIAL_RIDERS,
    safetySessions: [],
    globalControl: DEFAULT_GLOBAL_APP_CONTROL,
    followUps: INITIAL_SYSADMIN_FOLLOWUPS,
  });

  assert.equal(baseSnapshot.systemHealth, 'attention');
  assert.equal(baseSnapshot.activeDepartmentsCount, INITIAL_ADMIN_DEPARTMENTS.length);
  assert.equal(baseSnapshot.openTicketsCount, 1);
  assert.equal(baseSnapshot.watchlistRidersCount, 1);
  assert.equal(baseSnapshot.suspendedCaptainsCount, 1);
  assert.equal(baseSnapshot.openFollowUpsCount, 2);
  assert.equal(baseSnapshot.resolvedFollowUpsCount, 1);
  assert.equal(baseSnapshot.departmentRows.length, INITIAL_ADMIN_DEPARTMENTS.length);
  assert.ok(baseSnapshot.alerts.length >= 4);

  // Critical SOS session + maintenance mode jump to top of alerts and set systemHealth = critical
  const criticalSnapshot = buildSystemMonitorSnapshot({
    departments: INITIAL_ADMIN_DEPARTMENTS,
    captains: INITIAL_CAPTAINS,
    history: INITIAL_RIDE_HISTORY,
    activeRide: null,
    tickets: INITIAL_SUPPORT_TICKETS,
    riders: INITIAL_RIDERS,
    safetySessions: [
      {
        rideId: 'ride-sos-1',
        riderName: 'أحمد سامي',
        driverName: 'كريم المنصوري',
        vehicleModel: 'هيونداي إلنترا',
        vehiclePlate: 'س ط ن 4821',
        pickup: 'المعادي',
        destination: 'المطار',
        startedAt: Date.now(),
        hasMicrophone: true,
        muted: false,
        audioLevel: 65,
        chunkCount: 12,
        listenerCount: 0,
        alertLevel: 'sos',
        mimeType: 'audio/pcm;rate=16000',
        lastPacketAt: Date.now(),
      },
    ],
    globalControl: { ...DEFAULT_GLOBAL_APP_CONTROL, maintenanceMode: true },
    followUps: INITIAL_SYSADMIN_FOLLOWUPS,
  });

  assert.equal(criticalSnapshot.systemHealth, 'critical');
  assert.equal(criticalSnapshot.activeSosCount, 1);
  assert.equal(criticalSnapshot.alerts[0].severity, 'critical');
  assert.equal(criticalSnapshot.alerts[1].severity, 'critical');

  // Follow-up validation and lifecycle CRUD
  assert.equal(validateSysAdminFollowUpInput({ title: 'أ', ownerName: 'علي' }, 'ar').valid, false);
  assert.equal(
    validateSysAdminFollowUpInput({ title: 'متابعة تذاكر الدعم', ownerName: '' }, 'ar').valid,
    false
  );
  assert.equal(
    validateSysAdminFollowUpInput({ title: 'متابعة تذاكر الدعم', ownerName: 'أ. دينا' }, 'ar').valid,
    true
  );

  const { items: afterCreate, created } = createSysAdminFollowUp(
    INITIAL_SYSADMIN_FOLLOWUPS,
    {
      title: 'مراجعة تقييمات الكباتن الأسبوعية',
      departmentCode: 'OPS-FLT',
      ownerName: 'م. طارق المنياوي',
      notes: 'تجهيز تقرير المقارنة قبل نهاية الأسبوع',
      priority: 'urgent',
    },
    INITIAL_ADMIN_DEPARTMENTS,
    'ar'
  );
  assert.equal(afterCreate.length, INITIAL_SYSADMIN_FOLLOWUPS.length + 1);
  assert.equal(created.status, 'open');
  assert.equal(created.departmentCode, 'OPS-FLT');

  const inProgress = cycleSysAdminFollowUpStatus(afterCreate, created.id, 'ar');
  assert.equal(inProgress[0].status, 'in-progress');
  const resolved = cycleSysAdminFollowUpStatus(inProgress, created.id, 'ar');
  assert.equal(resolved[0].status, 'resolved');
  const reopened = cycleSysAdminFollowUpStatus(resolved, created.id, 'ar');
  assert.equal(reopened[0].status, 'open');

  const afterDelete = deleteSysAdminFollowUp(reopened, created.id);
  assert.equal(afterDelete.length, INITIAL_SYSADMIN_FOLLOWUPS.length);

  // CSV export includes department rows and follow-ups
  const csv = buildSystemMonitorCsv(baseSnapshot, INITIAL_SYSADMIN_FOLLOWUPS, 'en');
  assert.match(csv, /Department,Code,Manager,Status,Permissions,Modules,Open Tasks,Completion %/);
  assert.match(csv, /OPS-FLT/);
  assert.match(csv, /Follow-Up Title,Department,Owner,Priority,Status,Last Updated/);
});

test('company information helpers sanitize storage, validate fields, manage branches, and format official summary', () => {
  assert.equal(DEFAULT_COMPANY_INFO.branches.length, 3);

  // Sanitization recovers safely from null or malformed values
  assert.deepEqual(sanitizeCompanyInfo(null), DEFAULT_COMPANY_INFO);
  const partial = sanitizeCompanyInfo({
    brandNameAr: 'توصيلة إكسبرس',
    foundedYear: 1800,
    branches: [],
  });
  assert.equal(partial.brandNameAr, 'توصيلة إكسبرس');
  assert.equal(partial.foundedYear, DEFAULT_COMPANY_INFO.foundedYear);
  assert.equal(partial.branches.length, DEFAULT_COMPANY_INFO.branches.length);

  // Validation catches empty required fields and invalid email
  assert.equal(validateCompanyInfo({ brandNameAr: '', legalNameAr: 'X' }, 'ar').valid, false);
  assert.equal(
    validateCompanyInfo(
      { ...DEFAULT_COMPANY_INFO, supportEmail: 'invalid-email' },
      'en'
    ).valid,
    false
  );
  assert.equal(validateCompanyInfo(DEFAULT_COMPANY_INFO, 'ar').valid, true);

  // Branch validation, addition, and safe deletion (never drops below 1 branch)
  assert.equal(
    validateCompanyBranchInput({ nameAr: 'أ', cityAr: 'القاهرة', phone: '19842' }, 'ar').valid,
    false
  );
  const { info: withBranch, created } = addCompanyBranch(DEFAULT_COMPANY_INFO, {
    nameAr: 'فرع المنصورة',
    cityAr: 'الدقهلية',
    addressAr: 'شارع الجمهورية',
    phone: '+20 50 221 9000',
    managerName: 'أ. كريم نبيل',
  });
  assert.equal(withBranch.branches.length, 4);
  assert.equal(created.nameAr, 'فرع المنصورة');

  // Update existing branch details and promote to HQ cleanly
  const afterUpdate = updateCompanyBranch(withBranch, created.id, {
    nameAr: 'فرع المنصورة الإقليمي',
    cityAr: 'الدقهلية',
    addressAr: 'شارع الجمهورية — برج الدلتا',
    phone: '+20 50 221 9999',
    managerName: 'م. كريم نبيل',
    isHeadquarters: true,
  });
  const updatedBranch = afterUpdate.branches.find((b) => b.id === created.id);
  assert.ok(updatedBranch);
  assert.equal(updatedBranch.nameAr, 'فرع المنصورة الإقليمي');
  assert.equal(updatedBranch.phone, '+20 50 221 9999');
  assert.equal(updatedBranch.managerName, 'م. كريم نبيل');
  assert.equal(updatedBranch.isHeadquarters, true);
  assert.equal(
    afterUpdate.branches.filter((b) => b.isHeadquarters).length,
    1
  );

  const afterRemove = removeCompanyBranch(afterUpdate, created.id);
  assert.equal(afterRemove.branches.length, 3);
  assert.equal(afterRemove.branches.some((b) => b.isHeadquarters), true);

  const singleBranchInfo = {
    ...DEFAULT_COMPANY_INFO,
    branches: [DEFAULT_COMPANY_INFO.branches[0]],
  };
  assert.equal(
    removeCompanyBranch(singleBranchInfo, singleBranchInfo.branches[0].id).branches.length,
    1
  );

  const summaryAr = buildCompanyProfileTextSummary(withBranch, 'ar');
  assert.match(summaryAr, /CR-184920-CAI/);
  assert.match(summaryAr, /فرع المنصورة/);
});

test('branded company profile PDF helpers generate valid filenames, metadata, A4 dimensions, content model, and wrapped lines', () => {
  // Exact A4 portrait aspect ratio (210 / 297 = ~0.707)
  const ratio = COMPANY_PDF_PAGE_WIDTH_PX / COMPANY_PDF_PAGE_HEIGHT_PX;
  assert.ok(Math.abs(ratio - 210 / 297) < 0.005);

  // Filename ends with .pdf and sanitizes commercial register
  assert.equal(buildCompanyPdfFilename(DEFAULT_COMPANY_INFO), 'company-profile-cr-184920-cai.pdf');
  assert.equal(
    buildCompanyPdfFilename({ ...DEFAULT_COMPANY_INFO, commercialRegister: 'CR / 2026 #99' }),
    'company-profile-cr-2026-99.pdf'
  );

  // Brand palette matches Tawseela Petrol Teal + Warm Amber identity
  const palette = getCompanyPdfBrandPalette();
  assert.equal(palette.deepPetrol, '#072F34');
  assert.equal(palette.primaryTeal, '#0E6B6D');
  assert.equal(palette.boltOrange, '#F5820D');

  // Metadata and localized content model
  const metaAr = buildCompanyPdfMetadata(DEFAULT_COMPANY_INFO, 'ar');
  assert.match(metaAr.title, /توصيلة/);
  assert.match(metaAr.keywords, /CR-184920-CAI/);

  const modelAr = buildCompanyPdfContentModel(DEFAULT_COMPANY_INFO, 'ar');
  assert.equal(modelAr.isAr, true);
  assert.equal(modelAr.facts.length, 4);
  assert.equal(modelAr.branches.length, 3);
  assert.match(modelAr.brandTitle, /توصيلة/);
  assert.match(modelAr.brandTitle, /Tawseela/);

  const modelEn = buildCompanyPdfContentModel(DEFAULT_COMPANY_INFO, 'en');
  assert.equal(modelEn.isAr, false);
  assert.equal(modelEn.branchColumns[0], 'Branch / Hub');

  // Text wrapping respects maxWidth and maxLines with clean ellipsis truncation
  const wrapped = wrapCanvasTextLines(
    'one two three four five six seven eight nine ten',
    12,
    (candidate) => candidate.length,
    2
  );
  assert.equal(wrapped.length, 2);
  assert.ok(wrapped[1].endsWith('…'));
});

test('Android APK packaging helpers sanitize version tags, build bundle filenames, resolve public URLs, and construct PWABuilder URLs', () => {
  assert.equal(DEFAULT_ANDROID_PACKAGE_STATUS.appId, 'eg.tawseela.app');
  assert.equal(sanitizeVersionTag('1.2.3 beta!'), '1.2.3beta');
  assert.equal(sanitizeVersionTag('   '), '1.0.0');
  assert.equal(getAndroidBundleFilename('1.0.0'), 'tawseela-android-apk-project-v1.0.0.zip');

  // Localhost and dev preview URLs resolve to the public Shared App URL for PWABuilder
  assert.equal(
    resolvePreferredAppUrl('http://localhost:3000'),
    TAWSEELA_SHARED_PUBLIC_URL
  );
  assert.equal(
    resolvePreferredAppUrl('https://ais-dev-example.europe-west2.run.app/'),
    TAWSEELA_SHARED_PUBLIC_URL
  );
  // Production HTTPS custom domains are preserved as-is
  assert.equal(
    resolvePreferredAppUrl('https://app.tawseela.eg/'),
    'https://app.tawseela.eg'
  );

  // PWABuilder report URL encodes the target site cleanly and falls back safely on invalid schemes
  assert.equal(
    buildPwaBuilderReportUrl('https://app.tawseela.eg/'),
    'https://www.pwabuilder.com/reportcard?site=https%3A%2F%2Fapp.tawseela.eg'
  );
  assert.equal(buildPwaBuilderReportUrl('javascript:alert(1)'), 'https://www.pwabuilder.com/');

  // Binary ZIP header verification rejects HTML fallback pages and truncated buffers
  const htmlBytes = new TextEncoder().encode('<!doctype html><html><body>SPA</body></html>');
  assert.equal(isValidZipBytes(htmlBytes), false);
  assert.equal(isValidZipBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04])), false);
  const validHeader = new Uint8Array(64);
  validHeader.set([0x50, 0x4b, 0x03, 0x04], 0);
  assert.equal(isValidZipBytes(validHeader), true);

  // Google Maps billing & auth error detection triggers clean fallback map
  assert.equal(
    isMapsBillingOrAuthError('Google Maps JavaScript API error: BillingNotEnabledMapError'),
    true
  );
  assert.equal(isMapsBillingOrAuthError(new Error('InvalidKeyMapError')), true);
  assert.equal(isMapsBillingOrAuthError('ApiNotActivatedMapError'), true);
  assert.equal(isMapsBillingOrAuthError('Network timeout while loading image'), false);
});




