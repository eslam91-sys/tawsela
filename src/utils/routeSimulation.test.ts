import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAWSEELA_ROUTE_GEOMETRY,
  clamp01,
  computeBearingDegrees,
  computeLiveTripTelemetry,
  easeVehicleProgress,
  formatCountdownClock,
  getStageSimulationDurationMs,
  hasVisibleTelemetryChanged,
  interpolateBearingDegrees,
  mapViewBoxPointToContainerPx,
  shortestAngleDelta,
} from './routeSimulation.ts';

test('computeBearingDegrees maps all 4 cardinal directions for an up-facing top-down car SVG', () => {
  assert.equal(computeBearingDegrees({ x: 0, y: 10 }, { x: 0, y: 0 }), 0); // Up
  assert.equal(computeBearingDegrees({ x: 0, y: 0 }, { x: 10, y: 0 }), 90); // Right
  assert.equal(computeBearingDegrees({ x: 0, y: 0 }, { x: 0, y: 10 }), 180); // Down
  assert.equal(computeBearingDegrees({ x: 10, y: 0 }, { x: 0, y: 0 }), 270); // Left
  // Diagonal SE (+x, +y) -> 135°
  assert.equal(Math.round(computeBearingDegrees({ x: 0, y: 0 }, { x: 10, y: 10 })), 135);
});

test('shortestAngleDelta and interpolateBearingDegrees avoid 360-degree wrap jumps', () => {
  assert.equal(shortestAngleDelta(350, 10), 20);
  assert.equal(shortestAngleDelta(10, 350), -20);

  const midForward = interpolateBearingDegrees(350, 10, 0.5);
  assert.equal(Math.round(midForward), 0);

  const midBackward = interpolateBearingDegrees(10, 350, 0.5);
  assert.equal(Math.round(midBackward), 0);
});

test('easeVehicleProgress is bounded and monotonically increasing from 0 to 1', () => {
  assert.equal(easeVehicleProgress(-0.2), 0);
  assert.equal(easeVehicleProgress(0), 0);
  assert.equal(easeVehicleProgress(1), 1);
  assert.equal(easeVehicleProgress(1.5), 1);

  let prev = -1;
  for (let i = 0; i <= 20; i += 1) {
    const val = easeVehicleProgress(i / 20);
    assert.ok(val >= prev, `Expected monotonic progress at step ${i}`);
    prev = val;
  }
});

test('mapViewBoxPointToContainerPx matches xMidYMid slice projection accurately', () => {
  const centerSquare = mapViewBoxPointToContainerPx({ x: 250, y: 250 }, 500, 500);
  assert.deepEqual(centerSquare, { x: 250, y: 250 });

  // Wide container 600x400 -> scale = 1.2, offsetX = 0, offsetY = -100
  const centerWide = mapViewBoxPointToContainerPx({ x: 250, y: 250 }, 600, 400);
  assert.deepEqual(centerWide, { x: 300, y: 200 });

  // Route endpoints stay comfortably inside both desktop (480x540) and mobile (390x340) containers
  const { driverStart, pickup, dropoff } = TAWSEELA_ROUTE_GEOMETRY;
  for (const pt of [driverStart, pickup, dropoff]) {
    const desktopPx = mapViewBoxPointToContainerPx(pt, 480, 540);
    assert.ok(desktopPx.x > 20 && desktopPx.x < 460);
    assert.ok(desktopPx.y > 20 && desktopPx.y < 520);

    const mobilePx = mapViewBoxPointToContainerPx(pt, 390, 340);
    assert.ok(mobilePx.x > 20 && mobilePx.x < 370);
    assert.ok(mobilePx.y > 20 && mobilePx.y < 320);
  }
});

test('computeLiveTripTelemetry counts down ETA & distance monotonically during arriving and in-progress', () => {
  const base = { etaMinutes: 5, durationMinutes: 18, distanceKm: 12.4 };

  const startArriving = computeLiveTripTelemetry('arriving', 0, base, 90);
  const midArriving = computeLiveTripTelemetry('arriving', 0.5, base, 110);
  const endArriving = computeLiveTripTelemetry('arriving', 1, base, 120);

  assert.equal(startArriving.leg, 'leg1');
  assert.equal(startArriving.isMoving, true);
  assert.ok(startArriving.remainingSeconds > midArriving.remainingSeconds);
  assert.ok(startArriving.remainingDistanceKm > midArriving.remainingDistanceKm);
  assert.equal(endArriving.remainingSeconds, 0);
  assert.equal(endArriving.remainingDistanceKm, 0);
  assert.equal(endArriving.isMoving, false);

  const arrived = computeLiveTripTelemetry('arrived', 1, base, 120);
  assert.equal(arrived.isMoving, false);
  assert.equal(arrived.remainingMinutes, 0);
  assert.equal(arrived.remainingDistanceKm, 0);

  const startTrip = computeLiveTripTelemetry('in-progress', 0, base, 130);
  const midTrip = computeLiveTripTelemetry('in-progress', 0.5, base, 145);
  const doneTrip = computeLiveTripTelemetry('completed', 1, base, 160);

  assert.equal(startTrip.leg, 'leg2');
  assert.equal(startTrip.remainingDistanceKm, 12.4);
  assert.equal(midTrip.remainingDistanceKm, 6.2);
  assert.ok(startTrip.remainingMinutes > midTrip.remainingMinutes);
  assert.equal(doneTrip.isMoving, false);
  assert.equal(doneTrip.remainingDistanceKm, 0);
});

test('hasVisibleTelemetryChanged throttles high-frequency frame updates', () => {
  const base = { etaMinutes: 4, durationMinutes: 15, distanceKm: 10 };
  const t1 = computeLiveTripTelemetry('arriving', 0.1, base, 90);
  const t2 = computeLiveTripTelemetry('arriving', 0.102, base, 91.5);
  const t3 = computeLiveTripTelemetry('arriving', 0.25, base, 115);

  assert.equal(hasVisibleTelemetryChanged(null, t1), true);
  assert.equal(hasVisibleTelemetryChanged(t1, t2), false);
  assert.equal(hasVisibleTelemetryChanged(t1, t3), true);
  assert.equal(formatCountdownClock(125), '2:05');
  assert.equal(clamp01(Number.NaN), 0);
  assert.ok(getStageSimulationDurationMs('arriving') > 0);
  assert.ok(getStageSimulationDurationMs('in-progress') > getStageSimulationDurationMs('arriving'));
  assert.equal(getStageSimulationDurationMs('arrived'), 0);
});
