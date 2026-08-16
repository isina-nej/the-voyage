import * as THREE from "three";

/** Shortest-path angle damp — THREE.MathUtils.damp doesn't wrap at +/-PI, so heading needs its own. */
export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  const delta = wrapAngle(target - current);
  return current + damp(0, delta, lambda, dt);
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export const damp = THREE.MathUtils.damp;
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic sum-of-sines pseudo-noise — cheap, seedable, good enough for subtle wander/drift. */
export function driftNoise(t: number, seed = 0): number {
  return (
    Math.sin(t * 0.9 + seed) * 0.5 +
    Math.sin(t * 2.3 + seed * 1.7) * 0.3 +
    Math.sin(t * 5.1 + seed * 3.1) * 0.2
  );
}
