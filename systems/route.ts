import * as THREE from "three";
import { ROUTE_POINTS } from "@/data/journey";
import { driftNoise } from "@/utils/math";

/**
 * The route is a THREE.CatmullRomCurve3 over ROUTE_POINTS — arc-length parametrized via
 * getPointAt, so progress-t maps to roughly uniform world distance. Wander noise + wave
 * drift are layered on top by the caller (ShipController); this module only owns the
 * "broad navigation spline" (see architecture doc section 32).
 */
export const routeCurve = new THREE.CatmullRomCurve3(
  ROUTE_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false,
  "catmullrom",
  0.4
);

export function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/** Base spline position at t, with a subtle low-frequency lateral wander baked in. */
export function routePointAt(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const ct = clamp01(t);
  routeCurve.getPointAt(ct, out);

  const tangent = routeCurve.getTangentAt(ct);
  const right = _right.set(tangent.z, 0, -tangent.x).normalize();
  const wander = driftNoise(t * 14, 3.1) * 3.5;
  out.addScaledVector(right, wander);
  return out;
}

const _right = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

/**
 * Desired heading (radians, atan2 convention around Y) computed from a look-ahead point in
 * the given travel direction — never from the instantaneous tangent, so the ship steers
 * toward where it's going rather than snapping to the curve's local slope (section 32/34).
 */
export function desiredHeadingAt(
  t: number,
  lookAheadDelta: number,
  travelDirection: 1 | -1
): number {
  const t0 = clamp01(t);
  let hereT = t0;
  let aheadT = t0 + lookAheadDelta * travelDirection;

  // Near either end, `t + delta` clamps back onto `t` itself — same point, degenerate
  // heading (used to collapse to 0 right as the ship reaches the final island). Sample
  // the pair from behind instead, still oriented the same way, so it stays valid.
  if (aheadT < 0 || aheadT > 1) {
    hereT = clamp01(t0 - lookAheadDelta * travelDirection);
    aheadT = t0;
  } else {
    aheadT = clamp01(aheadT);
  }

  const here = routePointAt(hereT, _tmpHere);
  const ahead = routePointAt(aheadT, _lookAt);
  const dx = ahead.x - here.x;
  const dz = ahead.z - here.z;
  if (Math.abs(dx) < 1e-5 && Math.abs(dz) < 1e-5) return 0;
  return Math.atan2(dx, dz);
}

const _tmpHere = new THREE.Vector3();
const _tangentScratch = new THREE.Vector3();

/** Perpendicular-to-travel unit vector at t — used to apply lateral offsets (wander, U-turn bulge). */
export function routeRightAt(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const tangent = routeCurve.getTangentAt(clamp01(t), _tangentScratch);
  return out.set(tangent.z, 0, -tangent.x).normalize();
}
