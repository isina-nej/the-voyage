"use client";

import { useMemo, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Ocean } from "@/world/Ocean";
import { Ship } from "@/world/Ship";
import { Island } from "@/world/Island";
import { Birds } from "@/world/Birds";
import { PassingShip } from "@/world/PassingShip";
import { Sky } from "@/world/Sky";
import { ShipController } from "@/controllers/ShipController";
import { CameraController } from "@/controllers/CameraController";
import { advanceJourneyMotion, journeyMotion, useJourneyStore, type CameraState } from "@/controllers/journeyStore";
import { audioController } from "@/controllers/AudioController";
import { routePointAt, routeRightAt } from "@/systems/route";
import { projects, CONTACT_NODE } from "@/data/projects";
import { skillFlocks } from "@/data/skills";
import { passingShips } from "@/data/people";

function useReducedMotion() {
  return useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
}

function offsetPosition(progress: number, offset: [number, number]) {
  const p = routePointAt(progress);
  const right = routeRightAt(progress);
  p.addScaledVector(right, offset[0]);
  p.y += offset[1];
  return p;
}

export function Experience() {
  // useState's lazy initializer (not useRef().current) is the React-blessed spot for a
  // one-time "create once, mutate imperatively forever, never re-render" singleton.
  const [shipController] = useState(() => new ShipController());
  const [cameraController] = useState(() => new CameraController());
  const reducedMotion = useReducedMotion();

  const allNodes = useMemo(() => [...projects, CONTACT_NODE], []);
  const nodePositions = useMemo(
    () => allNodes.map((node) => offsetPosition(node.progress, node.offset)),
    [allNodes]
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    advanceJourneyMotion(dt);
    shipController.update(dt, state.clock.elapsedTime, reducedMotion);

    const { activeProjectId, activeShipInfoId } = useJourneyStore.getState();
    let cameraState: CameraState = "FOLLOW";
    if (shipController.phase !== "CRUISING") cameraState = "REVERSING";
    else if (activeProjectId) cameraState = "PROJECT_APPROACH";
    else if (activeShipInfoId) cameraState = "PASSING_SHIP";

    cameraController.update(
      dt,
      state.camera as THREE.PerspectiveCamera,
      shipController,
      cameraState,
      journeyMotion.progress,
      state.pointer,
      reducedMotion
    );

    audioController.setEngineIntensity(shipController.speed / 9);
  });

  return (
    <>
      <Sky />
      <Ocean islandPosition={nodePositions[0]} islandRadius={projects[0].radius} />
      <Ship controller={shipController} />

      {allNodes.map((node, i) => (
        <Island key={node.id} project={node} position={nodePositions[i]} ship={shipController} />
      ))}

      {skillFlocks.map((flock) => (
        <Birds key={flock.id} flockData={flock} ship={shipController} />
      ))}

      {passingShips.map((info) => (
        <PassingShip key={info.id} info={info} ship={shipController} />
      ))}
    </>
  );
}
