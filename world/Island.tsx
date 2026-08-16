"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { ShipController } from "@/controllers/ShipController";
import type { IslandTheme, Project } from "@/data/projects";
import { useJourneyStore } from "@/controllers/journeyStore";

const PALETTES: Record<IslandTheme, { sand: string; land: string; rock: string }> = {
  tropical: { sand: "#e9dcb0", land: "#3f6b4a", rock: "#6b6255" },
  rocky: { sand: "#c9c2b0", land: "#55584f", rock: "#454540" },
  industrial: { sand: "#b7b2a6", land: "#4a4d52", rock: "#33363a" },
  futuristic: { sand: "#c9d3d9", land: "#39424a", rock: "#20262b" },
  minimal: { sand: "#e7e2d6", land: "#8d9186", rock: "#575a52" },
  volcanic: { sand: "#5a433a", land: "#402a26", rock: "#241a17" },
};

function islandHeight(x: number, z: number, radius: number, seed: number) {
  const r = Math.hypot(x, z) / radius;
  const dome = Math.pow(Math.max(0, 1 - r), 1.7);
  const bump =
    Math.sin(x * 0.22 + seed) * Math.cos(z * 0.19 + seed * 1.4) * 0.5 +
    Math.sin((x + z) * 0.09 - seed) * 0.5;
  return dome * (7 + bump * 5);
}

function buildTerrain(
  radius: number,
  seed: number,
  palette: { sand: string; land: string; rock: string }
) {
  const geo = new THREE.CircleGeometry(radius, 72, 0, Math.PI * 2);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(palette.sand);
  const land = new THREE.Color(palette.land);
  const rock = new THREE.Color(palette.rock);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = islandHeight(x, z, radius, seed);
    pos.setY(i, h);

    const t = THREE.MathUtils.clamp(h / 8, 0, 1);
    if (t < 0.5) tmp.copy(sand).lerp(land, t / 0.5);
    else tmp.copy(land).lerp(rock, (t - 0.5) / 0.5);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

type Stage = "hidden" | "distant" | "near" | "close";

export function Island({
  project,
  position,
  ship,
}: {
  project: Project;
  position: THREE.Vector3;
  ship: ShipController;
}) {
  const [stage, setStage] = useState<Stage>("hidden");
  const stageRef = useRef<Stage>("hidden");
  const setActiveProjectId = useJourneyStore((s) => s.setActiveProjectId);

  const palette = PALETTES[project.islandTheme];
  const seed = useMemo(() => project.progress * 97.13, [project.progress]);
  const terrain = useMemo(
    () => buildTerrain(project.radius, seed, palette),
    [project.radius, seed, palette]
  );
  const terrainMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    []
  );

  const vegetation = useMemo(() => {
    if (project.islandTheme !== "tropical") return null;
    const count = 10;
    const items: { x: number; z: number; y: number; scale: number; phase: number }[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + seed;
      const rr = project.radius * (0.25 + 0.35 * (((i * 37) % 10) / 10));
      const x = Math.cos(angle) * rr;
      const z = Math.sin(angle) * rr;
      items.push({
        x,
        z,
        y: islandHeight(x, z, project.radius, seed),
        scale: 0.8 + 0.4 * (((i * 13) % 5) / 5),
        phase: i * 1.7,
      });
    }
    return items;
  }, [project.islandTheme, project.radius, seed]);

  const vegRef = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const dist = ship.position.distanceTo(position);
    let next: Stage = "hidden";
    if (dist < project.radius + 130) next = "distant";
    if (dist < project.radius + 70) next = "near";
    if (dist < project.radius + 34) next = "close";

    if (next !== stageRef.current) {
      stageRef.current = next;
      setStage(next);
      setActiveProjectId(next === "close" ? project.id : null);
    }

    if (vegetation && vegRef.current) {
      vegetation.forEach((v, i) => {
        // ConeGeometry is centered on its own height (half above origin, half below), so
        // without this the base sits 1.2*scale units underground instead of on the terrain.
        dummy.position.set(v.x, v.y + 1.2 * v.scale, v.z);
        const sway = Math.sin(state.clock.elapsedTime * 1.3 + v.phase) * 0.05;
        dummy.rotation.set(sway, v.phase, sway * 0.6);
        dummy.scale.setScalar(v.scale);
        dummy.updateMatrix();
        vegRef.current!.setMatrixAt(i, dummy.matrix);
      });
      vegRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={position}>
      <mesh geometry={terrain} material={terrainMaterial} receiveShadow />
      {vegetation && (
        <instancedMesh ref={vegRef} args={[undefined, undefined, vegetation.length]} castShadow>
          <coneGeometry args={[0.6, 2.4, 6]} />
          <meshStandardMaterial color="#2f5233" roughness={0.8} />
        </instancedMesh>
      )}

      {stage !== "hidden" && (
        <Html position={[0, project.radius * 0.55 + 10, 0]} center>
          <div className={`island-tag stage-${stage}`}>
            <span className="island-tag__label">{project.tag}</span>
            {(stage === "near" || stage === "close") && (
              <h3 className="island-tag__title">{project.title}</h3>
            )}
            {stage === "close" && (
              <>
                <p className="island-tag__meta">
                  {project.category}
                  {project.year ? ` — ${project.year}` : ""}
                </p>
                <p className="island-tag__desc">{project.description}</p>
                <button className="island-tag__cta" type="button">
                  {project.ctaLabel}
                </button>
              </>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
