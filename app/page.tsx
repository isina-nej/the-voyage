"use client";

import { Canvas } from "@react-three/fiber";
import { Experience } from "@/experience/Experience";
import { LoadingGate } from "@/components/ui/LoadingGate";
import { useScrollJourney } from "@/hooks/useScrollJourney";
import { useJourneyStore } from "@/controllers/journeyStore";
import { audioController } from "@/controllers/AudioController";

export default function Home() {
  useScrollJourney();
  const muted = useJourneyStore((s) => s.muted);
  const setMuted = useJourneyStore((s) => s.setMuted);
  const loaded = useJourneyStore((s) => s.loaded);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    audioController.setMuted(next);
  }

  return (
    <>
      <LoadingGate />

      <div className="stage">
        <Canvas
          className="stage__canvas"
          dpr={[1, 1.75]}
          camera={{ position: [10, 95, 70], fov: 50, near: 0.5, far: 3000 }}
          gl={{ antialias: true }}
        >
          <Experience />
        </Canvas>

        <header className="hud">
          <span className="hud__mark">The Voyage</span>
          {loaded && (
            <button className="hud__mute" type="button" onClick={toggleMute}>
              {muted ? "Sound Off" : "Sound On"}
            </button>
          )}
        </header>
      </div>

      <div className="scroll-track" aria-hidden="true" />
    </>
  );
}
