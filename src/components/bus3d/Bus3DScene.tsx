"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  Bus3DAssetConfig,
  Bus3DViewMode,
  Seat3DPlacementConfig,
} from "@/types/bus3d";
import { BusSeat } from "@/types/safarbus";
import { CameraRig, CameraRigHandle } from "@/components/bus3d/CameraRig";
import { GltfCoachModelLayer } from "@/components/bus3d/GltfCoachModelLayer";
import { ProceduralLuxuryCoach } from "@/components/bus3d/ProceduralLuxuryCoach";

interface Bus3DSceneProps {
  asset: Bus3DAssetConfig;
  seats: BusSeat[];
  selectedLabels: string[];
  hoveredSeatLabel: string | null;
  focusedSeatLabel: string | null;
  viewMode: Bus3DViewMode;
  doorOpen: boolean;
  reducedMotion: boolean;
  cameraRigRef: React.RefObject<CameraRigHandle | null>;
  onSeatClick: (seat: BusSeat, placement: Seat3DPlacementConfig) => void;
  onSeatHover: (label: string | null) => void;
  onCanvasReady: () => void;
  onWebGLError: () => void;
}

function ShowroomFloor() {
  return (
    <group name="showroom_stage">
      {/* Main dark architectural showroom floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
      >
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial
          color="#130A22"
          roughness={0.86}
          metalness={0.18}
        />
      </mesh>

      {/* Raised circular coach turntable pad */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[8.4, 8.6, 0.03, 64]} />
        <meshStandardMaterial
          color="#1D1230"
          roughness={0.62}
          metalness={0.28}
        />
      </mesh>

      {/* Warm SafarBus orange illuminated perimeter ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]}>
        <ringGeometry args={[8.3, 8.42, 64]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.68} />
      </mesh>

      {/* Subtle inner guide track ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.021, 0]}>
        <ringGeometry args={[5.4, 5.44, 64]} />
        <meshBasicMaterial color="#A855F7" transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

function ShowroomLighting() {
  return (
    <>
      <color attach="background" args={["#10071D"]} />
      <fog attach="fog" args={["#10071D", 18, 44]} />

      <ambientLight intensity={0.45} color="#F8FAFC" />
      <hemisphereLight
        args={["#E2E8F0", "#1E1033", 0.72]}
        position={[0, 12, 0]}
      />

      {/* Primary Key Sunlight with calibrated shadow map */}
      <directionalLight
        position={[-10, 14, -9]}
        intensity={1.7}
        color="#FFF7ED"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={34}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0004}
      />

      {/* Cool Rear/Right Rim Light for crisp coach silhouette */}
      <directionalLight
        position={[11, 7, 10]}
        intensity={0.75}
        color="#C4B5FD"
      />

      {/* Warm Cabin Interior Illumination (Cockpit, Front, Mid, Rear) */}
      <pointLight
        position={[0, 2.95, -4.6]}
        intensity={1.35}
        distance={6.5}
        decay={1.7}
        color="#FFFBEB"
      />
      <pointLight
        position={[0, 2.95, -2.1]}
        intensity={1.5}
        distance={7.5}
        decay={1.8}
        color="#FFFBEB"
      />
      <pointLight
        position={[0, 2.95, 1.2]}
        intensity={1.55}
        distance={7.5}
        decay={1.8}
        color="#FFFBEB"
      />
      <pointLight
        position={[0, 2.95, 4.65]}
        intensity={1.55}
        distance={7.5}
        decay={1.8}
        color="#FFFBEB"
      />

      {/* 100% Local Procedural Studio Environment (no external CDN HDRI requests) */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFF7ED"
          position={[0, 8, -4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#FDBA74"
          position={[-10, 4, -6]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[12, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#C4B5FD"
          position={[10, 4, 6]}
          rotation={[0, -Math.PI / 1.4, 0]}
          scale={[12, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#F97316"
          position={[0, 6, 8]}
          rotation={[Math.PI / 3, 0, 0]}
          scale={[6, 6, 1]}
        />
      </Environment>
    </>
  );
}

export function Bus3DScene({
  asset,
  seats,
  selectedLabels,
  hoveredSeatLabel,
  focusedSeatLabel,
  viewMode,
  doorOpen,
  reducedMotion,
  cameraRigRef,
  onSeatClick,
  onSeatHover,
  onCanvasReady,
  onWebGLError,
}: Bus3DSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;
    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
      onWebGLError();
    };
    canvas.addEventListener("webglcontextlost", handleLost, false);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost, false);
    };
  }, [onWebGLError]);

  useEffect(() => {
    if (hoveredSeatLabel) {
      document.body.style.cursor = "pointer";
    } else {
      document.body.style.cursor = "auto";
    }
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredSeatLabel]);

  if (contextLost) return null;

  const isGltfAsset =
    (asset.modelFormat === "glb" || asset.modelFormat === "gltf") &&
    Boolean(
      asset.combinedModelUrl || asset.exteriorModelUrl || asset.interiorModelUrl
    );

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [-10.4, 4.15, -10.1], fov: 45, near: 0.12, far: 90 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        glCanvasRef.current = gl.domElement;
        onCanvasReady();
      }}
      className="w-full h-full touch-none select-none"
    >
      <ShowroomLighting />
      <ShowroomFloor />

      <CameraRig
        ref={cameraRigRef}
        viewMode={viewMode}
        cabinBounds={asset.seatModelConfiguration.cabinBounds}
        reducedMotion={reducedMotion}
      />

      <Suspense fallback={null}>
        {isGltfAsset ? (
          <GltfCoachModelLayer
            asset={asset}
            seats={seats}
            selectedLabels={selectedLabels}
            hoveredSeatLabel={hoveredSeatLabel}
            focusedSeatLabel={focusedSeatLabel}
            onSeatClick={onSeatClick}
            onSeatHover={onSeatHover}
            onLoaded={onCanvasReady}
            onError={onWebGLError}
          />
        ) : (
          <ProceduralLuxuryCoach
            seats={seats}
            placements={asset.seatModelConfiguration.placements}
            selectedLabels={selectedLabels}
            hoveredSeatLabel={hoveredSeatLabel}
            focusedSeatLabel={focusedSeatLabel}
            doorOpen={doorOpen}
            reducedMotion={reducedMotion}
            onSeatClick={onSeatClick}
            onSeatHover={onSeatHover}
          />
        )}
      </Suspense>
    </Canvas>
  );
}
