import { DEMO_COACH_3D_ASSET, DEMO_COACH_BUS_ID } from "@/data/demoCoachBus";
import { Bus3DAssetConfig } from "@/types/bus3d";
import { IS_BACKEND_CONNECTED } from "@/services/safarBackend";

/**
 * Reusable Bus 3D Asset Registry
 * ---------------------------------------------------------------------------
 * Currently serves the isolated temporary demo coach configuration when
 * `busId === DEMO_COACH_BUS_ID`. Once Supabase + Super Admin 3D uploads are
 * connected, resolve real `.glb` / `.gltf` assets and seat-mapping JSON here
 * without changing any 3D viewer components.
 */
export function getBus3DAssetByBusId(busId: string): Bus3DAssetConfig | null {
  if (!IS_BACKEND_CONNECTED && busId === DEMO_COACH_BUS_ID) {
    return DEMO_COACH_3D_ASSET;
  }

  // TODO (Supabase): Fetch published Bus3DAssetConfig from `bus_3d_assets` table
  // and signed/public storage URLs for exteriorModelUrl / interiorModelUrl / combinedModelUrl.
  return null;
}
