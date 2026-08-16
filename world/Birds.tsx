"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { createFlock, stepFlock, type Boid } from "@/systems/boids";
import { routePointAt } from "@/systems/route";
import type { ShipController } from "@/controllers/ShipController";
import type { SkillFlock } from "@/data/skills";
import { useJourneyStore } from "@/controllers/journeyStore";

function buildBirdGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.9);
  shape.lineTo(1.1, -0.25);
  shape.lineTo(0.18, -0.1);
  shape.lineTo(0, -0.55);
  shape.lineTo(-0.18, -0.1);
  shape.lineTo(-1.1, -0.25);
  shape.lineTo(0, 0.9);
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function Birds({ flockData, ship }: { flockData: SkillFlock; ship: ShipController }) {
  const centerVec = useMemo(() => {
    const p = routePointAt(flockData.progress);
    p.y = 15;
    return p;
  }, [flockData.progress]);

  const [boids] = useState<Boid[]>(() =>
    createFlock(flockData.count, [centerVec.x, centerVec.y, centerVec.z])
  );
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geometry = useMemo(() => buildBirdGeometry(), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.7, side: THREE.DoubleSide }),
    []
  );

  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const setActiveFlockId = useJourneyStore((s) => s.setActiveFlockId);

  useFrame((state, dt) => {
    const windX = Math.sin(state.clock.elapsedTime * 0.1) * 0.6;
    stepFlock(boids, [centerVec.x, centerVec.y, centerVec.z], windX, Math.min(dt, 0.05));

    for (let i = 0; i < boids.length; i++) {
      const b = boids[i];
      dummy.position.set(b.x, b.y, b.z);
      // Geometry's nose sits along local -Z after buildBirdGeometry's rotation, so the
      // heading needs the flipped atan2 args — plain atan2(vx, vz) pointed birds backward.
      const heading = Math.atan2(-b.vx, -b.vz);
      const pulse = 1 + Math.sin(state.clock.elapsedTime * (6 + (i % 3)) + b.phase) * 0.08;
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(pulse * 0.9);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;

    const dist = Math.hypot(ship.position.x - centerVec.x, ship.position.z - centerVec.z);
    const shouldBeActive = dist < 90;
    if (shouldBeActive !== activeRef.current) {
      activeRef.current = shouldBeActive;
      setActive(shouldBeActive);
      setActiveFlockId(shouldBeActive ? flockData.id : null);
    }
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[geometry, material, flockData.count]} />
      {active && (
        <Html position={centerVec} center>
          <div className="skill-labels">
            {flockData.skills.map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
        </Html>
      )}
    </group>
  );
}
