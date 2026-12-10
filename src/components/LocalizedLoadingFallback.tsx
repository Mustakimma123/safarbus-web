"use client";

import React from "react";
import { useTranslation } from "@/context/SafarBusContext";

interface LocalizedLoadingFallbackProps {
  kind: "search" | "seatMap";
}

/** Localized Suspense fallback label respecting active EN/AS language. */
export function LocalizedLoadingFallback({
  kind,
}: LocalizedLoadingFallbackProps) {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F5F4] text-sm font-semibold text-gray-500">
      {kind === "seatMap" ? t.common.loadingSeatMap : t.common.loadingSearch}
    </div>
  );
}
