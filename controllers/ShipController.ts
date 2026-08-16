import * as THREE from "three";
import { routePointAt, routeRightAt, desiredHeadingAt, clamp01 } from "@/systems/route";
import { sampleWaveHeight, sampleWaveSlope } from "@/systems/wave";
import { journeyMotion } from "./journeyStore";
import { damp, dampAngle, clamp } from "@/utils/math";
import { WORLD } from "@/data/journey";

export type ShipPhase = "CRUISING" | "DECELERATING" | "TURNING";

const MAX_SPEED = 9; // units/sec — cosmetic (wake/engine/bob), position comes from route progress
const IDLE_SPEED = 1.2; // never fully stops: retains a little way on (section 33)
const VELOCITY_TO_SPEED = 620; // journeyMotion.velocity (progress/sec) -> world units/sec
const TURN_DURATION = 3.4; // seconds for the full U-turn arc
const TURN_RADIUS = 16; // lateral bulge, world units — the "visible radius" (section 34)
const DECEL_DURATION = 0.55;
const MAX_PITCH = 0.05;
const MAX_ROLL = 0.07;
const TURN_BANK = 0.16;

const _base = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * Ship steering + the reverse U-turn state machine (section 34). Owns the ship's physical
 * state only — no rendering, no React. Ship.tsx reads position/heading/pitch/roll/speed
 * each frame and applies them to the mesh transform directly.
 */
export class ShipController {
  position = new THREE.Vector3();
  heading = 0;
  pitch = 0;
  roll = 0;
  speed = IDLE_SPEED;
  phase: ShipPhase = "CRUISING";
  travelDirection: 1 | -1 = 1;

  private turnProgress = 0;
  private turnSide: 1 | -1 = 1;
  private decelTimer = 0;
  private phaseSpeedMul = 1;

  update(dt: number, elapsed: number, reducedMotion = false) {
    const motionScale = reducedMotion ? 0.35 : 1;
    const progress = clamp01(journeyMotion.progress);

    if (this.phase === "CRUISING") {
      if (journeyMotion.direction !== this.travelDirection) {
        this.phase = "DECELERATING";
        this.decelTimer = 0;
      }
    } else if (this.phase === "DECELERATING") {
      this.decelTimer += dt;
      if (this.decelTimer >= DECEL_DURATION) {
        const newDirection = journeyMotion.direction;
        const desiredNew = desiredHeadingAt(progress, WORLD.lookAheadDelta, newDirection);
        this.turnSide = Math.sin(desiredNew - this.heading) >= 0 ? 1 : -1;
        this.travelDirection = newDirection;
        this.turnProgress = 0;
        this.phase = "TURNING";
      }
      // A direction flip back to the original heading while still decelerating just
      // cancels itself out next CRUISING check — no special-casing needed here.
    } else if (this.phase === "TURNING") {
      this.turnProgress += dt / TURN_DURATION;
      if (this.turnProgress >= 1) {
        this.turnProgress = 1;
        this.phase = "CRUISING";
      }
      // Direction changes mid-turn are ignored until the arc completes (section 34:
      // avoid chaotic flipping) — CRUISING re-evaluates against the latest intent after.
    }

    // Heading always steers toward a look-ahead point, bounded angular rate — never snaps.
    const desiredHeading = desiredHeadingAt(progress, WORLD.lookAheadDelta, this.travelDirection);
    const headingLambda = this.phase === "TURNING" ? 1.1 : 2.6;
    this.heading = dampAngle(this.heading, desiredHeading, headingLambda, dt);

    // Cosmetic speed scalar (wake intensity, engine audio, bob amplitude).
    const targetPhaseMul = this.phase === "CRUISING" ? 1 : 0.32;
    this.phaseSpeedMul = damp(this.phaseSpeedMul, targetPhaseMul, 3, dt);
    const baseSpeed = clamp(Math.abs(journeyMotion.velocity) * VELOCITY_TO_SPEED, IDLE_SPEED, MAX_SPEED);
    this.speed = damp(this.speed, baseSpeed * this.phaseSpeedMul, 3, dt);

    // Position: base route point (with wander baked in) + turn bulge + wave height.
    const base = routePointAt(progress, _base);
    const right = routeRightAt(progress, _right);
    const bulge =
      this.phase === "TURNING" ? TURN_RADIUS * Math.sin(this.turnProgress * Math.PI) * this.turnSide : 0;

    const x = base.x + right.x * bulge;
    const z = base.z + right.z * bulge;
    const waveY = sampleWaveHeight(x, z, elapsed);
    this.position.set(x, waveY, z);

    // Pitch/roll from the wave slope under the hull, plus a bank into the turn.
    const slope = sampleWaveSlope(this.position.x, this.position.z, elapsed);
    const targetPitch = clamp(slope.dz * 0.6, -MAX_PITCH, MAX_PITCH) * this.travelDirection * motionScale;
    const bank = this.phase === "TURNING" ? TURN_BANK * Math.sin(this.turnProgress * Math.PI) * this.turnSide : 0;
    const targetRoll = (clamp(slope.dx * 0.6, -MAX_ROLL, MAX_ROLL) + bank) * motionScale;

    this.pitch = damp(this.pitch, targetPitch, 2.5, dt);
    this.roll = damp(this.roll, targetRoll, 2.5, dt);
  }
}
