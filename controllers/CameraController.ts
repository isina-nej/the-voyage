import * as THREE from "three";
import { damp } from "@/utils/math";
import type { ShipController } from "./ShipController";
import type { CameraState } from "./journeyStore";

type Profile = { behind: number; height: number; side: number; fov: number; lambda: number };

// Deliberately off-center (section 3) — "side" biases framing left/right of the ship rather
// than a locked dead-center follow-cam. WIDE_OCEAN/STORM/FINAL_APPROACH/DOCKED join once
// those scenes exist (later phases); this slice covers the four states the vertical slice needs.
const PROFILES: Record<CameraState, Profile> = {
  FOLLOW: { behind: 34, height: 23, side: 9, fov: 42, lambda: 2.1 },
  PROJECT_APPROACH: { behind: 25, height: 16, side: -7, fov: 37, lambda: 1.6 },
  PASSING_SHIP: { behind: 38, height: 25, side: 13, fov: 44, lambda: 1.8 },
  REVERSING: { behind: 44, height: 29, side: 0, fov: 46, lambda: 1.15 },
};

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();

export class CameraController {
  lookAt = new THREE.Vector3(0, 0, -1);
  private fov = 42;

  update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    ship: ShipController,
    state: CameraState,
    progress: number,
    pointer: { x: number; y: number },
    reducedMotion: boolean
  ) {
    const profile = PROFILES[state];

    // Slow deterministic sway of composition bias so framing isn't frozen for the whole
    // voyage — not random per-frame, just a very low-frequency function of progress.
    const sideBias = reducedMotion ? 0 : Math.sin(progress * 11 + 1.3) * 6;

    _forward.set(Math.sin(ship.heading), 0, Math.cos(ship.heading));
    _right.set(Math.cos(ship.heading), 0, -Math.sin(ship.heading));
    _up.set(0, profile.height, 0);

    _desiredPos
      .copy(ship.position)
      .addScaledVector(_forward, -profile.behind)
      .addScaledVector(_right, profile.side + sideBias)
      .add(_up);

    _desiredLookAt.copy(ship.position).addScaledVector(_forward, 14);
    const parallax = reducedMotion ? 0 : 3.2;
    _desiredLookAt.x += pointer.x * parallax;
    _desiredLookAt.y += pointer.y * parallax * 0.5;

    camera.position.x = damp(camera.position.x, _desiredPos.x, profile.lambda, dt);
    camera.position.y = damp(camera.position.y, _desiredPos.y, profile.lambda, dt);
    camera.position.z = damp(camera.position.z, _desiredPos.z, profile.lambda, dt);

    this.lookAt.x = damp(this.lookAt.x, _desiredLookAt.x, profile.lambda, dt);
    this.lookAt.y = damp(this.lookAt.y, _desiredLookAt.y, profile.lambda, dt);
    this.lookAt.z = damp(this.lookAt.z, _desiredLookAt.z, profile.lambda, dt);
    camera.lookAt(this.lookAt);

    this.fov = damp(this.fov, profile.fov, 2, dt);
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
  }
}
