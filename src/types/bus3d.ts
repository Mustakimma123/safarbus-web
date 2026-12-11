import { BusSeat, DeckType, SeatKind } from "@/types/safarbus";

export type Bus3DModelFormat = "glb" | "gltf" | "procedural_demo";

export type Bus3DModelStatus =
  | "draft"
  | "processing"
  | "ready_for_review"
  | "published"
  | "archived"
  | "temporary_demo";

export type Bus3DCabinSourceMode =
  | "combined_glb"
  | "split_exterior_interior"
  | "procedural_demo";

export type Bus3DGalleryCategory =
  | "exterior_photo"
  | "interior_photo"
  | "seat_photo";

export interface Bus3DGalleryMediaItem {
  id: string;
  category: Bus3DGalleryCategory;
  url: string;
  caption?: string;
  altText?: string;
  mimeType?: string;
}

export interface Seat3DPlacementConfig {
  seatId: string;
  label: string;
  deck: DeckType;
  kind: SeatKind;
  row: number;
  col: number;
  /** Local coach-space position [x, y, z] in meters where -Z is front and +X is driver-right. */
  position: [number, number, number];
  /** Optional local Y rotation in radians (defaults to facing -Z forward). */
  rotationY?: number;
  /** Target node/mesh name inside an uploaded GLB/GLTF scene for automated seat binding. */
  meshName?: string;
  aisleSide: "left" | "right";
  positionType: "window" | "aisle";
}

export interface CabinBounds3D {
  min: [number, number, number];
  max: [number, number, number];
}

export interface SeatModelConfiguration {
  layoutType: string;
  totalSeats: number;
  seatMeshPrefix?: string;
  defaultSeatScale: [number, number, number];
  cabinBounds: CabinBounds3D;
  placements: Seat3DPlacementConfig[];
}

export interface Bus3DAssetConfig {
  busId: string;
  busName: string;
  isTemporaryDemo?: boolean;
  sourceMode: Bus3DCabinSourceMode;
  exteriorModelUrl?: string | null;
  interiorModelUrl?: string | null;
  combinedModelUrl?: string | null;
  previewImageUrl?: string | null;
  galleryImages: Bus3DGalleryMediaItem[];
  demonstrationVideoUrl?: string | null;
  seatConfiguration: BusSeat[];
  seatModelConfiguration: SeatModelConfiguration;
  modelFormat: Bus3DModelFormat;
  modelStatus: Bus3DModelStatus;
  notes?: string;
}

export type Bus3DViewMode = "exterior" | "interior" | "seat";

export type Bus3DCameraPreset =
  | "exterior_default"
  | "exterior_front"
  | "exterior_left"
  | "exterior_right"
  | "exterior_rear"
  | "exterior_roof"
  | "interior_entry"
  | "interior_front"
  | "interior_middle"
  | "interior_rear";

/**
 * Future Super Admin upload & publish workflow schema (Milestone: Supabase Storage + Admin Panel).
 * Note: Photographs and demonstration videos are supporting media only — interactive 3D navigation
 * requires an actual .glb or .gltf 3D asset.
 */
export type SuperAdminPublishStep =
  | "create_bus_profile"
  | "upload_3d_models"
  | "upload_supporting_media"
  | "configure_seat_mapping"
  | "preview_3d_scene"
  | "verify_seat_identifiers"
  | "publish_bus";

export interface SuperAdminBus3DUploadDraft {
  busId: string;
  operatorId: string;
  busName: string;
  coachType: string;
  sourceMode: Exclude<Bus3DCabinSourceMode, "procedural_demo">;
  modelFormat: Exclude<Bus3DModelFormat, "procedural_demo">;
  exteriorModelFile?: { name: string; sizeBytes: number; storagePath?: string } | null;
  interiorModelFile?: { name: string; sizeBytes: number; storagePath?: string } | null;
  combinedModelFile?: { name: string; sizeBytes: number; storagePath?: string } | null;
  previewImageUrl?: string | null;
  exteriorPhotos: string[];
  interiorPhotos: string[];
  seatPhotos: string[];
  demonstrationVideoUrl?: string | null;
  seatModelConfiguration?: SeatModelConfiguration;
  currentStep: SuperAdminPublishStep;
}

export interface Bus3DAssetReadinessResult {
  canPublishInteractive3D: boolean;
  missingRequirements: string[];
  hasValid3DGeometry: boolean;
  hasSupportingMedia: boolean;
  mappedSeatCount: number;
}

const VALID_3D_EXT_RE = /\.(glb|gltf)(\?.*)?$/i;

/**
 * Pure validation helper ensuring Super Admin uploads include genuine .glb/.gltf 3D models
 * (never confusing photos or videos for navigable 3D geometry).
 */
export function validateBus3DAssetReadiness(
  config: Bus3DAssetConfig
): Bus3DAssetReadinessResult {
  const missingRequirements: string[] = [];

  if (config.modelFormat === "procedural_demo") {
    return {
      canPublishInteractive3D: false,
      missingRequirements: [
        "Temporary procedural demo geometry cannot be published as a live real-bus GLB/GLTF asset.",
      ],
      hasValid3DGeometry: false,
      hasSupportingMedia:
        Boolean(config.previewImageUrl) ||
        config.galleryImages.length > 0 ||
        Boolean(config.demonstrationVideoUrl),
      mappedSeatCount: config.seatModelConfiguration.placements.length,
    };
  }

  const hasCombined =
    Boolean(config.combinedModelUrl) &&
    VALID_3D_EXT_RE.test(config.combinedModelUrl || "");
  const hasExterior =
    Boolean(config.exteriorModelUrl) &&
    VALID_3D_EXT_RE.test(config.exteriorModelUrl || "");
  const hasInterior =
    Boolean(config.interiorModelUrl) &&
    VALID_3D_EXT_RE.test(config.interiorModelUrl || "");

  const hasValid3DGeometry =
    config.sourceMode === "combined_glb"
      ? hasCombined
      : hasExterior && hasInterior;

  if (!hasValid3DGeometry) {
    missingRequirements.push(
      config.sourceMode === "combined_glb"
        ? "Upload a valid .glb or .gltf combined coach model."
        : "Upload both valid .glb/.gltf exterior and interior coach models."
    );
  }

  if (
    config.seatModelConfiguration.placements.length !==
    config.seatConfiguration.length
  ) {
    missingRequirements.push(
      "Every configured passenger seat must be mapped to a 3D seat placement."
    );
  }

  const hasSupportingMedia =
    Boolean(config.previewImageUrl) && config.galleryImages.length > 0;
  if (!hasSupportingMedia) {
    missingRequirements.push(
      "Add a preview photograph and supporting exterior/interior/seat photographs."
    );
  }

  return {
    canPublishInteractive3D: missingRequirements.length === 0,
    missingRequirements,
    hasValid3DGeometry,
    hasSupportingMedia,
    mappedSeatCount: config.seatModelConfiguration.placements.length,
  };
}
