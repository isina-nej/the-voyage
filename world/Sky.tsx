"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

/**
 * Lighting + fog/background only — the gradual day/weather progression (section 46) is a
 * later phase; this slice sets one coherent morning-to-midday look for the whole route.
 */
export function Sky() {
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    scene.fog = new THREE.Fog("#bcd8dd", 240, 980);
    scene.background = new THREE.Color("#bcd8dd");
  }, [scene]);

  return (
    <>
      <hemisphereLight args={["#dce9ea", "#25352f", 0.7]} />
      <directionalLight position={[140, 170, 70]} intensity={1.7} color="#fff5e0" />
    </>
  );
}
