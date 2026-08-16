import { WAVES } from "./waveParams";

const TWO_PI = Math.PI * 2;

/**
 * CPU-side mirror of the vertex shader's Gerstner sum. Cheap (4 waves, called a few
 * times/frame for ship + camera) so there's no need to read displacement back from the GPU.
 */
export function sampleWaveHeight(x: number, z: number, t: number): number {
  let y = 0;
  for (const w of WAVES) {
    const k = TWO_PI / w.wavelength;
    const phase = k * (w.dirX * x + w.dirZ * z) - w.speed * t;
    y += w.steepness * (w.wavelength / TWO_PI) * Math.sin(phase);
  }
  return y;
}

/** Finite-difference slope at (x, z), used to derive ship pitch/roll. */
export function sampleWaveSlope(
  x: number,
  z: number,
  t: number,
  eps = 0.6
): { dx: number; dz: number } {
  const hL = sampleWaveHeight(x - eps, z, t);
  const hR = sampleWaveHeight(x + eps, z, t);
  const hB = sampleWaveHeight(x, z - eps, t);
  const hF = sampleWaveHeight(x, z + eps, t);
  return { dx: (hR - hL) / (2 * eps), dz: (hF - hB) / (2 * eps) };
}
