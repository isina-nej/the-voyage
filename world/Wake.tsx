"use client";

import { Trail } from "@react-three/drei";

const FOAM = "#eef6f2";

/**
 * Two stern trails sampling real per-frame position — not a static texture (section 51/14).
 * Because samples cluster together when the ship slows and spread out when it speeds up,
 * length/density read as speed-responsive for free; the U-turn's lateral arc bends the
 * trail into a real curve since it's just recorded world-space history.
 */
export function Wake() {
  return (
    <>
      <Trail width={2.4} length={9} decay={1.1} color={FOAM} attenuation={(t) => t * t}>
        <mesh position={[-1.9, -0.25, -6.6]} visible={false}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
      </Trail>
      <Trail width={2.4} length={9} decay={1.1} color={FOAM} attenuation={(t) => t * t}>
        <mesh position={[1.9, -0.25, -6.6]} visible={false}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
      </Trail>
    </>
  );
}
