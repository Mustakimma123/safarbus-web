import * as THREE from "three";
import { CabinBounds3D } from "@/types/bus3d";
import { SeatStatus } from "@/types/safarbus";

/**
 * Checks whether the current browser can create a WebGL2 or WebGL rendering context.
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * Recursively disposes Three.js geometries, materials, and textures attached to an Object3D.
 */
export function disposeThreeObject(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => disposeMaterial(m));
    } else if (mat) {
      disposeMaterial(mat);
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  const textureKeys: (keyof THREE.MeshStandardMaterial)[] = [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "emissiveMap",
    "aoMap",
    "alphaMap",
    "bumpMap",
  ];
  for (const key of textureKeys) {
    const tex = std[key];
    if (tex && tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }
  mat.dispose();
}

export function clampCabinPosition(
  pos: THREE.Vector3,
  bounds?: CabinBounds3D
): THREE.Vector3 {
  const minX = bounds ? bounds.min[0] : -0.38;
  const maxX = bounds ? bounds.max[0] : 0.38;
  const minY = bounds ? bounds.min[1] : 1.24;
  const maxY = bounds ? bounds.max[1] : 1.88;
  const minZ = bounds ? bounds.min[2] : -4.65;
  const maxZ = bounds ? bounds.max[2] : 4.35;

  pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX);
  pos.y = THREE.MathUtils.clamp(pos.y, minY, maxY);
  pos.z = THREE.MathUtils.clamp(pos.z, minZ, maxZ);
  return pos;
}

export type NormalizedSeatVisualState =
  | "available"
  | "selected"
  | "booked"
  | "reserved"
  | "unavailable";

export function normalizeSeatVisualState(
  status: SeatStatus,
  isSelected: boolean
): NormalizedSeatVisualState {
  if (isSelected && status === "available") return "selected";
  if (status === "booked") return "booked";
  if (status === "female" || status === "reserved") return "reserved";
  if (status === "locked" || status === "unavailable") return "unavailable";
  return "available";
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to acquire 2D canvas context for texture generation.");
  }
  return [canvas, ctx];
}

/**
 * Generates crisp SafarBus luxury coach exterior lower-body & livery graphic texture.
 */
export function createLiverySideTexture(side: "left" | "right"): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(2048, 512);

  // Pearlescent coach base coat
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, "#F9F7F4");
  baseGrad.addColorStop(0.58, "#EFECE6");
  baseGrad.addColorStop(0.62, "#1E1033");
  baseGrad.addColorStop(1, "#130922");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 2048, 512);

  // Sweeping SafarBus orange & amber swoosh ribbon
  ctx.save();
  if (side === "right") {
    ctx.translate(2048, 0);
    ctx.scale(-1, 1);
  }

  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.bezierCurveTo(480, 225, 1180, 315, 2048, 175);
  ctx.lineTo(2048, 250);
  ctx.bezierCurveTo(1200, 385, 500, 290, 0, 340);
  ctx.closePath();
  const swoosh = ctx.createLinearGradient(0, 220, 2048, 220);
  swoosh.addColorStop(0, "#EA580C");
  swoosh.addColorStop(0.55, "#F97316");
  swoosh.addColorStop(1, "#F59E0B");
  ctx.fillStyle = swoosh;
  ctx.fill();

  // Accent magenta/plum pin-stripe
  ctx.beginPath();
  ctx.moveTo(0, 276);
  ctx.bezierCurveTo(480, 212, 1180, 302, 2048, 162);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#C83E4D";
  ctx.stroke();
  ctx.restore();

  // Subtle luggage bay panel seams and chrome latches
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 3;
  const bayXs = [580, 820, 1060, 1300];
  bayXs.forEach((bx) => {
    ctx.strokeRect(bx, 336, 225, 146);
    ctx.fillStyle = "#C7CBD1";
    ctx.fillRect(bx + 96, 452, 34, 10);
  });

  // Brand typography oriented properly for both coach sides
  ctx.save();
  ctx.fillStyle = "#181326";
  ctx.font = "800 54px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("Safar", 640, 148);
  const safarWidth = ctx.measureText("Safar").width;
  ctx.fillStyle = "#EA580C";
  ctx.fillText("Bus", 640 + safarWidth + 2, 148);

  ctx.fillStyle = "#475569";
  ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("PREMIUM VOLVO COACH • ASSAM INTERCITY", 642, 182);

  // Subtle side marker reflectors
  ctx.fillStyle = "#F59E0B";
  [260, 740, 1220, 1740].forEach((mx) => {
    ctx.fillRect(mx, 466, 28, 10);
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates glowing amber LED route display sign behind the upper windshield.
 */
export function createLedRouteSignTexture(routeText: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 192);
  ctx.fillStyle = "#09070D";
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle LED matrix grid sheen
  ctx.strokeStyle = "#1C1826";
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 1008, 176);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#F97316";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#FBBF24";
  ctx.font = "800 52px 'JetBrains Mono', monospace";
  ctx.fillText(routeText.toUpperCase(), 512, 78);

  ctx.shadowBlur = 6;
  ctx.fillStyle = "#F97316";
  ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("SAFARBUS PREMIUM DEMO • AC COACH", 512, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates authentic yellow commercial Indian HSRP license plate texture.
 */
export function createNumberPlateTexture(plate: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = "#FACC15";
  ctx.fillRect(0, 0, 512, 128);

  // Blue IND strip on left
  ctx.fillStyle = "#1D4ED8";
  ctx.fillRect(0, 0, 52, 128);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("IND", 26, 86);

  // Border & plate text
  ctx.strokeStyle = "#181326";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 122);

  ctx.fillStyle = "#181326";
  ctx.font = "800 48px 'JetBrains Mono', monospace";
  ctx.textBaseline = "middle";
  ctx.fillText(plate, 282, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Non-slip ribbed charcoal coach aisle floor texture.
 */
export function createAisleFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = "#201B29";
  ctx.fillRect(0, 0, 256, 512);

  // Longitudinal non-slip ribs & subtle warm flecks
  for (let x = 8; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? "#2D263A" : "#181320";
    ctx.fillRect(x, 0, 6, 512);
  }
  ctx.fillStyle = "rgba(245, 158, 11, 0.14)";
  for (let i = 0; i < 160; i++) {
    const px = (i * 47) % 250;
    const py = (i * 89) % 506;
    ctx.fillRect(px, py, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates crisp seat number badge texture mounted on each 3D headrest.
 */
export function createSeatLabelTexture(
  label: string,
  state: NormalizedSeatVisualState
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(160, 96);

  const bgMap: Record<NormalizedSeatVisualState, string> = {
    available: "#FFFFFF",
    selected: "#F97316",
    booked: "#94908C",
    reserved: "#FCE7F3",
    unavailable: "#FEF3C7",
  };
  const fgMap: Record<NormalizedSeatVisualState, string> = {
    available: "#181326",
    selected: "#FFFFFF",
    booked: "#F8FAFC",
    reserved: "#BE185D",
    unavailable: "#B45309",
  };
  const borderMap: Record<NormalizedSeatVisualState, string> = {
    available: "#CBD5E1",
    selected: "#FFF7ED",
    booked: "#64748B",
    reserved: "#F472B6",
    unavailable: "#F59E0B",
  };

  ctx.fillStyle = bgMap[state];
  ctx.beginPath();
  ctx.roundRect(6, 6, 148, 84, 22);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = borderMap[state];
  ctx.stroke();

  ctx.fillStyle = fgMap[state];
  ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 80, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Emergency exit illuminated green/white safety sign texture.
 */
export function createEmergencyExitTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = "#065F46";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#A7F3D0";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 38px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EMERGENCY EXIT", 256, 64);
  ctx.fillStyle = "#FDE047";
  ctx.font = "700 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("জৰুৰীকালীন বহিৰ্গমন", 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Driver instrument cluster & route telemetry screen texture.
 */
export function createDashboardScreenTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = "#0B1020";
  ctx.fillRect(0, 0, 512, 256);

  // Speedometer arc
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 140, 74, Math.PI * 0.85, Math.PI * 2.15);
  ctx.stroke();

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "800 44px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("00", 128, 145);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("KM/H", 128, 178);

  // Route card
  ctx.fillStyle = "#161F38";
  ctx.fillRect(236, 28, 250, 200);
  ctx.strokeStyle = "#F97316";
  ctx.lineWidth = 3;
  ctx.strokeRect(236, 28, 250, 200);

  ctx.textAlign = "left";
  ctx.fillStyle = "#FBBF24";
  ctx.font = "800 20px sans-serif";
  ctx.fillText("GUWAHATI → BAGHAPARA", 252, 66);

  ctx.fillStyle = "#34D399";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("AC CABIN: 21°C • OK", 252, 114);
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "600 17px sans-serif";
  ctx.fillText("COACH: VOLVO DEMO", 252, 154);
  ctx.fillStyle = "#F97316";
  ctx.fillText("DOORS READY", 252, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
