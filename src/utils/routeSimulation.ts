import type { ActiveRideStage, RideEstimate } from '../types/tawseela.ts';

export interface Point2D {
  x: number;
  y: number;
}

export interface RouteGeometry {
  viewBoxWidth: number;
  viewBoxHeight: number;
  driverStart: Point2D;
  pickup: Point2D;
  dropoff: Point2D;
  /** Cubic Bezier SVG path: Driver Start -> Customer Pickup */
  leg1PathD: string;
  /** Cubic Bezier SVG path: Customer Pickup -> Final Dropoff */
  leg2PathD: string;
  /** Full combined route for overview rendering */
  fullPathD: string;
}

export interface LiveTripTelemetry {
  stage: ActiveRideStage;
  leg: 'leg1' | 'leg2';
  progress: number;
  progressPercent: number;
  remainingSeconds: number;
  remainingMinutes: number;
  remainingDistanceKm: number;
  headingDeg: number;
  isMoving: boolean;
}

/**
 * Safe-margined cartographic route coordinates inside a 500x500 viewBox.
 * All endpoints remain inside x∈[92, 412] and y∈[106, 366] so they stay visible
 * across desktop, tablet, and mobile aspect ratios with preserveAspectRatio="xMidYMid slice".
 */
export const TAWSEELA_ROUTE_GEOMETRY: RouteGeometry = {
  viewBoxWidth: 500,
  viewBoxHeight: 500,
  driverStart: { x: 96, y: 122 },
  pickup: { x: 174, y: 196 },
  dropoff: { x: 404, y: 334 },
  // Leg 1: Sweeping curve from northwest avenue down & east into customer pickup
  leg1PathD:
    'M 96 122 C 138 110, 168 128, 148 160 C 136 179, 152 198, 174 196',
  // Leg 2: Multi-bend urban boulevard from customer pickup across the district to dropoff
  leg2PathD:
    'M 174 196 C 228 186, 248 232, 274 268 C 302 306, 344 272, 376 298 C 392 311, 398 322, 404 334',
  fullPathD:
    'M 96 122 C 138 110, 168 128, 148 160 C 136 179, 152 198, 174 196 C 228 186, 248 232, 274 268 C 302 306, 344 272, 376 298 C 392 311, 398 322, 404 334',
};

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Computes clockwise rotation angle in degrees for a top-down car SVG
 * whose front/headlights point upward (-Y axis at 0°).
 *
 * - Up (0, -1)    -> 0°
 * - Right (1, 0)  -> 90°
 * - Down (0, 1)   -> 180°
 * - Left (-1, 0)  -> 270°
 */
export function computeBearingDegrees(from: Point2D, to: Point2D): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
    return 0;
  }
  const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return ((rawDeg % 360) + 360) % 360;
}

/**
 * Shortest-arc angular delta in [-180, 180] so car rotation never flips 350° across 0°/360°.
 */
export function shortestAngleDelta(currentDeg: number, targetDeg: number): number {
  const diff = ((targetDeg - currentDeg + 540) % 360) - 180;
  return diff;
}

/**
 * Smoothly interpolates heading angle along the shortest arc.
 */
export function interpolateBearingDegrees(
  currentDeg: number,
  targetDeg: number,
  factor: number
): number {
  const t = clamp01(factor);
  const delta = shortestAngleDelta(currentDeg, targetDeg);
  const next = currentDeg + delta * t;
  return ((next % 360) + 360) % 360;
}

/**
 * Subtle ease-in-out curve for realistic acceleration from stops and smooth braking at pins.
 * Keeps cruising velocity natural across the middle 80% of the trip.
 */
export function easeVehicleProgress(t: number): number {
  const p = clamp01(t);
  // Gentle 75% linear + 25% smoothstep blend so speed feels steady on the road
  // while smoothly accelerating at start and decelerating into arrival.
  const smooth = p * p * (3 - 2 * p);
  return clamp01(p * 0.72 + smooth * 0.28);
}

/**
 * Maps an SVG viewBox point to container pixel coordinates under
 * preserveAspectRatio="xMidYMid slice".
 */
export function mapViewBoxPointToContainerPx(
  point: Point2D,
  containerWidth: number,
  containerHeight: number,
  viewBoxWidth = TAWSEELA_ROUTE_GEOMETRY.viewBoxWidth,
  viewBoxHeight = TAWSEELA_ROUTE_GEOMETRY.viewBoxHeight
): Point2D {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { x: 0, y: 0 };
  }
  const scale = Math.max(containerWidth / viewBoxWidth, containerHeight / viewBoxHeight);
  const offsetX = (containerWidth - viewBoxWidth * scale) / 2;
  const offsetY = (containerHeight - viewBoxHeight * scale) / 2;
  return {
    x: point.x * scale + offsetX,
    y: point.y * scale + offsetY,
  };
}

/**
 * Simulation duration per active moving stage (in milliseconds).
 * Tuned for responsive, realistic visual tracking without feeling rushed or sluggish.
 */
export function getStageSimulationDurationMs(stage?: ActiveRideStage): number {
  if (stage === 'arriving') return 10500;
  if (stage === 'in-progress') return 14500;
  return 0;
}

/**
 * Estimates driver approach distance (km) from base ETA when no separate approach metric exists.
 */
export function deriveApproachDistanceKm(etaMinutes: number): number {
  const safeEta = Number.isFinite(etaMinutes) && etaMinutes > 0 ? etaMinutes : 4;
  return Number(Math.max(0.8, safeEta * 0.45).toFixed(1));
}

/**
 * Computes live countdown ETA and remaining distance for the active tracking card & map HUD.
 */
export function computeLiveTripTelemetry(
  stage: ActiveRideStage,
  rawProgress: number,
  baseEstimate: Pick<RideEstimate, 'etaMinutes' | 'durationMinutes' | 'distanceKm'>,
  headingDeg = 0
): LiveTripTelemetry {
  const progress = clamp01(rawProgress);
  const approachTotalKm = deriveApproachDistanceKm(baseEstimate.etaMinutes);
  const approachTotalSec = Math.max(60, Math.round(baseEstimate.etaMinutes * 60));
  const tripTotalSec = Math.max(120, Math.round(baseEstimate.durationMinutes * 60));
  const tripTotalKm = Math.max(0.5, baseEstimate.distanceKm);

  if (stage === 'matching') {
    return {
      stage,
      leg: 'leg1',
      progress: 0,
      progressPercent: 0,
      remainingSeconds: approachTotalSec,
      remainingMinutes: Math.max(1, Math.round(baseEstimate.etaMinutes)),
      remainingDistanceKm: approachTotalKm,
      headingDeg,
      isMoving: false,
    };
  }

  if (stage === 'arriving') {
    const remainingRatio = clamp01(1 - progress);
    const remainingSeconds = Math.max(0, Math.round(approachTotalSec * remainingRatio));
    const remainingMinutes =
      remainingSeconds === 0 ? 0 : Math.max(1, Math.ceil(remainingSeconds / 60));
    const remainingDistanceKm = Number((approachTotalKm * remainingRatio).toFixed(1));
    return {
      stage,
      leg: 'leg1',
      progress,
      progressPercent: Math.round(progress * 100),
      remainingSeconds,
      remainingMinutes,
      remainingDistanceKm,
      headingDeg,
      isMoving: progress < 1,
    };
  }

  if (stage === 'arrived') {
    return {
      stage,
      leg: 'leg1',
      progress: 1,
      progressPercent: 100,
      remainingSeconds: 0,
      remainingMinutes: 0,
      remainingDistanceKm: 0,
      headingDeg,
      isMoving: false,
    };
  }

  if (stage === 'in-progress') {
    const remainingRatio = clamp01(1 - progress);
    const remainingSeconds = Math.max(0, Math.round(tripTotalSec * remainingRatio));
    const remainingMinutes =
      remainingSeconds === 0 ? 0 : Math.max(1, Math.ceil(remainingSeconds / 60));
    const remainingDistanceKm = Number((tripTotalKm * remainingRatio).toFixed(1));
    return {
      stage,
      leg: 'leg2',
      progress,
      progressPercent: Math.round(progress * 100),
      remainingSeconds,
      remainingMinutes,
      remainingDistanceKm,
      headingDeg,
      isMoving: progress < 1,
    };
  }

  return {
    stage: 'completed',
    leg: 'leg2',
    progress: 1,
    progressPercent: 100,
    remainingSeconds: 0,
    remainingMinutes: 0,
    remainingDistanceKm: 0,
    headingDeg,
    isMoving: false,
  };
}

/**
 * Formats remaining countdown seconds as MM:SS for crisp live ETA readout.
 */
export function formatCountdownClock(remainingSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(remainingSeconds) ? remainingSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Throttling comparator so parent React state only updates when user-visible telemetry
 * actually changes (avoiding 60fps parent re-renders).
 */
export function hasVisibleTelemetryChanged(
  prev: LiveTripTelemetry | null,
  next: LiveTripTelemetry
): boolean {
  if (!prev) return true;
  if (prev.stage !== next.stage) return true;
  if (prev.leg !== next.leg) return true;
  if (prev.isMoving !== next.isMoving) return true;
  if (prev.remainingMinutes !== next.remainingMinutes) return true;
  if (prev.remainingDistanceKm !== next.remainingDistanceKm) return true;
  // Emit at most every 5 seconds of simulated clock delta to keep countdown smooth & ultra-light
  if (Math.floor(prev.remainingSeconds / 5) !== Math.floor(next.remainingSeconds / 5)) {
    return true;
  }
  return false;
}
