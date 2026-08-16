"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { oceanVertexShader } from "@/shaders/ocean/vertex";
import { oceanFragmentShader } from "@/shaders/ocean/fragment";
import { WAVES } from "@/systems/waveParams";

const SIZE = 2200;
const SEGMENTS = 180;

export function Ocean({
  islandPosition,
  islandRadius,
}: {
  islandPosition: THREE.Vector3;
  islandRadius: number;
}) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2); // author in XZ-horizontal so the shader's x/z map 1:1 to world
    return geo;
  }, []);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: oceanVertexShader,
      fragmentShader: oceanFragmentShader,
      fog: true,
      uniforms: {
        uTime: { value: 0 },
        uWaveA: {
          value: WAVES.map((w) => new THREE.Vector4(w.dirX, w.dirZ, w.steepness, w.wavelength)),
        },
        uWaveSpeed: { value: WAVES.map((w) => w.speed) },
        uSunDirection: { value: new THREE.Vector3(0.4, 0.65, 0.2).normalize() },
        uDeepColor: { value: new THREE.Color("#0a2c40") },
        uShallowColor: { value: new THREE.Color("#2f9c8f") },
        uFoamColor: { value: new THREE.Color("#eef6f2") },
        uIslandPosition: { value: islandPosition },
        uIslandRadius: { value: islandRadius },
      },
    });
  }, [islandPosition, islandRadius]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
