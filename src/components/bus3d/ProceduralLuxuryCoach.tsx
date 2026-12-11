"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { Seat3DPlacementConfig } from "@/types/bus3d";
import { BusSeat } from "@/types/safarbus";
import {
  createAisleFloorTexture,
  createDashboardScreenTexture,
  createEmergencyExitTexture,
  createLedRouteSignTexture,
  createLiverySideTexture,
  createNumberPlateTexture,
  createSeatLabelTexture,
  disposeThreeObject,
  normalizeSeatVisualState,
  NormalizedSeatVisualState,
} from "@/components/bus3d/webglUtils";

interface ProceduralLuxuryCoachProps {
  seats: BusSeat[];
  placements: Seat3DPlacementConfig[];
  selectedLabels: string[];
  hoveredSeatLabel: string | null;
  focusedSeatLabel: string | null;
  doorOpen: boolean;
  reducedMotion: boolean;
  onSeatClick: (seat: BusSeat, placement: Seat3DPlacementConfig) => void;
  onSeatHover: (label: string | null) => void;
}

function normalizeSideUVs(
  geo: THREE.BufferGeometry,
  minZ: number,
  maxZ: number,
  minY: number,
  maxY: number,
  flipU: boolean
): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  const dz = maxZ - minZ || 1;
  const dy = maxY - minY || 1;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getX(i);
    const y = pos.getY(i);
    const rawU = THREE.MathUtils.clamp((z - minZ) / dz, 0, 1);
    const u = flipU ? 1 - rawU : rawU;
    const v = THREE.MathUtils.clamp((y - minY) / dy, 0, 1);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function buildSkirtGeometry(hasDoorCutout: boolean, flipU: boolean): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Front nose lower bumper at z = -6.15, y = 0.56
  s.moveTo(-6.15, 0.56);
  s.lineTo(-5.85, 0.36);

  if (hasDoorCutout) {
    // Up to doorway sill (-5.35 to -4.35)
    s.lineTo(-5.36, 0.36);
    s.lineTo(-5.36, 0.50);
    s.lineTo(-4.34, 0.50);
    s.lineTo(-4.34, 0.36);
  }

  // Front wheel arch at z = -3.45, y = 0.50, r = 0.58
  s.lineTo(-4.01, 0.36);
  s.absarc(-3.45, 0.50, 0.58, Math.PI + 0.24, -0.24, true);

  // Rear wheel arch at z = +3.10, y = 0.50, r = 0.58
  s.lineTo(2.54, 0.36);
  s.absarc(3.1, 0.50, 0.58, Math.PI + 0.24, -0.24, true);

  s.lineTo(5.96, 0.36);
  s.quadraticCurveTo(6.18, 0.42, 6.18, 0.72);
  s.lineTo(6.14, 1.88);

  if (hasDoorCutout) {
    // Wrap behind door opening cleanly
    s.lineTo(-4.34, 1.88);
    s.lineTo(-4.34, 0.50);
    s.lineTo(-5.36, 0.50);
    s.lineTo(-5.36, 1.88);
  }

  // Front windshield beltline sweep (meets sloped windshield base at z=-5.84, y=1.88)
  s.lineTo(-5.84, 1.88);
  s.quadraticCurveTo(-6.08, 1.34, -6.15, 0.56);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  });
  normalizeSideUVs(geo, -6.15, 6.18, 0.36, 1.88, flipU);
  geo.computeVertexNormals();
  return geo;
}

function buildRoofRailGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-5.36, 3.04);
  s.quadraticCurveTo(-5.26, 3.38, -4.72, 3.44);
  s.lineTo(5.65, 3.44);
  s.quadraticCurveTo(6.08, 3.40, 6.12, 2.84);
  s.lineTo(5.98, 2.84);
  s.lineTo(5.98, 3.08);
  s.lineTo(-5.24, 3.08);
  s.lineTo(-5.36, 3.04);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.computeVertexNormals();
  return geo;
}

function buildSeatGeometries() {
  // Contoured ergonomic seat cushion
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-0.18, -0.2);
  cushionShape.quadraticCurveTo(0, -0.23, 0.18, -0.2);
  cushionShape.quadraticCurveTo(0.21, 0, 0.19, 0.18);
  cushionShape.lineTo(-0.19, 0.18);
  cushionShape.quadraticCurveTo(-0.21, 0, -0.18, -0.2);

  const cushionGeo = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  cushionGeo.rotateX(Math.PI / 2);
  cushionGeo.computeVertexNormals();

  // Contoured backrest shell
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.18, 0);
  backShape.lineTo(0.18, 0);
  backShape.quadraticCurveTo(0.2, 0.34, 0.16, 0.62);
  backShape.quadraticCurveTo(0, 0.66, -0.16, 0.62);
  backShape.quadraticCurveTo(-0.2, 0.34, -0.18, 0);

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  backGeo.computeVertexNormals();

  const headrestGeo = new THREE.BoxGeometry(0.28, 0.17, 0.085);
  const armrestGeo = new THREE.BoxGeometry(0.042, 0.04, 0.31);
  const armrestPostGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.17, 8);
  const pedestalGeo = new THREE.CylinderGeometry(0.042, 0.056, 0.35, 10);
  const pedestalBaseGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.024, 12);
  const shellBackGeo = new THREE.BoxGeometry(0.35, 0.55, 0.024);
  const badgePlaneGeo = new THREE.PlaneGeometry(0.17, 0.102);

  return {
    cushionGeo,
    backGeo,
    headrestGeo,
    armrestGeo,
    armrestPostGeo,
    pedestalGeo,
    pedestalBaseGeo,
    shellBackGeo,
    badgePlaneGeo,
  };
}

type SeatGeometries = ReturnType<typeof buildSeatGeometries>;

interface WheelAssemblyProps {
  position: [number, number, number];
  isLeft: boolean;
  sharedGeos: {
    tireTorus: THREE.TorusGeometry;
    tireTread: THREE.CylinderGeometry;
    rimBarrel: THREE.CylinderGeometry;
    hubCap: THREE.CylinderGeometry;
    spoke: THREE.BoxGeometry;
    lug: THREE.CylinderGeometry;
  };
  materials: {
    rubber: THREE.MeshStandardMaterial;
    alloy: THREE.MeshStandardMaterial;
    darkAlloy: THREE.MeshStandardMaterial;
    orangeAccent: THREE.MeshStandardMaterial;
  };
}

function WheelAssembly({ position, isLeft, sharedGeos, materials }: WheelAssemblyProps) {
  const dir = isLeft ? -1 : 1;
  return (
    <group position={position}>
      {/* Tyre Tread & Rounded Sidewall */}
      <mesh
        rotation={[0, 0, Math.PI / 2]}
        geometry={sharedGeos.tireTread}
        material={materials.rubber}
        castShadow
        receiveShadow
      />
      <mesh
        position={[dir * 0.08, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={sharedGeos.tireTorus}
        material={materials.rubber}
        castShadow
      />
      <mesh
        position={[-dir * 0.08, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={sharedGeos.tireTorus}
        material={materials.rubber}
      />

      {/* Alloy Rim Barrel */}
      <mesh
        rotation={[0, 0, Math.PI / 2]}
        geometry={sharedGeos.rimBarrel}
        material={materials.darkAlloy}
      />

      {/* Outer Alloy Spokes & Center Hub */}
      <group position={[dir * 0.115, 0, 0]}>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          geometry={sharedGeos.hubCap}
          material={materials.orangeAccent}
        />
        {[0, 1, 2, 3, 4].map((idx) => (
          <mesh
            key={`spoke-${idx}`}
            rotation={[(idx * Math.PI) / 5, 0, 0]}
            geometry={sharedGeos.spoke}
            material={materials.alloy}
          />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const angle = (idx * Math.PI) / 4;
          return (
            <mesh
              key={`lug-${idx}`}
              position={[0.02, Math.cos(angle) * 0.14, Math.sin(angle) * 0.14]}
              rotation={[0, 0, Math.PI / 2]}
              geometry={sharedGeos.lug}
              material={materials.alloy}
            />
          );
        })}
      </group>
    </group>
  );
}

interface Seat3DMeshProps {
  seat: BusSeat;
  placement: Seat3DPlacementConfig;
  visualState: NormalizedSeatVisualState;
  isHovered: boolean;
  isFocused: boolean;
  geos: SeatGeometries;
  materials: Record<NormalizedSeatVisualState, THREE.MeshStandardMaterial>;
  frameMat: THREE.MeshStandardMaterial;
  accentSelectedMat: THREE.MeshStandardMaterial;
  hoverGlowMat: THREE.MeshStandardMaterial;
  labelTextures: Record<NormalizedSeatVisualState, THREE.CanvasTexture>;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

const Seat3DMesh = React.memo(function Seat3DMesh({
  seat,
  placement,
  visualState,
  isHovered,
  isFocused,
  geos,
  materials,
  frameMat,
  accentSelectedMat,
  hoverGlowMat,
  labelTextures,
  onSelect,
  onHoverChange,
}: Seat3DMeshProps) {
  const activeUpholstery =
    isHovered && seat.status === "available" && visualState !== "selected"
      ? hoverGlowMat
      : materials[visualState];

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return; // Ignore camera orbit drags
    onSelect();
  };

  return (
    <group
      name={placement.meshName || `seat_${seat.label}`}
      position={placement.position}
      rotation={[0, placement.rotationY || 0, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHoverChange(false);
      }}
    >
      {/* Anchored Floor Pedestal Base (strictly seated at deck y=0 local) */}
      <mesh
        position={[0, 0.012, 0.02]}
        geometry={geos.pedestalBaseGeo}
        material={frameMat}
      />
      <mesh
        position={[0, 0.19, 0.02]}
        geometry={geos.pedestalGeo}
        material={frameMat}
        castShadow
      />

      {/* Ergonomic Seat Cushion */}
      <mesh
        position={[0, 0.42, -0.02]}
        geometry={geos.cushionGeo}
        material={activeUpholstery}
        castShadow
        receiveShadow
      />

      {/* Reclined Winged Backrest Assembly */}
      <group position={[0, 0.41, 0.14]} rotation={[0.15, 0, 0]}>
        <mesh
          geometry={geos.backGeo}
          material={activeUpholstery}
          castShadow
          receiveShadow
        />

        {/* Rear Composite Shell & Tray Latch (+Z is behind the seat) */}
        <mesh
          position={[0, 0.32, 0.088]}
          geometry={geos.shellBackGeo}
          material={frameMat}
        />

        {/* Padded Headrest */}
        <mesh
          position={[0, 0.67, 0.025]}
          geometry={geos.headrestGeo}
          material={
            visualState === "selected" ? accentSelectedMat : activeUpholstery
          }
          castShadow
        />

        {/* Seat Number Badge (Front-facing toward -Z front of coach / aisle inspection) */}
        <mesh
          position={[0, 0.67, -0.026]}
          rotation={[0, Math.PI, 0]}
          geometry={geos.badgePlaneGeo}
        >
          <meshBasicMaterial map={labelTextures[visualState]} />
        </mesh>

        {/* Seat Number Badge (Rear-facing toward +Z behind row) */}
        <mesh
          position={[0, 0.67, 0.078]}
          geometry={geos.badgePlaneGeo}
        >
          <meshBasicMaterial map={labelTextures[visualState]} />
        </mesh>
      </group>

      {/* Left & Right Armrests */}
      {[-0.205, 0.205].map((ax, i) => (
        <group key={`arm-${i}`}>
          <mesh
            position={[ax, 0.51, 0.04]}
            geometry={geos.armrestPostGeo}
            material={frameMat}
          />
          <mesh
            position={[ax, 0.59, -0.01]}
            geometry={geos.armrestGeo}
            material={frameMat}
            castShadow
          />
        </group>
      ))}

      {/* Selection / Focus Beacon Ring */}
      {(visualState === "selected" || isFocused || (isHovered && seat.status === "available")) && (
        <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.27, 28]} />
          <meshBasicMaterial
            color={
              visualState === "selected"
                ? "#F97316"
                : isFocused
                ? "#38BDF8"
                : "#FBBF24"
            }
            transparent
            opacity={0.92}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
});

export function ProceduralLuxuryCoach({
  seats,
  placements,
  selectedLabels,
  hoveredSeatLabel,
  focusedSeatLabel,
  doorOpen,
  reducedMotion,
  onSeatClick,
  onSeatHover,
}: ProceduralLuxuryCoachProps) {
  const rootRef = useRef<THREE.Group>(null);
  const doorPivotRef = useRef<THREE.Group>(null);

  // Build reusable textures, geometries & materials once
  const resources = useMemo(() => {
    const leftLiveryTex = createLiverySideTexture("left");
    const rightLiveryTex = createLiverySideTexture("right");
    const ledSignTex = createLedRouteSignTexture("GUWAHATI → BAGHAPARA");
    const plateTex = createNumberPlateTexture("AS-01-SB-2026");
    const aisleTex = createAisleFloorTexture();
    const exitSignTex = createEmergencyExitTexture();
    const dashScreenTex = createDashboardScreenTexture();

    const leftSkirtGeo = buildSkirtGeometry(true, false);
    const rightSkirtGeo = buildSkirtGeometry(false, true);
    const roofRailGeo = buildRoofRailGeometry();
    const seatGeos = buildSeatGeometries();

    const wheelGeos = {
      tireTorus: new THREE.TorusGeometry(0.39, 0.11, 14, 28),
      tireTread: new THREE.CylinderGeometry(0.495, 0.495, 0.22, 28),
      rimBarrel: new THREE.CylinderGeometry(0.31, 0.31, 0.24, 24),
      hubCap: new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16),
      spoke: new THREE.BoxGeometry(0.025, 0.56, 0.048),
      lug: new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8),
    };

    const mats = {
      leftLivery: new THREE.MeshStandardMaterial({
        map: leftLiveryTex,
        roughness: 0.28,
        metalness: 0.24,
      }),
      rightLivery: new THREE.MeshStandardMaterial({
        map: rightLiveryTex,
        roughness: 0.28,
        metalness: 0.24,
      }),
      pearlBody: new THREE.MeshStandardMaterial({
        color: "#F3EFEA",
        roughness: 0.26,
        metalness: 0.22,
      }),
      plumBody: new THREE.MeshStandardMaterial({
        color: "#1B0E2E",
        roughness: 0.34,
        metalness: 0.32,
      }),
      orangeAccent: new THREE.MeshStandardMaterial({
        color: "#EA580C",
        roughness: 0.32,
        metalness: 0.28,
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: "#FBBF24",
        emissive: "#F59E0B",
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
      headlightGlow: new THREE.MeshStandardMaterial({
        color: "#FFFFFF",
        emissive: "#FEF3C7",
        emissiveIntensity: 2.2,
        roughness: 0.1,
      }),
      taillightGlow: new THREE.MeshStandardMaterial({
        color: "#EF4444",
        emissive: "#DC2626",
        emissiveIntensity: 1.9,
        roughness: 0.2,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: "#E2E8F0",
        roughness: 0.18,
        metalness: 0.88,
      }),
      darkTrim: new THREE.MeshStandardMaterial({
        color: "#15121C",
        roughness: 0.65,
        metalness: 0.2,
      }),
      glassExterior: new THREE.MeshPhysicalMaterial({
        color: "#0F172A",
        transparent: true,
        opacity: 0.34,
        roughness: 0.08,
        metalness: 0.15,
        reflectivity: 0.9,
        clearcoat: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      glassPartition: new THREE.MeshPhysicalMaterial({
        color: "#CBD5E1",
        transparent: true,
        opacity: 0.26,
        roughness: 0.14,
        depthWrite: false,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: "#18181B",
        roughness: 0.86,
        metalness: 0.05,
      }),
      alloy: new THREE.MeshStandardMaterial({
        color: "#CBD5E1",
        roughness: 0.22,
        metalness: 0.85,
      }),
      darkAlloy: new THREE.MeshStandardMaterial({
        color: "#334155",
        roughness: 0.38,
        metalness: 0.68,
      }),
      cabinWall: new THREE.MeshStandardMaterial({
        color: "#2C243B",
        roughness: 0.78,
        metalness: 0.06,
      }),
      cabinCeiling: new THREE.MeshStandardMaterial({
        color: "#EFECE6",
        roughness: 0.72,
        metalness: 0.04,
      }),
      ceilingCoveLed: new THREE.MeshStandardMaterial({
        color: "#FFF7ED",
        emissive: "#FDE68A",
        emissiveIntensity: 1.5,
      }),
      deckCarpet: new THREE.MeshStandardMaterial({
        color: "#2E273B",
        roughness: 0.85,
      }),
      aisleFloor: new THREE.MeshStandardMaterial({
        map: aisleTex,
        roughness: 0.65,
        metalness: 0.12,
      }),
      curtainFabric: new THREE.MeshStandardMaterial({
        color: "#4B355C",
        roughness: 0.88,
        metalness: 0.04,
      }),
      rackAluminum: new THREE.MeshStandardMaterial({
        color: "#CBD5E1",
        roughness: 0.35,
        metalness: 0.65,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({
        color: "#FACC15",
        roughness: 0.35,
        metalness: 0.3,
      }),
      seatFrame: new THREE.MeshStandardMaterial({
        color: "#1F1A2B",
        roughness: 0.55,
        metalness: 0.25,
      }),
      seatHoverGlow: new THREE.MeshStandardMaterial({
        color: "#FDBA74",
        emissive: "#EA580C",
        emissiveIntensity: 0.35,
        roughness: 0.45,
      }),
      seatSelectedAccent: new THREE.MeshStandardMaterial({
        color: "#F97316",
        emissive: "#EA580C",
        emissiveIntensity: 0.42,
        roughness: 0.4,
      }),
    };

    const seatStateMats: Record<NormalizedSeatVisualState, THREE.MeshStandardMaterial> = {
      available: new THREE.MeshStandardMaterial({
        color: "#ECE6DC",
        roughness: 0.68,
        metalness: 0.04,
      }),
      selected: new THREE.MeshStandardMaterial({
        color: "#43183A",
        emissive: "#9A3412",
        emissiveIntensity: 0.32,
        roughness: 0.52,
      }),
      booked: new THREE.MeshStandardMaterial({
        color: "#8D8883",
        roughness: 0.78,
        metalness: 0.02,
      }),
      reserved: new THREE.MeshStandardMaterial({
        color: "#F472B6",
        roughness: 0.62,
        metalness: 0.05,
      }),
      unavailable: new THREE.MeshStandardMaterial({
        color: "#D97706",
        roughness: 0.64,
        metalness: 0.12,
      }),
    };

    // Per-seat crisp badge textures cached per seat label x state
    const seatBadges = new Map<
      string,
      Record<NormalizedSeatVisualState, THREE.CanvasTexture>
    >();
    seats.forEach((s) => {
      seatBadges.set(s.label, {
        available: createSeatLabelTexture(s.label, "available"),
        selected: createSeatLabelTexture(s.label, "selected"),
        booked: createSeatLabelTexture(s.label, "booked"),
        reserved: createSeatLabelTexture(s.label, "reserved"),
        unavailable: createSeatLabelTexture(s.label, "unavailable"),
      });
    });

    return {
      leftLiveryTex,
      rightLiveryTex,
      ledSignTex,
      plateTex,
      aisleTex,
      exitSignTex,
      dashScreenTex,
      leftSkirtGeo,
      rightSkirtGeo,
      roofRailGeo,
      seatGeos,
      wheelGeos,
      mats,
      seatStateMats,
      seatBadges,
    };
  }, [seats]);

  // Clean GPU disposal when coach component unmounts
  useEffect(() => {
    const rootNode = rootRef.current;
    return () => {
      disposeThreeObject(rootNode);
      resources.leftLiveryTex.dispose();
      resources.rightLiveryTex.dispose();
      resources.ledSignTex.dispose();
      resources.plateTex.dispose();
      resources.aisleTex.dispose();
      resources.exitSignTex.dispose();
      resources.dashScreenTex.dispose();
      resources.seatBadges.forEach((rec) => {
        Object.values(rec).forEach((t) => t.dispose());
      });
    };
  }, [resources]);

  // Smooth articulated front passenger door swing
  useFrame((_, delta) => {
    if (!doorPivotRef.current) return;
    const targetRot = doorOpen ? -1.25 : 0;
    if (reducedMotion) {
      doorPivotRef.current.rotation.y = targetRot;
      return;
    }
    const lerpAlpha = 1 - Math.exp(-7 * Math.min(delta, 0.05));
    doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
      doorPivotRef.current.rotation.y,
      targetRot,
      lerpAlpha
    );
  });

  const placementByLabel = useMemo(() => {
    const map = new Map<string, Seat3DPlacementConfig>();
    placements.forEach((p) => map.set(p.label, p));
    return map;
  }, [placements]);

  const windowMullionZs = [-4.25, -2.75, -1.25, 0.25, 1.75, 3.25, 4.75];

  return (
    <group ref={rootRef} name="safarbus_luxury_coach_root">
      {/* ===================================================================
          1. CHASSIS, UNDERBODY & MULTI-PART WHEELS
          =================================================================== */}
      <mesh
        position={[0, 0.44, 0]}
        material={resources.mats.darkTrim}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[2.18, 0.14, 11.7]} />
      </mesh>

      {/* Wheel Well Liners */}
      {[
        [-0.96, 0.56, -3.45],
        [0.96, 0.56, -3.45],
        [-0.96, 0.56, 3.1],
        [0.96, 0.56, 3.1],
      ].map((pos, idx) => (
        <mesh
          key={`well-${idx}`}
          position={pos as [number, number, number]}
          material={resources.mats.darkTrim}
        >
          <boxGeometry args={[0.42, 0.58, 1.15]} />
        </mesh>
      ))}

      {/* 4 Multi-Part Wheels */}
      <WheelAssembly
        position={[-1.11, 0.5, -3.45]}
        isLeft
        sharedGeos={resources.wheelGeos}
        materials={resources.mats}
      />
      <WheelAssembly
        position={[1.11, 0.5, -3.45]}
        isLeft={false}
        sharedGeos={resources.wheelGeos}
        materials={resources.mats}
      />
      <WheelAssembly
        position={[-1.11, 0.5, 3.1]}
        isLeft
        sharedGeos={resources.wheelGeos}
        materials={resources.mats}
      />
      <WheelAssembly
        position={[1.11, 0.5, 3.1]}
        isLeft={false}
        sharedGeos={resources.wheelGeos}
        materials={resources.mats}
      />

      {/* ===================================================================
          2. EXTERIOR SCULPTED COACH SHELL, GLASS, DOORS, LIGHTS & ROOF
          =================================================================== */}
      {/* Left Lower Skirt with Door Cutout + SafarBus Livery */}
      <mesh
        position={[-1.18, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={resources.leftSkirtGeo}
        material={resources.mats.leftLivery}
        castShadow
        receiveShadow
      />

      {/* Right Lower Skirt + SafarBus Livery */}
      <mesh
        position={[1.27, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={resources.rightSkirtGeo}
        material={resources.mats.rightLivery}
        castShadow
        receiveShadow
      />

      {/* Left & Right Upper Roof Cant-Rails */}
      <mesh
        position={[-1.18, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={resources.roofRailGeo}
        material={resources.mats.pearlBody}
        castShadow
      />
      <mesh
        position={[1.27, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={resources.roofRailGeo}
        material={resources.mats.pearlBody}
        castShadow
      />

      {/* Front Sculpted Nose Fascia, Bumper, Grille, Headlights & License Plate */}
      <group name="front_fascia">
        {/* Lower aerodynamic bumper */}
        <mesh
          position={[0, 0.6, -6.04]}
          material={resources.mats.plumBody}
          castShadow
        >
          <boxGeometry args={[2.46, 0.44, 0.34]} />
        </mesh>
        {/* Front nose upper apron flush-raked up to windshield beltline (-5.84, 1.88) */}
        <mesh
          position={[0, 1.32, -5.94]}
          rotation={[0.24, 0, 0]}
          material={resources.mats.pearlBody}
          castShadow
        >
          <boxGeometry args={[2.46, 1.08, 0.28]} />
        </mesh>
        {/* Orange front SafarBus signature grille garnish */}
        <mesh
          position={[0, 1.24, -6.09]}
          rotation={[0.24, 0, 0]}
          material={resources.mats.orangeAccent}
        >
          <boxGeometry args={[1.64, 0.14, 0.05]} />
        </mesh>
        {/* Horizontal chrome grille louvers */}
        {[0.86, 0.96, 1.06].map((gy, idx) => (
          <mesh
            key={`grille-${idx}`}
            position={[0, gy, -6.17]}
            material={resources.mats.chrome}
          >
            <boxGeometry args={[1.26, 0.028, 0.05]} />
          </mesh>
        ))}

        {/* Front Number Plate */}
        <mesh position={[0, 0.6, -6.215]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.56, 0.14]} />
          <meshBasicMaterial map={resources.plateTex} />
        </mesh>

        {/* Left & Right Sculpted Headlamp Pods + LED DRL Strips */}
        {[-0.94, 0.94].map((hx, idx) => (
          <group key={`headlight-${idx}`} position={[hx, 0.84, -6.12]}>
            <mesh material={resources.mats.darkTrim}>
              <boxGeometry args={[0.42, 0.22, 0.14]} />
            </mesh>
            <mesh position={[0, 0.02, -0.06]} material={resources.mats.headlightGlow}>
              <boxGeometry args={[0.34, 0.1, 0.04]} />
            </mesh>
            <mesh position={[0, -0.07, -0.06]} material={resources.mats.amberGlow}>
              <boxGeometry args={[0.36, 0.03, 0.04]} />
            </mesh>
            {/* Fog Lamp */}
            <mesh
              position={[0, -0.25, -0.05]}
              rotation={[Math.PI / 2, 0, 0]}
              material={resources.mats.headlightGlow}
            >
              <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
            </mesh>
          </group>
        ))}

        {/* Raked Panoramic Front Windshield sloping aerodynamically backward (+0.364 rad) */}
        <mesh
          position={[0, 2.5, -5.6]}
          rotation={[0.364, 0, 0]}
          material={resources.mats.glassExterior}
        >
          <boxGeometry args={[2.32, 1.34, 0.04]} />
        </mesh>

        {/* Windshield A-Pillars matching exact windshield slope */}
        {[-1.2, 1.2].map((px, idx) => (
          <mesh
            key={`a-pillar-${idx}`}
            position={[px, 2.5, -5.6]}
            rotation={[0.364, 0, 0]}
            material={resources.mats.plumBody}
            castShadow
          >
            <boxGeometry args={[0.1, 1.38, 0.12]} />
          </mesh>
        ))}

        {/* Front Destination LED Matrix Board behind upper windshield */}
        <mesh position={[0, 2.9, -5.4]} rotation={[0.2, Math.PI, 0]}>
          <planeGeometry args={[1.48, 0.26]} />
          <meshBasicMaterial map={resources.ledSignTex} />
        </mesh>

        {/* Twin Windshield Wipers */}
        {[-0.45, 0.45].map((wx, idx) => (
          <mesh
            key={`wiper-${idx}`}
            position={[wx, 2.02, -5.81]}
            rotation={[0.364, 0, -0.42]}
            material={resources.mats.darkTrim}
          >
            <boxGeometry args={[0.025, 0.56, 0.02]} />
          </mesh>
        ))}

        {/* Twin Rabbit-Ear Side Mirrors */}
        {[-1.36, 1.36].map((mx, idx) => {
          const sideSign = idx === 0 ? -1 : 1;
          return (
            <group key={`mirror-${idx}`} position={[mx, 2.34, -5.84]}>
              <mesh
                position={[sideSign * -0.05, 0.05, 0.14]}
                rotation={[0, sideSign * 0.4, 0]}
                material={resources.mats.darkTrim}
              >
                <boxGeometry args={[0.04, 0.04, 0.36]} />
              </mesh>
              <mesh material={resources.mats.plumBody} castShadow>
                <boxGeometry args={[0.1, 0.38, 0.16]} />
              </mesh>
              <mesh position={[0, 0, 0.082]} material={resources.mats.chrome}>
                <planeGeometry args={[0.08, 0.34]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Left & Right Side Panoramic Glazing + Mullions */}
      {/* Right Side Window Strip */}
      <mesh
        position={[1.22, 2.38, 0.25]}
        material={resources.mats.glassExterior}
      >
        <boxGeometry args={[0.025, 1.0, 11.1]} />
      </mesh>
      {/* Left Side Window Strip (starts behind entrance door at z = -4.34) */}
      <mesh
        position={[-1.22, 2.38, 0.78]}
        material={resources.mats.glassExterior}
      >
        <boxGeometry args={[0.025, 1.0, 10.12]} />
      </mesh>

      {/* Structural Window Mullions (Left & Right) */}
      {windowMullionZs.map((mz, idx) => (
        <React.Fragment key={`mullion-${idx}`}>
          <mesh
            position={[-1.21, 2.4, mz]}
            material={resources.mats.plumBody}
            castShadow
          >
            <boxGeometry args={[0.075, 1.04, 0.08]} />
          </mesh>
          <mesh
            position={[1.21, 2.4, mz]}
            material={resources.mats.plumBody}
            castShadow
          >
            <boxGeometry args={[0.075, 1.04, 0.08]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Articulated Front-Left Passenger Entrance Door (pivots cleanly at z = -5.34) */}
      <group
        ref={doorPivotRef}
        position={[-1.24, 0, -5.34]}
        name="passenger_entrance_door"
      >
        {/* Lower solid door leaf */}
        <mesh
          position={[0, 1.06, 0.49]}
          material={resources.mats.plumBody}
          castShadow
        >
          <boxGeometry args={[0.055, 1.12, 0.96]} />
        </mesh>
        {/* Orange safety stripe on door */}
        <mesh
          position={[-0.032, 1.18, 0.49]}
          material={resources.mats.orangeAccent}
        >
          <boxGeometry args={[0.015, 0.12, 0.94]} />
        </mesh>
        {/* Upper full-height glass pane */}
        <mesh
          position={[0, 2.24, 0.49]}
          material={resources.mats.glassExterior}
        >
          <boxGeometry args={[0.035, 1.18, 0.88]} />
        </mesh>
        {/* Door perimeter frame */}
        <mesh
          position={[0, 2.84, 0.49]}
          material={resources.mats.darkTrim}
        >
          <boxGeometry args={[0.06, 0.08, 0.98]} />
        </mesh>
        <mesh
          position={[0, 1.68, 0.95]}
          material={resources.mats.darkTrim}
        >
          <boxGeometry args={[0.06, 2.34, 0.06]} />
        </mesh>
        {/* Chrome handle */}
        <mesh
          position={[-0.04, 1.38, 0.84]}
          material={resources.mats.chrome}
        >
          <boxGeometry args={[0.03, 0.16, 0.03]} />
        </mesh>
      </group>

      {/* Rear Facade, Engine Grille, Tail Lights & Rear Window */}
      <group name="rear_fascia">
        <mesh
          position={[0, 1.16, 6.08]}
          material={resources.mats.plumBody}
          castShadow
        >
          <boxGeometry args={[2.46, 1.56, 0.22]} />
        </mesh>
        {/* Rear Upper Window Surround */}
        <mesh position={[0, 3.16, 6.05]} material={resources.mats.pearlBody}>
          <boxGeometry args={[2.46, 0.56, 0.22]} />
        </mesh>
        {/* Rear Tinted Windshield */}
        <mesh
          position={[0, 2.44, 6.08]}
          material={resources.mats.glassExterior}
        >
          <boxGeometry args={[2.06, 0.92, 0.04]} />
        </mesh>
        {/* Rear Engine Vent Louvers */}
        {[0.72, 0.82, 0.92, 1.02].map((ry, idx) => (
          <mesh
            key={`rear-vent-${idx}`}
            position={[0, ry, 6.2]}
            material={resources.mats.darkTrim}
          >
            <boxGeometry args={[1.38, 0.03, 0.03]} />
          </mesh>
        ))}
        {/* Rear Accent Strip & License Plate */}
        <mesh position={[0, 1.54, 6.2]} material={resources.mats.orangeAccent}>
          <boxGeometry args={[1.82, 0.12, 0.03]} />
        </mesh>
        <mesh position={[0, 1.3, 6.2]}>
          <planeGeometry args={[0.52, 0.13]} />
          <meshBasicMaterial map={resources.plateTex} />
        </mesh>
        {/* Rear Vertical LED Tail Light Clusters */}
        {[-1.08, 1.08].map((rx, idx) => (
          <group key={`taillight-${idx}`} position={[rx, 1.24, 6.19]}>
            <mesh material={resources.mats.taillightGlow}>
              <boxGeometry args={[0.16, 0.56, 0.05]} />
            </mesh>
            <mesh position={[0, -0.34, 0]} material={resources.mats.amberGlow}>
              <boxGeometry args={[0.16, 0.1, 0.05]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Roof Deck, Streamlined AC Climate Pod & Dual Roof Hatches */}
      <group name="roof_structure">
        {/* Outer Roof Shell */}
        <mesh
          position={[0, 3.41, 0.42]}
          material={resources.mats.pearlBody}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[2.38, 0.09, 10.95]} />
        </mesh>
        {/* Front Curved Roof Fairing sloping down smoothly to top of windshield (-5.36, 3.12) */}
        <mesh
          position={[0, 3.26, -5.06]}
          rotation={[0.42, 0, 0]}
          material={resources.mats.pearlBody}
        >
          <boxGeometry args={[2.36, 0.11, 0.72]} />
        </mesh>

        {/* Central Streamlined AC Climate Unit */}
        <group position={[0, 3.57, -0.3]}>
          <mesh material={resources.mats.pearlBody} castShadow>
            <boxGeometry args={[1.48, 0.24, 3.35]} />
          </mesh>
          <mesh
            position={[0, 0.125, 0]}
            material={resources.mats.darkTrim}
          >
            <boxGeometry args={[1.22, 0.02, 2.7]} />
          </mesh>
          <mesh
            position={[0, -0.02, -1.68]}
            material={resources.mats.orangeAccent}
          >
            <boxGeometry args={[1.2, 0.08, 0.05]} />
          </mesh>
        </group>

        {/* Dual Emergency Roof Escape Hatches */}
        {[-3.05, 2.45].map((hz, idx) => (
          <group key={`hatch-${idx}`} position={[0, 3.47, hz]}>
            <mesh material={resources.mats.darkTrim}>
              <boxGeometry args={[0.82, 0.06, 0.72]} />
            </mesh>
            <mesh
              position={[0, 0.035, 0]}
              material={resources.mats.glassExterior}
            >
              <boxGeometry args={[0.7, 0.02, 0.6]} />
            </mesh>
          </group>
        ))}

        {/* Longitudinal Roof Rails */}
        {[-1.08, 1.08].map((rx, idx) => (
          <mesh
            key={`roof-rail-${idx}`}
            position={[rx, 3.47, 0.4]}
            material={resources.mats.chrome}
          >
            <boxGeometry args={[0.04, 0.04, 10.1]} />
          </mesh>
        ))}
      </group>

      {/* ===================================================================
          3. COHERENT FULL INTERIOR CABIN
          =================================================================== */}
      <group name="coach_interior_cabin">
        {/* Central Non-Slip Aisle Floor (y = 1.06m) */}
        <mesh
          position={[0, 1.04, 0.05]}
          material={resources.mats.aisleFloor}
          receiveShadow
        >
          <boxGeometry args={[0.58, 0.04, 10.95]} />
        </mesh>

        {/* Left & Right Raised Seat Plinths (top at y = 1.16m so seats sit flush!) */}
        <mesh
          position={[-0.73, 1.11, 0.62]}
          material={resources.mats.deckCarpet}
          receiveShadow
        >
          <boxGeometry args={[0.92, 0.1, 9.75]} />
        </mesh>
        <mesh
          position={[0.73, 1.11, 0.15]}
          material={resources.mats.deckCarpet}
          receiveShadow
        >
          <boxGeometry args={[0.92, 0.1, 10.65]} />
        </mesh>

        {/* Warm Amber LED Aisle Floor Accent Strips */}
        {[-0.275, 0.275].map((ax, idx) => (
          <mesh
            key={`aisle-led-${idx}`}
            position={[ax, 1.075, 0.55]}
            material={resources.mats.amberGlow}
          >
            <boxGeometry args={[0.018, 0.014, 9.5]} />
          </mesh>
        ))}

        {/* Interior Lower Side Wall Cladding & Window Sills (completely covers inner livery face) */}
        <mesh
          position={[-1.165, 1.5, 0.78]}
          material={resources.mats.cabinWall}
          receiveShadow
        >
          <boxGeometry args={[0.04, 0.76, 10.16]} />
        </mesh>
        <mesh
          position={[1.165, 1.5, 0.25]}
          material={resources.mats.cabinWall}
          receiveShadow
        >
          <boxGeometry args={[0.04, 0.76, 11.2]} />
        </mesh>
        {/* Front-left forward inner wall ahead of doorway */}
        <mesh
          position={[-1.165, 1.5, -5.6]}
          material={resources.mats.cabinWall}
        >
          <boxGeometry args={[0.04, 0.76, 0.52]} />
        </mesh>
        {/* Aluminum Window Sill Rails */}
        <mesh
          position={[-1.145, 1.88, 0.78]}
          material={resources.mats.rackAluminum}
        >
          <boxGeometry args={[0.055, 0.03, 10.16]} />
        </mesh>
        <mesh
          position={[1.145, 1.88, 0.25]}
          material={resources.mats.rackAluminum}
        >
          <boxGeometry args={[0.055, 0.03, 11.2]} />
        </mesh>

        {/* Pleated Cabin Curtains Hung Beside Window Mullions */}
        {windowMullionZs.slice(1).map((cz, idx) => (
          <React.Fragment key={`curtain-${idx}`}>
            {/* Left Side Pleated Curtain */}
            <group position={[-1.14, 2.34, cz]}>
              <mesh material={resources.mats.curtainFabric}>
                <boxGeometry args={[0.03, 0.88, 0.22]} />
              </mesh>
              <mesh
                position={[0.018, -0.1, 0]}
                material={resources.mats.orangeAccent}
              >
                <boxGeometry args={[0.012, 0.05, 0.23]} />
              </mesh>
            </group>
            {/* Right Side Pleated Curtain */}
            <group position={[1.14, 2.34, cz]}>
              <mesh material={resources.mats.curtainFabric}>
                <boxGeometry args={[0.03, 0.88, 0.22]} />
              </mesh>
              <mesh
                position={[-0.018, -0.1, 0]}
                material={resources.mats.orangeAccent}
              >
                <boxGeometry args={[0.012, 0.05, 0.23]} />
              </mesh>
            </group>
          </React.Fragment>
        ))}

        {/* Interior Vaulted Ceiling & Dual Indirect LED Cove Lighting */}
        <mesh
          position={[0, 3.24, 0.25]}
          material={resources.mats.cabinCeiling}
          receiveShadow
        >
          <boxGeometry args={[2.28, 0.05, 10.75]} />
        </mesh>
        {[-0.48, 0.48].map((lx, idx) => (
          <mesh
            key={`cove-led-${idx}`}
            position={[lx, 3.205, 0.3]}
            material={resources.mats.ceilingCoveLed}
          >
            <boxGeometry args={[0.045, 0.018, 9.95]} />
          </mesh>
        ))}

        {/* Cantilevered Overhead Luggage Racks (Left & Right) */}
        {[-0.86, 0.86].map((rx, idx) => {
          const isLeft = idx === 0;
          const innerSign = isLeft ? 1 : -1;
          return (
            <group key={`luggage-rack-${idx}`} position={[rx, 2.74, 0.68]}>
              {/* Main Shelf Tray */}
              <mesh
                material={resources.mats.cabinCeiling}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.58, 0.045, 9.3]} />
              </mesh>
              {/* Raised Inner Safety Lip / Handrail */}
              <mesh
                position={[innerSign * 0.28, 0.055, 0]}
                material={resources.mats.rackAluminum}
              >
                <boxGeometry args={[0.045, 0.09, 9.3]} />
              </mesh>
              {/* Passenger Service Unit Reading Lamp & AC Nozzle Pods */}
              {Array.from({ length: 10 }).map((_, rIdx) => (
                <group
                  key={`psu-${idx}-${rIdx}`}
                  position={[0, -0.028, -4.23 + rIdx * 0.9]}
                >
                  <mesh material={resources.mats.darkTrim}>
                    <boxGeometry args={[0.24, 0.015, 0.14]} />
                  </mesh>
                  <mesh
                    position={[innerSign * 0.06, -0.01, 0]}
                    material={resources.mats.ceilingCoveLed}
                  >
                    <cylinderGeometry args={[0.016, 0.016, 0.01, 8]} />
                  </mesh>
                </group>
              ))}
            </group>
          );
        })}

        {/* Front-Left Passenger Entrance Stairwell & Safety Grab Rails */}
        <group name="entrance_stairwell">
          {/* 3 Illuminated Entry Steps */}
          {[
            { y: 0.56, x: -1.04 },
            { y: 0.74, x: -0.82 },
            { y: 0.92, x: -0.58 },
          ].map((st, idx) => (
            <group key={`step-${idx}`} position={[st.x, st.y, -4.84]}>
              <mesh material={resources.mats.darkTrim} receiveShadow>
                <boxGeometry args={[0.28, 0.06, 0.92]} />
              </mesh>
              <mesh
                position={[-0.142, 0.025, 0]}
                material={resources.mats.amberGlow}
              >
                <boxGeometry args={[0.014, 0.014, 0.88]} />
              </mesh>
            </group>
          ))}
          {/* Curved Yellow Safety Handrails */}
          <mesh
            position={[-0.42, 1.56, -4.34]}
            material={resources.mats.safetyYellow}
          >
            <cylinderGeometry args={[0.02, 0.02, 1.02, 10]} />
          </mesh>
          <mesh
            position={[-0.42, 2.06, -4.64]}
            rotation={[Math.PI / 2, 0, 0]}
            material={resources.mats.safetyYellow}
          >
            <cylinderGeometry args={[0.02, 0.02, 0.62, 10]} />
          </mesh>
          {/* Frosted Glass Modesty Partition behind Entrance */}
          <mesh
            position={[-0.74, 1.72, -4.28]}
            material={resources.mats.cabinWall}
          >
            <boxGeometry args={[0.84, 0.74, 0.04]} />
          </mesh>
          <mesh
            position={[-0.74, 2.28, -4.28]}
            material={resources.mats.glassPartition}
          >
            <boxGeometry args={[0.8, 0.38, 0.025]} />
          </mesh>
        </group>

        {/* Right-Hand-Drive (RHD) Driver Cabin: Dashboard, Steering Wheel, Driver Seat */}
        <group name="driver_cockpit">
          {/* Sculpted Curved Front Dashboard Console */}
          <mesh
            position={[0.38, 1.48, -5.42]}
            material={resources.mats.darkTrim}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.48, 0.48, 0.54]} />
          </mesh>
          {/* Driver Side Wraparound Wing */}
          <mesh
            position={[0.98, 1.48, -5.06]}
            material={resources.mats.darkTrim}
          >
            <boxGeometry args={[0.32, 0.44, 0.48]} />
          </mesh>
          {/* Backlit Digital Speedometer & Route Telemetry Screen */}
          <mesh
            position={[0.64, 1.68, -5.14]}
            rotation={[-0.38, 0, 0]}
          >
            <planeGeometry args={[0.38, 0.19]} />
            <meshBasicMaterial map={resources.dashScreenTex} />
          </mesh>

          {/* Steering Column & 4-Spoke Steering Wheel */}
          <group position={[0.64, 1.66, -4.96]} rotation={[0.48, 0, 0]}>
            <mesh position={[0, -0.14, 0]} material={resources.mats.darkTrim}>
              <cylinderGeometry args={[0.045, 0.055, 0.28, 12]} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={resources.mats.darkTrim}>
              <torusGeometry args={[0.21, 0.022, 10, 28]} />
            </mesh>
            <mesh material={resources.mats.orangeAccent}>
              <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
            </mesh>
            {[0, 1, 2, 3].map((si) => (
              <mesh
                key={`wheel-spoke-${si}`}
                rotation={[0, 0, (si * Math.PI) / 2]}
                material={resources.mats.chrome}
              >
                <boxGeometry args={[0.39, 0.024, 0.018]} />
              </mesh>
            ))}
          </group>

          {/* Driver Suspended Captain Seat */}
          <group position={[0.64, 1.16, -4.64]}>
            <mesh position={[0, 0.18, 0]} material={resources.mats.darkTrim}>
              <cylinderGeometry args={[0.06, 0.08, 0.36, 12]} />
            </mesh>
            <mesh position={[0, 0.39, -0.02]} material={resources.mats.plumBody}>
              <boxGeometry args={[0.44, 0.09, 0.44]} />
            </mesh>
            <mesh
              position={[0, 0.74, 0.16]}
              rotation={[0.12, 0, 0]}
              material={resources.mats.plumBody}
            >
              <boxGeometry args={[0.42, 0.64, 0.09]} />
            </mesh>
            <mesh
              position={[0, 1.12, 0.2]}
              material={resources.mats.orangeAccent}
            >
              <boxGeometry args={[0.26, 0.15, 0.08]} />
            </mesh>
          </group>

          {/* Driver Modesty Partition */}
          <mesh
            position={[0.72, 1.72, -4.28]}
            material={resources.mats.cabinWall}
          >
            <boxGeometry args={[0.84, 0.74, 0.04]} />
          </mesh>
          <mesh
            position={[0.72, 2.28, -4.28]}
            material={resources.mats.glassPartition}
          >
            <boxGeometry args={[0.8, 0.38, 0.025]} />
          </mesh>

          {/* Fire Extinguisher near Front Bulkhead */}
          <mesh
            position={[-1.08, 1.44, -4.18]}
            material={resources.mats.taillightGlow}
          >
            <cylinderGeometry args={[0.055, 0.055, 0.38, 12]} />
          </mesh>
        </group>

        {/* Emergency Exit Plaques (Right Side Window + Rear Bulkhead) */}
        <mesh
          position={[1.15, 2.74, 0.95]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <planeGeometry args={[0.44, 0.14]} />
          <meshBasicMaterial map={resources.exitSignTex} />
        </mesh>
        <mesh position={[0, 2.98, 5.88]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.56, 0.17]} />
          <meshBasicMaterial map={resources.exitSignTex} />
        </mesh>

        {/* Rear Cabin Bulkhead Interior Wall & Subtle Accent Trim */}
        <mesh
          position={[0, 1.62, 5.86]}
          material={resources.mats.cabinWall}
          receiveShadow
        >
          <boxGeometry args={[2.32, 0.96, 0.08]} />
        </mesh>
        <mesh
          position={[0, 1.98, 5.81]}
          material={resources.mats.orangeAccent}
        >
          <boxGeometry args={[1.6, 0.04, 0.02]} />
        </mesh>
      </group>

      {/* ===================================================================
          4. ALL 40 INTERACTIVE 3D PASSENGER SEATS (2+2 SINGLE DECK)
          =================================================================== */}
      <group name="passenger_seats_40">
        {seats.map((seat) => {
          const placement = placementByLabel.get(seat.label);
          const badges = resources.seatBadges.get(seat.label);
          if (!placement || !badges) return null;

          const isSelected = selectedLabels.includes(seat.label);
          const visualState = normalizeSeatVisualState(seat.status, isSelected);

          return (
            <Seat3DMesh
              key={seat.id}
              seat={seat}
              placement={placement}
              visualState={visualState}
              isHovered={hoveredSeatLabel === seat.label}
              isFocused={focusedSeatLabel === seat.label}
              geos={resources.seatGeos}
              materials={resources.seatStateMats}
              frameMat={resources.mats.seatFrame}
              accentSelectedMat={resources.mats.seatSelectedAccent}
              hoverGlowMat={resources.mats.seatHoverGlow}
              labelTextures={badges}
              onSelect={() => onSeatClick(seat, placement)}
              onHoverChange={(hov) =>
                onSeatHover(hov ? seat.label : hoveredSeatLabel === seat.label ? null : hoveredSeatLabel)
              }
            />
          );
        })}
      </group>
    </group>
  );
}
