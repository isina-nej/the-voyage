/**
 * Minimal boids flock — separation + cohesion + alignment + seek-target + wind drift.
 * Deliberately simple (no spatial partitioning): flocks in this experience top out
 * around 8-10 members, an O(n^2) neighbor scan is nowhere near the cost budget.
 */
export type Boid = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number; // wing-flap phase offset so birds don't flap in unison
};

export function createFlock(count: number, center: [number, number, number]): Boid[] {
  const flock: Boid[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    flock.push({
      x: center[0] + Math.cos(angle) * 6,
      y: center[1] + Math.random() * 2,
      z: center[2] + Math.sin(angle) * 6,
      vx: (Math.random() - 0.5) * 2,
      vy: 0,
      vz: (Math.random() - 0.5) * 2,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return flock;
}

const SEPARATION_RADIUS = 3.5;
const NEIGHBOR_RADIUS = 9;
const MAX_SPEED = 7;

export function stepFlock(
  flock: Boid[],
  target: [number, number, number],
  windX: number,
  dt: number
) {
  for (let i = 0; i < flock.length; i++) {
    const b = flock[i];
    let sepX = 0,
      sepZ = 0;
    let cohX = 0,
      cohZ = 0;
    let aliX = 0,
      aliZ = 0;
    let neighbors = 0;

    for (let j = 0; j < flock.length; j++) {
      if (i === j) continue;
      const o = flock[j];
      const dx = b.x - o.x;
      const dy = b.y - o.y;
      const dz = b.z - o.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < SEPARATION_RADIUS && dist > 0.001) {
        sepX += dx / dist;
        sepZ += dz / dist;
      }
      if (dist < NEIGHBOR_RADIUS) {
        cohX += o.x;
        cohZ += o.z;
        aliX += o.vx;
        aliZ += o.vz;
        neighbors++;
      }
    }

    let steerX = (target[0] - b.x) * 0.02 + sepX * 0.9;
    const steerY = (target[1] - b.y) * 0.03;
    let steerZ = (target[2] - b.z) * 0.02 + sepZ * 0.9;

    if (neighbors > 0) {
      steerX += (cohX / neighbors - b.x) * 0.015 + (aliX / neighbors - b.vx) * 0.05;
      steerZ += (cohZ / neighbors - b.z) * 0.015 + (aliZ / neighbors - b.vz) * 0.05;
    }

    steerX += windX * 0.4;

    b.vx = (b.vx + steerX * dt) * 0.98;
    b.vy = (b.vy + steerY * dt) * 0.98;
    b.vz = (b.vz + steerZ * dt) * 0.98;

    const speed = Math.hypot(b.vx, b.vy, b.vz);
    if (speed > MAX_SPEED) {
      const s = MAX_SPEED / speed;
      b.vx *= s;
      b.vy *= s;
      b.vz *= s;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.phase += dt * (7 + (i % 3)); // per-bird flap-rate offset, avoids unison flapping
  }
}
