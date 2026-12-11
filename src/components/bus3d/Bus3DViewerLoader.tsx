"use client";

import dynamic from "next/dynamic";
import type { Bus3DViewerModalProps } from "@/components/bus3d/Bus3DViewerModal";

/**
 * Browser-only Lazy Dynamic Loader for the Interactive 3D Coach Viewer.
 * Keeps Three.js, React Three Fiber, and Drei completely out of SSR and
 * initial page bundles until the user actually launches the 3D experience.
 */
export const Bus3DViewerLazy = dynamic<Bus3DViewerModalProps>(
  () =>
    import("@/components/bus3d/Bus3DViewerModal").then(
      (mod) => mod.Bus3DViewerModal
    ),
  { ssr: false }
);
