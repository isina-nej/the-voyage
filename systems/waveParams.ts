/**
 * Single source of truth for the Gerstner wave stack — consumed by both the ocean
 * fragment/vertex shader (as uniforms) and the CPU sampler in wave.ts (ship buoyancy).
 * Directions are pre-normalized so both sides skip re-normalizing per sample.
 */
export type WaveParam = {
  dirX: number;
  dirZ: number;
  steepness: number;
  wavelength: number;
  speed: number;
};

function normalizedDir(x: number, z: number): [number, number] {
  const len = Math.hypot(x, z) || 1;
  return [x / len, z / len];
}

const raw: Omit<WaveParam, "dirX" | "dirZ">[] = [
  { steepness: 0.32, wavelength: 48, speed: 1.6 },
  { steepness: 0.22, wavelength: 27, speed: 2.3 },
  { steepness: 0.16, wavelength: 15, speed: 3.1 },
  { steepness: 0.1, wavelength: 8, speed: 4.2 },
];

const dirs: [number, number][] = [
  normalizedDir(1, 0.25),
  normalizedDir(0.6, -1),
  normalizedDir(-0.8, 0.5),
  normalizedDir(0.3, 0.95),
];

export const WAVES: WaveParam[] = raw.map((w, i) => ({
  ...w,
  dirX: dirs[i][0],
  dirZ: dirs[i][1],
}));

export const WAVE_AMPLITUDE_SUM = WAVES.reduce(
  (sum, w) => sum + w.steepness * (w.wavelength / (2 * Math.PI)),
  0
);
