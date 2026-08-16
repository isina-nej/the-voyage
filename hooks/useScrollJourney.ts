"use client";

import { useEffect } from "react";
import { journeyMotion } from "@/controllers/journeyStore";
import { clamp } from "@/utils/math";

/**
 * Source of scroll input: a real, tall document — not manual wheel-delta accumulation.
 * That gets keyboard (PageDown/arrows/Space), trackpad, touch and scrollbar-drag navigation
 * for free (section 61 accessibility), while advanceJourneyMotion still layers damping and
 * velocity/direction analysis on top (section 16) so it never feels mechanically 1:1.
 */
export function useScrollJourney() {
  useEffect(() => {
    function update() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      journeyMotion.scrollTarget = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
}
