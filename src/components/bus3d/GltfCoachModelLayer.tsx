"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ThreeEvent } from "@react-three/fiber";
import { Bus3DAssetConfig, Seat3DPlacementConfig } from "@/types/bus3d";
import { BusSeat } from "@/types/safarbus";
import {
  disposeThreeObject,
  normalizeSeatVisualState,
  NormalizedSeatVisualState,
} from "@/components/bus3d/webglUtils";

interface GltfCoachModelLayerProps {
  asset: Bus3DAssetConfig;
  seats: BusSeat[];
  selectedLabels: string[];
  hoveredSeatLabel: string | null;
  focusedSeatLabel: string | null;
  onSeatClick: (seat: BusSeat, placement: Seat3DPlacementConfig) => void;
  onSeatHover: (label: string | null) => void;
  onLoaded?: () => void;
  onError?: (err: Error) => void;
}

const SEAT_HOTSPOT_COLOR: Record<NormalizedSeatVisualState, string> = {
  available: "#F8FAFC",
  selected: "#F97316",
  booked: "#94A3B8",
  reserved: "#EC4899",
  unavailable: "#F59E0B",
};

/**
 * Future-ready GLB / GLTF Coach Renderer
 * ---------------------------------------------------------------------------
 * Activated automatically whenever a Super Admin uploads real `.glb` or `.gltf`
 * assets (`exteriorModelUrl`, `interiorModelUrl`, or `combinedModelUrl`).
 * Supports interactive seat binding both via named GLTF meshes (`meshName`)
 * and fallback interactive 3D hit volumes derived from `seatModelConfiguration`.
 */
export function GltfCoachModelLayer({
  asset,
  seats,
  selectedLabels,
  hoveredSeatLabel,
  focusedSeatLabel,
  onSeatClick,
  onSeatHover,
  onLoaded,
  onError,
}: GltfCoachModelLayerProps) {
  const containerRef = useRef<THREE.Group>(null);
  const [loadedScenes, setLoadedScenes] = useState<THREE.Group[]>([]);

  useEffect(() => {
    let cancelled = false;
    const mountedGroups: THREE.Group[] = [];

    async function loadAssets() {
      try {
        const { GLTFLoader } = await import(
          "three/examples/jsm/loaders/GLTFLoader.js"
        );
        const loader = new GLTFLoader();

        const urls: string[] = [];
        if (asset.sourceMode === "combined_glb" && asset.combinedModelUrl) {
          urls.push(asset.combinedModelUrl);
        } else {
          if (asset.exteriorModelUrl) urls.push(asset.exteriorModelUrl);
          if (asset.interiorModelUrl) urls.push(asset.interiorModelUrl);
        }

        const results = await Promise.all(
          urls.map(
            (url) =>
              new Promise<THREE.Group>((resolve, reject) => {
                loader.load(
                  url,
                  (gltf) => {
                    gltf.scene.traverse((child) => {
                      if ((child as THREE.Mesh).isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                      }
                    });
                    resolve(gltf.scene);
                  },
                  undefined,
                  (err) =>
                    reject(
                      err instanceof Error
                        ? err
                        : new Error(`Failed to load GLTF model: ${url}`)
                    )
                );
              })
          )
        );

        if (cancelled) {
          results.forEach((g) => disposeThreeObject(g));
          return;
        }
        mountedGroups.push(...results);
        setLoadedScenes(results);
        onLoaded?.();
      } catch (error) {
        if (!cancelled) {
          onError?.(
            error instanceof Error
              ? error
              : new Error("Failed to load GLB/GLTF coach asset")
          );
        }
      }
    }

    loadAssets();

    return () => {
      cancelled = true;
      mountedGroups.forEach((g) => disposeThreeObject(g));
    };
  }, [
    asset.sourceMode,
    asset.combinedModelUrl,
    asset.exteriorModelUrl,
    asset.interiorModelUrl,
    onLoaded,
    onError,
  ]);

  const seatByLabel = new Map<string, BusSeat>();
  seats.forEach((s) => seatByLabel.set(s.label, s));

  return (
    <group ref={containerRef} name="gltf_uploaded_coach_root">
      {loadedScenes.map((sceneObj, idx) => (
        <primitive key={`gltf-scene-${idx}`} object={sceneObj} />
      ))}

      {/* Interactive Seat Mapping Layer mapped cleanly to seatModelConfiguration */}
      {asset.seatModelConfiguration.placements.map((placement) => {
        const seat = seatByLabel.get(placement.label);
        if (!seat) return null;
        const isSelected = selectedLabels.includes(seat.label);
        const visualState = normalizeSeatVisualState(seat.status, isSelected);
        const isHovered = hoveredSeatLabel === seat.label;
        const isFocused = focusedSeatLabel === seat.label;

        return (
          <group
            key={placement.seatId}
            position={placement.position}
            rotation={[0, placement.rotationY || 0, 0]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (e.delta > 6) return;
              onSeatClick(seat, placement);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onSeatHover(seat.label);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              if (hoveredSeatLabel === seat.label) onSeatHover(null);
            }}
          >
            {/* Subtle interactive cushion hitbox & state halo */}
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[0.42, 0.72, 0.44]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.18, isHovered || isFocused ? 0.27 : 0.23, 24]} />
              <meshBasicMaterial
                color={SEAT_HOTSPOT_COLOR[visualState]}
                transparent
                opacity={isSelected || isFocused || isHovered ? 0.95 : 0.45}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
