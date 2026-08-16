"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { ShipController } from "@/controllers/ShipController";
import { clamp } from "@/utils/math";
import { Wake } from "./Wake";

/** Top-down hull silhouette matters most here — the camera is aerial (section 3/52). */
function buildHullGeometry() {
  const L = 15;
  const shape = new THREE.Shape();
  shape.moveTo(0, L * 0.55);
  shape.quadraticCurveTo(2.6, L * 0.3, 2.9, -L * 0.1);
  shape.lineTo(2.6, -L * 0.4);
  shape.quadraticCurveTo(2.2, -L * 0.5, 0, -L * 0.5);
  shape.quadraticCurveTo(-2.2, -L * 0.5, -2.6, -L * 0.4);
  shape.lineTo(-2.9, -L * 0.1);
  shape.quadraticCurveTo(-2.6, L * 0.3, 0, L * 0.55);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.3,
    bevelSize: 0.22,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(Math.PI / 2);

  // Extrude depth (plus bevel) lands entirely below the waterline after rotation — shift
  // so the deck sits just above local y=0 instead of the whole hull sitting fully submerged.
  geo.computeBoundingBox();
  const deckY = geo.boundingBox!.max.y;
  const freeboard = 0.5;
  geo.translate(0, freeboard - deckY, 0);
  return geo;
}

export function Ship({ controller }: { controller: ShipController }) {
  const group = useRef<THREE.Group>(null!);
  const bowWave = useRef<THREE.Mesh>(null!);
  const bowMaterial = useRef<THREE.MeshBasicMaterial>(null!);

  const hullGeometry = useMemo(() => buildHullGeometry(), []);
  const hullMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#132029", roughness: 0.4, metalness: 0.2 }),
    []
  );
  const deckMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#e9e3d6", roughness: 0.65 }),
    []
  );
  const mastMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2f33" }), []);

  useFrame(() => {
    const g = group.current;
    g.position.copy(controller.position);
    g.rotation.set(controller.pitch, controller.heading, controller.roll, "YXZ");

    const speedFraction = clamp(controller.speed / 9, 0, 1);
    const scale = 0.5 + speedFraction * 1.1;
    bowWave.current.scale.setScalar(scale);
    bowMaterial.current.opacity = 0.12 + speedFraction * 0.3;
  });

  return (
    <group ref={group}>
      <mesh geometry={hullGeometry} material={hullMaterial} castShadow />
      <mesh geometry={new THREE.BoxGeometry(2.4, 1.5, 3)} material={deckMaterial} position={[0, 1.35, -2]} castShadow />
      <mesh geometry={new THREE.CylinderGeometry(0.08, 0.08, 3, 6)} material={mastMaterial} position={[0, 2.9, -2]} />
      <mesh ref={bowWave} position={[0, 0.05, 7.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 16, 0, Math.PI]} />
        <meshBasicMaterial ref={bowMaterial} color="#eef6f2" transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <Wake />
    </group>
  );
}
