"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { routePointAt, routeRightAt } from "@/systems/route";
import { sampleWaveHeight } from "@/systems/wave";
import type { ShipController } from "@/controllers/ShipController";
import type { PassingShipInfo } from "@/data/people";
import { useJourneyStore } from "@/controllers/journeyStore";

const CROSS_ANGLE = 0.95;
const PATROL_LENGTH = 240;
const SPEED = 5.5;

/** Independent straight patrol line crossing near the main route (section 42) — not tied to journeyMotion.progress. */
function patrolEndpoints(crossPoint: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const dir = new THREE.Vector3(Math.sin(CROSS_ANGLE), 0, Math.cos(CROSS_ANGLE));
  return [
    crossPoint.clone().addScaledVector(dir, -PATROL_LENGTH / 2),
    crossPoint.clone().addScaledVector(dir, PATROL_LENGTH / 2),
  ];
}

export function PassingShip({ info, ship }: { info: PassingShipInfo; ship: ShipController }) {
  const [a, b] = useMemo(() => {
    const p = routePointAt(info.progress);
    const right = routeRightAt(info.progress);
    p.addScaledVector(right, 65);
    return patrolEndpoints(p);
  }, [info.progress]);

  const [speedVariance] = useState(() => 0.82 + Math.random() * 0.3);
  const [posScratch] = useState(() => new THREE.Vector3());
  const group = useRef<THREE.Group>(null!);

  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);
  const setActiveShipInfoId = useJourneyStore((s) => s.setActiveShipInfoId);

  useFrame((state) => {
    const total = a.distanceTo(b);
    const speed = SPEED * speedVariance;
    const cycle = (total * 2) / speed;
    const phase = (state.clock.elapsedTime % cycle) / cycle;
    const linear = phase < 0.5 ? phase * 2 : 2 - phase * 2;
    const forward = phase < 0.5 ? 1 : -1;
    posScratch.lerpVectors(a, b, linear);

    const heading = Math.atan2((b.x - a.x) * forward, (b.z - a.z) * forward);
    const waveY = sampleWaveHeight(posScratch.x, posScratch.z, state.clock.elapsedTime);

    group.current.position.set(posScratch.x, waveY, posScratch.z);
    group.current.rotation.y = heading;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.7) * 0.02;

    const dist = ship.position.distanceTo(group.current.position);
    const shouldShow = dist < 55;
    if (shouldShow !== visibleRef.current) {
      visibleRef.current = shouldShow;
      setVisible(shouldShow);
      setActiveShipInfoId(shouldShow ? info.id : null);
    }
  });

  return (
    <group ref={group}>
      <mesh castShadow>
        <boxGeometry args={[3.4, 1.4, 9]} />
        <meshStandardMaterial color="#3a3f44" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.2, -1.5]} castShadow>
        <boxGeometry args={[2.4, 1.1, 2.6]} />
        <meshStandardMaterial color="#cfd3d6" roughness={0.6} />
      </mesh>
      {visible && (
        <Html position={[0, 4.5, 0]} center>
          <div className="ship-info">
            <span className="ship-info__label">{info.title}</span>
            {info.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </Html>
      )}
    </group>
  );
}
