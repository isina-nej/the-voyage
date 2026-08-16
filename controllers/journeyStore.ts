import { create } from "zustand";
import { damp } from "@/utils/math";

export type CameraState = "FOLLOW" | "PROJECT_APPROACH" | "PASSING_SHIP" | "REVERSING";

interface JourneyStore {
  loaded: boolean;
  muted: boolean;
  activeProjectId: string | null;
  activeShipInfoId: string | null;
  activeFlockId: string | null;
  setLoaded: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  setActiveProjectId: (id: string | null) => void;
  setActiveShipInfoId: (id: string | null) => void;
  setActiveFlockId: (id: string | null) => void;
}

export const useJourneyStore = create<JourneyStore>((set) => ({
  loaded: false,
  muted: false,
  activeProjectId: null,
  activeShipInfoId: null,
  activeFlockId: null,
  setLoaded: (loaded) => set({ loaded }),
  setMuted: (muted) => set({ muted }),
  setActiveProjectId: (activeProjectId) => set({ activeProjectId }),
  setActiveShipInfoId: (activeShipInfoId) => set({ activeShipInfoId }),
  setActiveFlockId: (activeFlockId) => set({ activeFlockId }),
}));

/**
 * Continuous per-frame journey motion. Deliberately kept OUTSIDE zustand: this is written
 * and read every frame inside useFrame, and must never trigger a React re-render.
 * React (above) only hears about discrete, rare state changes.
 */
export const journeyMotion = {
  scrollTarget: 0,
  progress: 0,
  velocity: 0, // signed progress-units/sec, damped
  direction: 1 as 1 | -1,
  intentTimer: 0, // seconds the opposite direction has been sustained
};

const SMOOTHING = 4.5;
const VELOCITY_SMOOTHING = 8;
const INTENT_THRESHOLD = 0.28; // sustained opposite scroll, in seconds, before direction commits

/** Damps progress toward scrollTarget, derives velocity, and debounces direction flips (section 35). */
export function advanceJourneyMotion(dt: number) {
  const prev = journeyMotion.progress;
  journeyMotion.progress = damp(journeyMotion.progress, journeyMotion.scrollTarget, SMOOTHING, dt);

  const rawVelocity = dt > 0 ? (journeyMotion.progress - prev) / dt : 0;
  journeyMotion.velocity = damp(journeyMotion.velocity, rawVelocity, VELOCITY_SMOOTHING, dt);

  const wantsDirection: 1 | -1 = journeyMotion.scrollTarget >= journeyMotion.progress ? 1 : -1;
  if (wantsDirection !== journeyMotion.direction) {
    journeyMotion.intentTimer += dt;
    if (journeyMotion.intentTimer >= INTENT_THRESHOLD) {
      journeyMotion.direction = wantsDirection;
      journeyMotion.intentTimer = 0;
    }
  } else {
    journeyMotion.intentTimer = 0;
  }
}
