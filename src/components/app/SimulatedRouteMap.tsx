import React, { useEffect, useRef } from 'react';
import type {
  ActiveRideStage,
  RideEstimate,
  VehicleMarkerStyle,
  VehicleRideCategory,
} from '../../types/tawseela.ts';
import {
  TAWSEELA_ROUTE_GEOMETRY,
  computeBearingDegrees,
  computeLiveTripTelemetry,
  easeVehicleProgress,
  formatCountdownClock,
  getStageSimulationDurationMs,
  hasVisibleTelemetryChanged,
  interpolateBearingDegrees,
  mapViewBoxPointToContainerPx,
  type LiveTripTelemetry,
} from '../../utils/routeSimulation.ts';

export interface SimulatedRouteMapProps {
  pickup: string;
  destination: string;
  hasActiveRoute: boolean;
  stage?: ActiveRideStage;
  rideId?: string;
  estimate?: Pick<RideEstimate, 'etaMinutes' | 'durationMinutes' | 'distanceKm'>;
  isAr: boolean;
  activeCategory?: VehicleRideCategory;
  markerStyle?: VehicleMarkerStyle;
  onTelemetryChange?: (telemetry: LiveTripTelemetry) => void;
  onDriverArrived?: () => void;
  onTripReachedDestination?: () => void;
}

const DEFAULT_ESTIMATE: Pick<
  RideEstimate,
  'etaMinutes' | 'durationMinutes' | 'distanceKm'
> = {
  etaMinutes: 4,
  durationMinutes: 16,
  distanceKm: 11.4,
};

/**
 * Crisp overhead (top-down) car SVG whose front/headlights face upward (-Y = 0°).
 * Rotated smoothly at 60fps via GPU-composited transform on its parent DOM ref.
 */
const TopDownCarSvg: React.FC<{
  accentColor: string;
  isLuxury: boolean;
  isStoppedAtPin: boolean;
}> = ({ accentColor, isLuxury, isStoppedAtPin }) => {
  const bodyFill = isLuxury ? '#0A252A' : '#FFFFFF';
  const roofFill = isLuxury ? '#123A40' : '#F3F7F6';
  const strokeColor = isLuxury ? '#F5820D' : '#072E33';

  return (
    <svg
      viewBox="0 0 44 64"
      className="w-8 h-12 drop-shadow-[0_4px_6px_rgba(7,46,51,0.34)]"
      aria-hidden="true"
    >
      {/* Subtle forward LED headlight beams */}
      <path
        d="M12 10 L7 0 L17 2 Z"
        fill="#FEF3C7"
        opacity={isStoppedAtPin ? 0.3 : 0.78}
      />
      <path
        d="M32 10 L37 0 L27 2 Z"
        fill="#FEF3C7"
        opacity={isStoppedAtPin ? 0.3 : 0.78}
      />

      {/* Side Mirrors */}
      <rect x="4" y="21" width="5" height="4" rx="1.5" fill={strokeColor} />
      <rect x="35" y="21" width="5" height="4" rx="1.5" fill={strokeColor} />

      {/* Main Sculpted Chassis */}
      <rect
        x="8"
        y="7"
        width="28"
        height="50"
        rx="11"
        fill={bodyFill}
        stroke={strokeColor}
        strokeWidth="2.2"
      />

      {/* Center Accent Hood Stripe / Trim */}
      <rect
        x="19.5"
        y="10"
        width="5"
        height="9"
        rx="2"
        fill={accentColor}
        opacity="0.92"
      />

      {/* Front Panoramic Windshield */}
      <path
        d="M12 22 C15 18.5 29 18.5 32 22 L30.5 30 C27 28.5 17 28.5 13.5 30 Z"
        fill="#0D363C"
      />
      {/* Subtle windshield gloss */}
      <path
        d="M14.5 22.5 C17 20.5 23 20.2 26 21.4"
        stroke="#7DD3CE"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />

      {/* Cabin Roof */}
      <rect
        x="13"
        y="29.5"
        width="18"
        height="14.5"
        rx="4"
        fill={roofFill}
        stroke={accentColor}
        strokeWidth="1.4"
      />

      {/* Rear Window */}
      <path
        d="M13.5 44.5 C17 45.8 27 45.8 30.5 44.5 L31.5 49.5 C28 51.5 16 51.5 12.5 49.5 Z"
        fill="#0D363C"
      />

      {/* Front Headlight Lenses */}
      <rect x="11" y="8.5" width="6" height="2.4" rx="1.2" fill="#FBBF24" />
      <rect x="27" y="8.5" width="6" height="2.4" rx="1.2" fill="#FBBF24" />

      {/* Rear Tail / Brake Lights */}
      <rect
        x="11"
        y="53.5"
        width="6.5"
        height="2.4"
        rx="1.2"
        fill={isStoppedAtPin ? '#EF4444' : '#DC2626'}
        opacity={isStoppedAtPin ? 1 : 0.72}
      />
      <rect
        x="26.5"
        y="53.5"
        width="6.5"
        height="2.4"
        rx="1.2"
        fill={isStoppedAtPin ? '#EF4444' : '#DC2626'}
        opacity={isStoppedAtPin ? 1 : 0.72}
      />
    </svg>
  );
};

/**
 * Isolated 60fps interactive route & car simulation map.
 * All per-frame position, heading rotation, traversed path fading, and live HUD ticks
 * mutate DOM refs directly inside requestAnimationFrame so the parent React tree never
 * re-renders per frame.
 */
const SimulatedRouteMapInner: React.FC<SimulatedRouteMapProps> = ({
  pickup,
  destination,
  hasActiveRoute,
  stage,
  rideId,
  estimate = DEFAULT_ESTIMATE,
  isAr,
  activeCategory = 'economy',
  markerStyle,
  onTelemetryChange,
  onDriverArrived,
  onTripReachedDestination,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leg1PathRef = useRef<SVGPathElement | null>(null);
  const leg2PathRef = useRef<SVGPathElement | null>(null);
  const leg1TraversedRef = useRef<SVGPathElement | null>(null);
  const leg2TraversedRef = useRef<SVGPathElement | null>(null);
  const carNodeRef = useRef<HTMLDivElement | null>(null);
  const hudEtaRef = useRef<HTMLSpanElement | null>(null);
  const hudDistRef = useRef<HTMLSpanElement | null>(null);

  const containerSizeRef = useRef<{ width: number; height: number }>({
    width: 500,
    height: 500,
  });
  const currentHeadingRef = useRef<number>(125);
  const currentLegRef = useRef<'leg1' | 'leg2'>('leg1');
  const currentProgressRef = useRef<number>(0);
  const lastEmittedTelemetryRef = useRef<LiveTripTelemetry | null>(null);

  // Store latest callbacks/estimates in refs so rAF never restarts on prop reference changes
  const estimateRef = useRef(estimate);
  estimateRef.current = estimate;
  const isArRef = useRef(isAr);
  isArRef.current = isAr;
  const onTelemetryChangeRef = useRef(onTelemetryChange);
  onTelemetryChangeRef.current = onTelemetryChange;
  const onDriverArrivedRef = useRef(onDriverArrived);
  onDriverArrivedRef.current = onDriverArrived;
  const onTripReachedDestinationRef = useRef(onTripReachedDestination);
  onTripReachedDestinationRef.current = onTripReachedDestination;

  const isLuxury = activeCategory === 'luxury';
  const accentColor =
    markerStyle?.accentColor ?? (isLuxury ? '#F5820D' : '#1CB5AE');
  const isTrackingActiveRide = hasActiveRoute && Boolean(stage);

  // Helper that projects current SVG point & heading directly onto DOM refs (0 React renders)
  const applyVisualFrameRef = useRef<
    (
      activeStage: ActiveRideStage | undefined,
      activeLeg: 'leg1' | 'leg2',
      progress: number,
      snapHeading: boolean,
      isMoving: boolean
    ) => void
  >(() => {});

  applyVisualFrameRef.current = (
    activeStage,
    activeLeg,
    progress,
    snapHeading,
    isMoving
  ) => {
    const leg1Path = leg1PathRef.current;
    const leg2Path = leg2PathRef.current;
    const carNode = carNodeRef.current;
    if (!leg1Path || !leg2Path || !carNode) return;

    const len1 = leg1Path.getTotalLength();
    const len2 = leg2Path.getTotalLength();
    if (len1 <= 0 || len2 <= 0) return;

    currentLegRef.current = activeLeg;
    currentProgressRef.current = progress;

    // 1. Update traversed path cover strokes directly via stroke-dashoffset
    const leg1Traversed = leg1TraversedRef.current;
    const leg2Traversed = leg2TraversedRef.current;

    if (leg1Traversed) {
      const leg1Prog =
        activeStage === 'arrived' ||
        activeStage === 'in-progress' ||
        activeStage === 'completed'
          ? 1
          : activeStage === 'arriving'
          ? progress
          : 0;
      leg1Traversed.style.strokeDasharray = `${len1} ${len1}`;
      leg1Traversed.style.strokeDashoffset = `${(len1 * (1 - leg1Prog)).toFixed(2)}`;
      leg1Traversed.style.opacity = leg1Prog <= 0.002 ? '0' : '0.92';
    }

    if (leg2Traversed) {
      const leg2Prog =
        activeStage === 'completed'
          ? 1
          : activeStage === 'in-progress'
          ? progress
          : 0;
      leg2Traversed.style.strokeDasharray = `${len2} ${len2}`;
      leg2Traversed.style.strokeDashoffset = `${(len2 * (1 - leg2Prog)).toFixed(2)}`;
      leg2Traversed.style.opacity = leg2Prog <= 0.002 ? '0' : '0.92';
    }

    // 2. Sample exact SVG point & forward tangent for natural bearing rotation
    const pathEl = activeLeg === 'leg1' ? leg1Path : leg2Path;
    const totalLen = activeLeg === 'leg1' ? len1 : len2;
    const dist = Math.max(0, Math.min(totalLen, progress * totalLen));
    const pt = pathEl.getPointAtLength(dist);

    const lookahead = Math.max(3, totalLen * 0.025);
    let tangentFrom = pt;
    let tangentTo = pt;

    if (activeStage === 'arrived') {
      // Stopped at Pickup, oriented cleanly toward Leg 2 departure direction
      tangentFrom = leg2Path.getPointAtLength(0);
      tangentTo = leg2Path.getPointAtLength(Math.min(len2, 8));
    } else if (dist + lookahead <= totalLen) {
      tangentFrom = pt;
      tangentTo = pathEl.getPointAtLength(dist + lookahead);
    } else {
      tangentFrom = pathEl.getPointAtLength(Math.max(0, dist - lookahead));
      tangentTo = pt;
    }

    const targetBearing = computeBearingDegrees(
      { x: tangentFrom.x, y: tangentFrom.y },
      { x: tangentTo.x, y: tangentTo.y }
    );

    const nextHeading = snapHeading
      ? targetBearing
      : interpolateBearingDegrees(currentHeadingRef.current, targetBearing, 0.24);
    currentHeadingRef.current = nextHeading;

    // 3. Project viewBox coords -> container px & mutate GPU-composited transform directly
    const { width, height } = containerSizeRef.current;
    const containerPt = mapViewBoxPointToContainerPx(
      { x: pt.x, y: pt.y },
      width,
      height
    );
    const halfSize = 28; // matches w-14 h-14 (56px) car layer
    const tx = containerPt.x - halfSize;
    const ty = containerPt.y - halfSize;

    carNode.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${nextHeading.toFixed(2)}deg)`;
    carNode.setAttribute('data-stage', activeStage ?? 'preview');
    carNode.setAttribute('data-leg', activeLeg);
    carNode.setAttribute('data-progress', progress.toFixed(3));
    carNode.setAttribute('data-heading', Math.round(nextHeading).toString());
    carNode.setAttribute('data-moving', isMoving ? 'true' : 'false');

    // 4. Update HUD & throttled parent telemetry (never 60Hz setState)
    if (activeStage) {
      const telemetry = computeLiveTripTelemetry(
        activeStage,
        progress,
        estimateRef.current,
        Math.round(nextHeading)
      );

      if (hudEtaRef.current) {
        if (activeStage === 'arrived') {
          hudEtaRef.current.textContent = isArRef.current
            ? 'وصل السائق'
            : 'Arrived';
        } else if (activeStage === 'completed') {
          hudEtaRef.current.textContent = isArRef.current
            ? 'اكتملت الرحلة'
            : 'Completed';
        } else {
          hudEtaRef.current.textContent = `${formatCountdownClock(telemetry.remainingSeconds)}`;
        }
      }

      if (hudDistRef.current) {
        hudDistRef.current.textContent =
          activeStage === 'arrived' || activeStage === 'completed'
            ? '0.0 km'
            : `${telemetry.remainingDistanceKm.toFixed(1)} km`;
      }

      if (hasVisibleTelemetryChanged(lastEmittedTelemetryRef.current, telemetry)) {
        lastEmittedTelemetryRef.current = telemetry;
        onTelemetryChangeRef.current?.(telemetry);
      }
    }
  };

  // Track container dimensions with ResizeObserver (stored in ref, zero re-renders)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        containerSizeRef.current = { width: rect.width, height: rect.height };
        if (hasActiveRoute) {
          applyVisualFrameRef.current(
            stage,
            currentLegRef.current,
            currentProgressRef.current,
            true,
            stage === 'arriving' || stage === 'in-progress'
          );
        }
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [hasActiveRoute, stage]);

  // State-driven 60fps requestAnimationFrame engine
  useEffect(() => {
    if (!hasActiveRoute) {
      lastEmittedTelemetryRef.current = null;
      return;
    }

    // Ensure container size is fresh before initial frame placement
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        containerSizeRef.current = { width: rect.width, height: rect.height };
      }
    }

    // Static preview (new-ride before booking) or Matching stage
    if (!stage) {
      applyVisualFrameRef.current(undefined, 'leg2', 0, true, false);
      return;
    }

    if (stage === 'matching') {
      applyVisualFrameRef.current('matching', 'leg1', 0, true, false);
      return;
    }

    if (stage === 'arrived') {
      applyVisualFrameRef.current('arrived', 'leg1', 1, true, false);
      return;
    }

    if (stage === 'completed') {
      applyVisualFrameRef.current('completed', 'leg2', 1, true, false);
      return;
    }

    // Active 60fps moving stages: 'arriving' (Leg 1) and 'in-progress' (Leg 2)
    const activeLeg: 'leg1' | 'leg2' = stage === 'arriving' ? 'leg1' : 'leg2';
    const durationMs = getStageSimulationDurationMs(stage);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTime = 0;
    let hasTriggeredArrival = false;

    // Snap cleanly onto initial point and heading before the first moving tick
    applyVisualFrameRef.current(stage, activeLeg, 0, true, true);

    if (prefersReducedMotion) {
      // Respect reduced motion: place smoothly at midpoint then complete without rapid motion
      applyVisualFrameRef.current(stage, activeLeg, 0.5, true, false);
      const timer = window.setTimeout(() => {
        applyVisualFrameRef.current(stage, activeLeg, 1, true, false);
        if (stage === 'arriving') {
          onDriverArrivedRef.current?.();
        } else if (stage === 'in-progress') {
          onTripReachedDestinationRef.current?.();
        }
      }, 2500);
      return () => window.clearTimeout(timer);
    }

    const tick = (now: number) => {
      if (startTime === 0) {
        startTime = now;
      }
      const elapsed = now - startTime;
      const linearT = durationMs > 0 ? Math.min(1, elapsed / durationMs) : 1;
      const easedProgress = easeVehicleProgress(linearT);

      applyVisualFrameRef.current(
        stage,
        activeLeg,
        easedProgress,
        false,
        linearT < 1
      );

      if (linearT < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!hasTriggeredArrival) {
        hasTriggeredArrival = true;
        if (stage === 'arriving') {
          onDriverArrivedRef.current?.();
        } else if (stage === 'in-progress') {
          onTripReachedDestinationRef.current?.();
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [hasActiveRoute, stage, rideId]);

  const { driverStart, pickup: pickupPt, dropoff: dropoffPt, leg1PathD, leg2PathD } =
    TAWSEELA_ROUTE_GEOMETRY;

  const pulseBgClass =
    stage === 'arrived'
      ? 'bg-emerald-500/35'
      : stage === 'in-progress'
      ? 'bg-[#F5820D]/35'
      : 'bg-[#1CB5AE]/35';

  const statusBadgeText =
    stage === 'arriving'
      ? isAr
        ? 'في الطريق إليك'
        : 'Driver En Route'
      : stage === 'arrived'
      ? isAr
        ? 'وصل السائق'
        : 'Driver Arrived'
      : stage === 'in-progress'
      ? isAr
        ? 'جاري التوصيل'
        : 'In Progress'
      : stage === 'completed'
      ? isAr
        ? 'وصلت للوجهة'
        : 'Arrived at Dropoff'
      : stage === 'matching'
      ? isAr
        ? 'تم تعيين الكابتن'
        : 'Captain Matched'
      : isAr
      ? 'معاينة المسار'
      : 'Route Preview';

  const statusDotClass =
    stage === 'arrived' || stage === 'completed'
      ? 'bg-emerald-500'
      : stage === 'in-progress'
      ? 'bg-[#F5820D]'
      : 'bg-[#0E6B6D]';

  return (
    <div
      ref={containerRef}
      dir="ltr"
      data-testid="simulated-route-map"
      data-stage={stage ?? 'idle'}
      className="relative w-full h-full min-h-[360px] lg:min-h-[520px] rounded-2xl overflow-hidden border border-[#D8D0BC] bg-[#F2EDE0] select-none tawseela-gpu-layer"
    >
      <svg
        direction="ltr"
        viewBox="0 0 500 500"
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={isAr ? 'خريطة تتبع الرحلة التفاعلية' : 'Interactive Live Trip Map'}
      >
        {/* Warm Cartographic Base */}
        <rect width="500" height="500" fill="#F2EDE0" />

        {/* Urban City Blocks */}
        <g fill="#EAE3D2" opacity="0.72">
          <rect x="26" y="138" width="54" height="44" rx="6" />
          <rect x="176" y="72" width="76" height="48" rx="8" />
          <rect x="274" y="96" width="66" height="58" rx="8" />
          <rect x="206" y="218" width="58" height="44" rx="6" />
          <rect x="74" y="256" width="72" height="48" rx="8" />
          <rect x="292" y="344" width="64" height="46" rx="8" />
        </g>

        {/* Parks */}
        <polygon points="40,42 138,28 152,106 52,116" fill="#DFE5CE" />
        <polygon points="330,184 426,170 436,252 342,262" fill="#DFE5CE" />
        <polygon points="158,332 232,318 242,380 170,390" fill="#DFE5CE" />

        {/* Nile River Channels */}
        <path
          d="M-20 368 Q75 348 128 394 T260 422 T418 450 T520 426"
          fill="none"
          stroke="#C8E2EC"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M362 -20 Q344 82 388 134 T434 238"
          fill="none"
          stroke="#C8E2EC"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Road Grid Network */}
        <g stroke="#E2DAC6" strokeWidth="7" fill="none" strokeLinecap="round">
          <path d="M-20 98 L520 42" />
          <path d="M-20 184 L520 264" />
          <path d="M-20 296 L520 172" />
          <path d="M78 -20 L156 520" />
          <path d="M212 -20 L138 520" />
          <path d="M296 -20 L346 520" />
          <path d="M432 -20 L386 520" />
          <path d="M28 432 L492 326" />
        </g>

        {/* Idle Brand Watermark */}
        {!hasActiveRoute && (
          <g transform="translate(250, 245)" opacity="0.92" direction="ltr">
            <text
              x="-24"
              y="10"
              textAnchor="end"
              direction="ltr"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="44"
              fill="#0B7D7F"
            >
              TawV
            </text>
            <path
              d="M-4 -32 L-22 2 L-8 2 L-24 36 L10 -6 L-6 -6 L14 -32 Z"
              fill="#FFB017"
            />
            <text
              x="14"
              y="10"
              textAnchor="start"
              direction="ltr"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="44"
              fill="#78B044"
            >
              eela
            </text>
          </g>
        )}

        {/* Active Route Layers */}
        {hasActiveRoute && (
          <g>
            {/* LEG 1: Driver Start -> Customer Pickup (shown once a ride is matched/active) */}
            {isTrackingActiveRide && (
              <g data-testid="route-leg1-group">
                {/* Soft road casing */}
                <path
                  d={leg1PathD}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                {/* Vivid remaining approach route */}
                <path
                  ref={leg1PathRef}
                  d={leg1PathD}
                  fill="none"
                  stroke="#1CB5AE"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray="10 7"
                />
                {/* Faded traversed portion behind the car (mutated via strokeDashoffset in rAF) */}
                <path
                  ref={leg1TraversedRef}
                  d={leg1PathD}
                  fill="none"
                  stroke="#B8C7C4"
                  strokeWidth="6.5"
                  strokeLinecap="butt"
                  opacity="0"
                />
              </g>
            )}

            {/* Hidden Leg 1 geometry path during route preview so refs stay non-null */}
            {!isTrackingActiveRide && (
              <path
                ref={leg1PathRef}
                d={leg1PathD}
                fill="none"
                stroke="none"
                aria-hidden="true"
              />
            )}

            {/* LEG 2: Customer Pickup -> Final Dropoff */}
            <g data-testid="route-leg2-group">
              {/* Road casing */}
              <path
                d={leg2PathD}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="11"
                strokeLinecap="round"
                opacity="0.88"
              />
              {/* Vivid primary trip route */}
              <path
                ref={leg2PathRef}
                d={leg2PathD}
                fill="none"
                stroke="#0E6B6D"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              {/* Warm amber directional center highlight */}
              <path
                d={leg2PathD}
                fill="none"
                stroke="#F5820D"
                strokeWidth="2.6"
                strokeDasharray="10 10"
                strokeLinecap="round"
                opacity={stage === 'completed' ? 0.2 : 0.85}
              />
              {/* Faded traversed portion behind the car (mutated via strokeDashoffset in rAF) */}
              <path
                ref={leg2TraversedRef}
                d={leg2PathD}
                fill="none"
                stroke="#B8C7C4"
                strokeWidth="7.4"
                strokeLinecap="butt"
                opacity="0"
              />
            </g>

            {/* Driver Origin Dot (Start of Leg 1) */}
            {isTrackingActiveRide && (
              <g
                transform={`translate(${driverStart.x}, ${driverStart.y})`}
                aria-label={isAr ? 'نقطة انطلاق السائق' : 'Driver start point'}
              >
                <circle r="10" fill="#1CB5AE" opacity="0.2" />
                <circle
                  r="5.5"
                  fill="#0E6B6D"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                />
              </g>
            )}

            {/* Customer Pickup Pin */}
            <g transform={`translate(${pickupPt.x - 16}, ${pickupPt.y - 42})`}>
              {(stage === 'arriving' || stage === 'arrived') && (
                <circle
                  cx="16"
                  cy="42"
                  r="14"
                  fill={stage === 'arrived' ? '#10B981' : '#1CB5AE'}
                  opacity="0.24"
                />
              )}
              <ellipse
                cx="16"
                cy="42"
                rx="9"
                ry="3.5"
                fill="#072E33"
                opacity="0.26"
              />
              <path
                d="M16 0 C7.2 0 0 7.2 0 16 C0 27.5 16 41 16 41 C16 41 32 27.5 32 16 C32 7.2 24.8 0 16 0 Z"
                fill="#072E33"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
              <circle cx="16" cy="15.5" r="5.5" fill="#1CB5AE" />
            </g>

            {/* Final Dropoff Pin */}
            <g transform={`translate(${dropoffPt.x - 16}, ${dropoffPt.y - 42})`}>
              {stage === 'completed' && (
                <circle
                  cx="16"
                  cy="42"
                  r="15"
                  fill="#F5820D"
                  opacity="0.28"
                />
              )}
              <ellipse
                cx="16"
                cy="42"
                rx="9"
                ry="3.5"
                fill="#072E33"
                opacity="0.26"
              />
              <path
                d="M16 0 C7.2 0 0 7.2 0 16 C0 27.5 16 41 16 41 C16 41 32 27.5 32 16 C32 7.2 24.8 0 16 0 Z"
                fill="#F5820D"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
              <circle cx="16" cy="15.5" r="5.5" fill="#072E33" />
            </g>
          </g>
        )}
      </svg>

      {/* Isolated 60fps GPU-Composited Top-Down Car Overlay (Zero React Re-Renders per Frame) */}
      {hasActiveRoute && (
        <div
          ref={carNodeRef}
          data-testid="animated-map-car"
          data-stage={stage ?? 'preview'}
          data-leg={stage === 'in-progress' || stage === 'completed' ? 'leg2' : 'leg1'}
          data-progress="0.000"
          data-heading="125"
          data-moving="false"
          aria-label={isAr ? 'موقع السيارة المباشر على المسار' : 'Live vehicle on route'}
          className="absolute top-0 left-0 w-14 h-14 z-20 pointer-events-none flex items-center justify-center will-change-transform"
        >
          {/* Subtle Concentric Pulse Ring */}
          <span
            className={`absolute w-11 h-11 rounded-full ${pulseBgClass} ${
              stage === 'completed' ? 'opacity-25' : 'tawseela-car-pulse-ring'
            }`}
          />
          <span
            className="relative z-10 flex items-center justify-center"
          >
            <TopDownCarSvg
              accentColor={accentColor}
              isLuxury={isLuxury}
              isStoppedAtPin={stage === 'arrived' || stage === 'completed'}
            />
          </span>
        </div>
      )}

      {/* Top Live Tracking Status & Countdown Strip (DOM-ref updated, zero per-frame re-renders) */}
      {hasActiveRoute && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none"
        >
          <div className="bg-white/94 backdrop-blur-sm border border-[#D8D0BC] rounded-xl px-3 py-1.5 shadow-sm inline-flex items-center gap-2 text-xs font-bold text-[#072E33]">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass} ${
                stage === 'arriving' || stage === 'in-progress'
                  ? 'animate-pulse'
                  : ''
              }`}
            />
            <span>{statusBadgeText}</span>
          </div>

          {isTrackingActiveRide && (
            <div
              data-testid="map-live-telemetry-chip"
              className="bg-[#072E33]/92 backdrop-blur-sm text-white rounded-xl px-3 py-1.5 shadow-sm inline-flex items-center gap-2.5 text-xs tabular-nums"
            >
              <span
                ref={hudEtaRef}
                data-testid="map-live-eta"
                className="font-bold text-[#FBBF24]"
              >
                {stage === 'arrived'
                  ? isAr
                    ? 'وصل السائق'
                    : 'Arrived'
                  : stage === 'completed'
                  ? isAr
                    ? 'اكتملت الرحلة'
                    : 'Completed'
                  : formatCountdownClock(
                      (stage === 'in-progress'
                        ? estimate.durationMinutes
                        : estimate.etaMinutes) * 60
                    )}
              </span>
              <span className="text-white/35">|</span>
              <span
                ref={hudDistRef}
                data-testid="map-live-distance"
                className="text-[#D4ECE9]"
              >
                {stage === 'arrived' || stage === 'completed'
                  ? '0.0 km'
                  : `${estimate.distanceKm.toFixed(1)} km`}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Clean Route Legend Overlay */}
      {hasActiveRoute && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="absolute bottom-3 inset-x-3 z-20 bg-white/94 backdrop-blur-sm border border-[#D8D0BC] rounded-xl px-3.5 py-2.5 flex flex-col gap-1 text-xs shadow-sm"
        >
          <div className="flex items-center gap-2 text-[#072E33]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0E6B6D] shrink-0" />
            <span className="font-semibold truncate">{pickup}</span>
          </div>
          <div className="flex items-center gap-2 text-[#476467]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F5820D] shrink-0" />
            <span className="truncate">{destination}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const SimulatedRouteMap = React.memo(SimulatedRouteMapInner);
SimulatedRouteMap.displayName = 'SimulatedRouteMap';
