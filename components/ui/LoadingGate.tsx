"use client";

import { useEffect, useState } from "react";
import { useJourneyStore } from "@/controllers/journeyStore";
import { audioController } from "@/controllers/AudioController";

export function LoadingGate() {
  const loaded = useJourneyStore((s) => s.loaded);
  const setLoaded = useJourneyStore((s) => s.setLoaded);
  const setMuted = useJourneyStore((s) => s.setMuted);
  const [soundOn, setSoundOn] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    document.body.style.overflow = loaded ? "" : "hidden";
  }, [loaded]);

  if (loaded) return null;

  function enter() {
    setMuted(!soundOn);
    if (soundOn) audioController.start();
    setClosing(true);
    window.setTimeout(() => setLoaded(true), 850);
  }

  return (
    <div className={`loading-gate${closing ? " loading-gate--closing" : ""}`}>
      <div className="loading-gate__inner">
        <p className="loading-gate__eyebrow">A Journey Through My Work</p>
        <h1 className="loading-gate__title">The Voyage</h1>
        <button className="loading-gate__enter" type="button" onClick={enter}>
          Enter the Voyage
        </button>
        <div className="loading-gate__sound" role="group" aria-label="Sound">
          <button type="button" className={soundOn ? "is-active" : ""} onClick={() => setSoundOn(true)}>
            Sound On
          </button>
          <button type="button" className={!soundOn ? "is-active" : ""} onClick={() => setSoundOn(false)}>
            Sound Off
          </button>
        </div>
      </div>
    </div>
  );
}
