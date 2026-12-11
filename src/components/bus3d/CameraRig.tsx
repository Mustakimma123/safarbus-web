"use client";

import React, { useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  Bus3DCameraPreset,
  Bus3DViewMode,
  CabinBounds3D,
  Seat3DPlacementConfig,
} from "@/types/bus3d";
import { clampCabinPosition } from "@/components/bus3d/webglUtils";

export interface CameraRigHandle {
  applyPreset: (preset: Bus3DCameraPreset) => void;
  enterBus: () => void;
  exitToExterior: () => void;
  focusSeat: (placement: Seat3DPlacementConfig) => void;
  zoomBy: (direction: "in" | "out") => void;
  walkCabin: (direction: "forward" | "backward") => void;
}

interface CameraRigProps {
  viewMode: Bus3DViewMode;
  cabinBounds: CabinBounds3D;
  reducedMotion: boolean;
  onUserInteraction?: () => void;
  ref?: React.Ref<CameraRigHandle>;
}

interface ExteriorPose {
  position: [number, number, number];
  target: [number, number, number];
}

const EXTERIOR_PRESETS: Record<
  Extract<
    Bus3DCameraPreset,
    | "exterior_default"
    | "exterior_front"
    | "exterior_left"
    | "exterior_right"
    | "exterior_rear"
    | "exterior_roof"
  >,
  ExteriorPose
> = {
  exterior_default: { position: [-10.4, 4.15, -10.1], target: [0, 1.55, 0] },
  exterior_front: { position: [0, 2.05, -11.2], target: [0, 1.65, -2.5] },
  exterior_left: { position: [-13.6, 2.2, 0], target: [0, 1.7, 0] },
  exterior_right: { position: [13.6, 2.2, 0], target: [0, 1.7, 0] },
  exterior_rear: { position: [0, 2.35, 11.4], target: [0, 1.7, 2.5] },
  exterior_roof: { position: [-6.4, 9.4, -6.6], target: [0, 1.85, 0] },
};

interface InteriorPose {
  position: [number, number, number];
  yaw: number; // 0 looks toward +Z rear, Math.PI looks toward -Z front
  pitch: number;
  fov: number;
}

const INTERIOR_PRESETS: Record<
  Extract<
    Bus3DCameraPreset,
    "interior_entry" | "interior_front" | "interior_middle" | "interior_rear"
  >,
  InteriorPose
> = {
  // Stepping in from front-left entrance, looking down the illuminated aisle toward all 40 seats
  interior_entry: { position: [-0.12, 1.68, -4.38], yaw: 0.06, pitch: -0.06, fov: 56 },
  // Front cabin view positioned cleanly ahead of the modesty partition (-4.28) facing driver cockpit, steering wheel & dashboard
  interior_front: {
    position: [0.06, 1.72, -4.44],
    yaw: Math.PI - 0.48,
    pitch: -0.14,
    fov: 62,
  },
  // Mid-cabin balanced view along central aisle
  interior_middle: { position: [0, 1.68, -0.45], yaw: 0.22, pitch: -0.07, fov: 55 },
  // Rear cabin view facing Rows 7-10 & emergency exit / rear bulkhead
  interior_rear: { position: [0, 1.68, 1.85], yaw: -0.1, pitch: -0.06, fov: 55 },
};

export const CameraRig = React.forwardRef<CameraRigHandle, CameraRigProps>(
  function CameraRig(
    { viewMode, cabinBounds, reducedMotion, onUserInteraction },
    ref
  ) {
    const { camera, gl, size } = useThree();
    const orbitRef = useRef<OrbitControlsImpl | null>(null);

    // Exterior smooth tween goals
    const extAnimating = useRef(false);
    const extGoalPos = useRef(
      new THREE.Vector3(...EXTERIOR_PRESETS.exterior_default.position)
    );
    const extGoalTarget = useRef(
      new THREE.Vector3(...EXTERIOR_PRESETS.exterior_default.target)
    );

    // Interior look-around + aisle-clamped camera goals
    const intGoalPos = useRef(
      new THREE.Vector3(...INTERIOR_PRESETS.interior_entry.position)
    );
    const intCurrPos = useRef(
      new THREE.Vector3(...INTERIOR_PRESETS.interior_entry.position)
    );
    const intGoalYaw = useRef(INTERIOR_PRESETS.interior_entry.yaw);
    const intCurrYaw = useRef(INTERIOR_PRESETS.interior_entry.yaw);
    const intGoalPitch = useRef(INTERIOR_PRESETS.interior_entry.pitch);
    const intCurrPitch = useRef(INTERIOR_PRESETS.interior_entry.pitch);
    const intGoalFov = useRef(56);

    const isDraggingInterior = useRef(false);
    const activePointers = useRef(new Map<number, { x: number; y: number }>());
    const lastPinchDist = useRef<number | null>(null);
    const lastPointer = useRef({ x: 0, y: 0 });
    const lookTargetScratch = useRef(new THREE.Vector3());
    const entryGlideTimer = useRef(0);

    const getResponsiveExteriorDefaultPos = (
      w: number,
      h: number
    ): [number, number, number] => {
      const base = EXTERIOR_PRESETS.exterior_default.position;
      const aspect = h > 0 ? w / h : 1;
      if (aspect >= 1) return base;
      const scale = THREE.MathUtils.clamp(1.12 / Math.max(aspect, 0.48), 1.0, 1.75);
      return [base[0] * scale, base[1] * (1 + (scale - 1) * 0.65), base[2] * scale];
    };

    // Initialize default camera once
    useEffect(() => {
      const initialPos = getResponsiveExteriorDefaultPos(size.width, size.height);
      camera.position.set(...initialPos);
      extGoalPos.current.set(...initialPos);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = size.width < 640 ? 52 : 45;
        camera.updateProjectionMatrix();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [camera]);

    // Sync projection FOV cleanly when switching between exterior & interior
    useEffect(() => {
      if (viewMode === "exterior") {
        const extFov = size.width < 640 ? 52 : 45;
        intGoalFov.current = extFov;
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = extFov;
          camera.updateProjectionMatrix();
        }
      }
    }, [viewMode, camera, size.width]);

    useImperativeHandle(
      ref,
      () => ({
        applyPreset(preset: Bus3DCameraPreset) {
          entryGlideTimer.current = 0;
          if (preset.startsWith("exterior_")) {
            const p =
              EXTERIOR_PRESETS[preset as keyof typeof EXTERIOR_PRESETS] ||
              EXTERIOR_PRESETS.exterior_default;
            const posTuple =
              preset === "exterior_default"
                ? getResponsiveExteriorDefaultPos(size.width, size.height)
                : p.position;
            extGoalPos.current.set(...posTuple);
            extGoalTarget.current.set(...p.target);
            extAnimating.current = true;
            if (reducedMotion && orbitRef.current) {
              camera.position.copy(extGoalPos.current);
              orbitRef.current.target.copy(extGoalTarget.current);
              orbitRef.current.update();
              extAnimating.current = false;
            }
          } else {
            const p =
              INTERIOR_PRESETS[preset as keyof typeof INTERIOR_PRESETS] ||
              INTERIOR_PRESETS.interior_entry;
            intGoalPos.current.set(...p.position);
            clampCabinPosition(intGoalPos.current, cabinBounds);
            intGoalYaw.current = p.yaw;
            intGoalPitch.current = p.pitch;
            intGoalFov.current = p.fov;

            if (reducedMotion) {
              intCurrPos.current.copy(intGoalPos.current);
              intCurrYaw.current = intGoalYaw.current;
              intCurrPitch.current = intGoalPitch.current;
            }
          }
        },

        enterBus() {
          const p = INTERIOR_PRESETS.interior_entry;
          intGoalPos.current.set(...p.position);
          clampCabinPosition(intGoalPos.current, cabinBounds);
          intGoalYaw.current = p.yaw;
          intGoalPitch.current = p.pitch;
          intGoalFov.current = p.fov;

          if (reducedMotion) {
            entryGlideTimer.current = 0;
            intCurrPos.current.copy(intGoalPos.current);
            intCurrYaw.current = intGoalYaw.current;
            intCurrPitch.current = intGoalPitch.current;
          } else {
            // Start just outside the open passenger entrance doorway for a realistic step-in glide
            intCurrPos.current.set(-2.25, 1.56, -4.85);
            intCurrYaw.current = Math.PI * 0.42; // Look into the doorway first
            intCurrPitch.current = -0.04;
            entryGlideTimer.current = 1.05;
          }
        },

        exitToExterior() {
          entryGlideTimer.current = 0;
          const p = EXTERIOR_PRESETS.exterior_default;
          const respPos = getResponsiveExteriorDefaultPos(size.width, size.height);
          if (!reducedMotion) {
            camera.position.set(-3.4, 2.05, -5.75);
          } else {
            camera.position.set(...respPos);
          }
          extGoalPos.current.set(...respPos);
          extGoalTarget.current.set(...p.target);
          extAnimating.current = !reducedMotion;
        },

        focusSeat(placement: Seat3DPlacementConfig) {
          entryGlideTimer.current = 0;
          const [sx, sy, sz] = placement.position;
          // Position camera safely across the central aisle, slightly forward of the seat
          const camX = sx < 0 ? 0.18 : -0.18;
          const camY = 1.62;
          const camZ = sz - 0.92;
          intGoalPos.current.set(camX, camY, camZ);
          clampCabinPosition(intGoalPos.current, cabinBounds);

          // Compute exact yaw & pitch looking directly at the seat headrest/cushion
          const targetX = sx;
          const targetY = sy + 0.54;
          const targetZ = sz + 0.04;
          const dx = targetX - intGoalPos.current.x;
          const dy = targetY - intGoalPos.current.y;
          const dz = targetZ - intGoalPos.current.z;
          const horizDist = Math.hypot(dx, dz) || 1;

          intGoalYaw.current = Math.atan2(dx, dz);
          intGoalPitch.current = THREE.MathUtils.clamp(
            Math.atan2(dy, horizDist),
            -0.65,
            0.55
          );
          intGoalFov.current = 46;

          if (reducedMotion) {
            intCurrPos.current.copy(intGoalPos.current);
            intCurrYaw.current = intGoalYaw.current;
            intCurrPitch.current = intGoalPitch.current;
          }
        },

        zoomBy(direction: "in" | "out") {
          if (viewMode === "exterior" && orbitRef.current) {
            const target = orbitRef.current.target;
            const offset = camera.position.clone().sub(target);
            const dist = offset.length();
            const factor = direction === "in" ? 0.8 : 1.25;
            const nextDist = THREE.MathUtils.clamp(dist * factor, 5.2, 28);
            offset.setLength(nextDist);
            extGoalPos.current.copy(target).add(offset);
            extGoalTarget.current.copy(target);
            extAnimating.current = true;
          } else {
            // In interior / seat mode, adjust FOV smoothly (never clipping walls!)
            const deltaFov = direction === "in" ? -7 : 7;
            intGoalFov.current = THREE.MathUtils.clamp(
              intGoalFov.current + deltaFov,
              32,
              64
            );
          }
        },

        walkCabin(direction: "forward" | "backward") {
          if (viewMode === "exterior") return;
          // Move smoothly along the aisle relative to current look direction Z component
          const forwardZ = Math.cos(intGoalYaw.current);
          const stepSign = forwardZ >= 0 ? 1 : -1;
          const move = (direction === "forward" ? 1 : -1) * stepSign * 0.9;
          intGoalPos.current.z += move;
          clampCabinPosition(intGoalPos.current, cabinBounds);
        },
      }),
      [camera, cabinBounds, reducedMotion, viewMode, size.width, size.height]
    );

    // Interior Pointer Look-Around + Wheel Aisle Navigation + Keyboard Navigation
    useEffect(() => {
      if (viewMode === "exterior") return;
      const dom = gl.domElement;
      const pointers = activePointers.current;

      const onPointerDown = (e: PointerEvent) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) {
          isDraggingInterior.current = true;
          lastPointer.current = { x: e.clientX, y: e.clientY };
          lastPinchDist.current = null;
        } else if (pointers.size === 2) {
          isDraggingInterior.current = false;
          const pts = Array.from(pointers.values());
          lastPinchDist.current = Math.hypot(
            pts[0].x - pts[1].x,
            pts[0].y - pts[1].y
          );
        }
        onUserInteraction?.();
      };

      const onPointerMove = (e: PointerEvent) => {
        if (pointers.has(e.pointerId)) {
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (pointers.size === 2) {
          const pts = Array.from(pointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDist.current !== null) {
            const delta = dist - lastPinchDist.current;
            intGoalFov.current = THREE.MathUtils.clamp(
              intGoalFov.current - delta * 0.08,
              32,
              64
            );
          }
          lastPinchDist.current = dist;
          return;
        }

        if (!isDraggingInterior.current) return;
        const dx = e.clientX - lastPointer.current.x;
        const dy = e.clientY - lastPointer.current.y;
        lastPointer.current = { x: e.clientX, y: e.clientY };

        const sensitivity = 0.0046;
        intGoalYaw.current += dx * sensitivity;
        intGoalPitch.current = THREE.MathUtils.clamp(
          intGoalPitch.current + dy * sensitivity,
          -0.62,
          0.54
        );
      };

      const onPointerUp = (e: PointerEvent) => {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) {
          lastPinchDist.current = null;
        }
        if (pointers.size === 0) {
          isDraggingInterior.current = false;
        } else if (pointers.size === 1) {
          const remaining = Array.from(pointers.values())[0];
          lastPointer.current = remaining;
          isDraggingInterior.current = true;
        }
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const step = THREE.MathUtils.clamp(e.deltaY * 0.0035, -0.65, 0.65);
        const dirZ = Math.cos(intGoalYaw.current) >= 0 ? -1 : 1;
        intGoalPos.current.z += step * dirZ;
        clampCabinPosition(intGoalPos.current, cabinBounds);
        onUserInteraction?.();
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (
          document.activeElement &&
          ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
        ) {
          return;
        }
        const dirZ = Math.cos(intGoalYaw.current) >= 0 ? 1 : -1;
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          intGoalPos.current.z += 0.65 * dirZ;
          clampCabinPosition(intGoalPos.current, cabinBounds);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          intGoalPos.current.z -= 0.65 * dirZ;
          clampCabinPosition(intGoalPos.current, cabinBounds);
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          intGoalYaw.current += 0.16;
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          intGoalYaw.current -= 0.16;
        }
      };

      dom.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
      dom.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("keydown", onKeyDown);

      return () => {
        isDraggingInterior.current = false;
        pointers.clear();
        lastPinchDist.current = null;
        dom.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        dom.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
      };
    }, [viewMode, gl, cabinBounds, onUserInteraction]);

    // Frame-rate independent smooth damping
    useFrame((_, delta) => {
      const dt = Math.min(delta, 0.05);
      const damp = reducedMotion ? 1 : 1 - Math.exp(-8 * dt);

      if (viewMode === "exterior") {
        if (extAnimating.current && orbitRef.current) {
          camera.position.lerp(extGoalPos.current, damp);
          orbitRef.current.target.lerp(extGoalTarget.current, damp);
          orbitRef.current.update();
          if (
            camera.position.distanceTo(extGoalPos.current) < 0.03 &&
            orbitRef.current.target.distanceTo(extGoalTarget.current) < 0.03
          ) {
            extAnimating.current = false;
          }
        }
        return;
      }

      // Interior / Seat Inspection damped camera update
      const moveDamp = entryGlideTimer.current > 0 ? Math.min(1, dt * 3.6) : damp;
      intCurrPos.current.lerp(intGoalPos.current, moveDamp);
      if (entryGlideTimer.current > 0) {
        entryGlideTimer.current = Math.max(0, entryGlideTimer.current - dt);
      } else {
        clampCabinPosition(intCurrPos.current, cabinBounds);
      }

      // Shortest-angle yaw lerp
      const yawDiff =
        Math.atan2(
          Math.sin(intGoalYaw.current - intCurrYaw.current),
          Math.cos(intGoalYaw.current - intCurrYaw.current)
        );
      intCurrYaw.current += yawDiff * damp;
      intCurrPitch.current = THREE.MathUtils.lerp(
        intCurrPitch.current,
        intGoalPitch.current,
        damp
      );

      camera.position.copy(intCurrPos.current);

      const cosP = Math.cos(intCurrPitch.current);
      lookTargetScratch.current.set(
        intCurrPos.current.x + Math.sin(intCurrYaw.current) * cosP,
        intCurrPos.current.y + Math.sin(intCurrPitch.current),
        intCurrPos.current.z + Math.cos(intCurrYaw.current) * cosP
      );
      camera.lookAt(lookTargetScratch.current);

      if (camera instanceof THREE.PerspectiveCamera) {
        if (Math.abs(camera.fov - intGoalFov.current) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, intGoalFov.current, damp);
          camera.updateProjectionMatrix();
        }
      }
    });

    if (viewMode !== "exterior") {
      return null;
    }

    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        enablePan={false}
        minDistance={5.2}
        maxDistance={28}
        minPolarAngle={0.08}
        maxPolarAngle={Math.PI / 2 - 0.04}
        rotateSpeed={0.78}
        zoomSpeed={0.9}
        onStart={() => {
          extAnimating.current = false;
          onUserInteraction?.();
        }}
      />
    );
  }
);
