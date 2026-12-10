"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BusFront, ChevronRight, MapPin, Search, X } from "lucide-react";
import { SAFAR_EASE, SAFAR_SPRING } from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";
import { ROUTE_STOPS } from "@/data/stopsDirectory";
import {
  localizeStopName,
  localizeStopRegion,
  localizeStopType,
  STOP_LOCALIZATION,
} from "@/i18n/translations";
import { HubStop } from "@/types/safarbus";

interface CityPickerModalProps {
  open: boolean;
  mode: "origin" | "destination";
  selectedCity: string;
  otherCity: string;
  onSelect: (city: string) => void;
  onClose: () => void;
}

export function CityPickerModal(props: CityPickerModalProps) {
  return (
    <AnimatePresence>
      {props.open && <CityPickerDialog key={props.mode} {...props} />}
    </AnimatePresence>
  );
}

function CityPickerDialog({
  mode,
  selectedCity,
  otherCity,
  onSelect,
  onClose,
}: CityPickerModalProps) {
  const { language, t } = useTranslation();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const tTimer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(tTimer);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const filteredHubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ROUTE_STOPS.filter((hub) => {
      if (!q) return hub.popular || hub.name === "Guwahati";
      const metaAs = STOP_LOCALIZATION[hub.id];
      return (
        hub.name.toLowerCase().includes(q) ||
        hub.region.toLowerCase().includes(q) ||
        (metaAs &&
          (metaAs.nameAs.toLowerCase().includes(q) ||
            metaAs.regionAs.toLowerCase().includes(q)))
      );
    });
  }, [query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = ROUTE_STOPS.some(
    (h) =>
      h.name.toLowerCase() === trimmedQuery.toLowerCase() ||
      STOP_LOCALIZATION[h.id]?.nameAs.toLowerCase() ===
        trimmedQuery.toLowerCase()
  );

  const title =
    mode === "origin"
      ? t.cityPicker.chooseOriginTitle
      : t.cityPicker.chooseDestTitle;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        initial={{ y: 28, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={SAFAR_SPRING}
        className="w-full md:max-w-lg bg-white rounded-t-3xl md:rounded-3xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="px-5 pt-3 pb-3 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#181326]">{title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t.cityPicker.subtitle}
            </p>
          </div>
          <SafarButton
            intent="icon"
            onClick={onClose}
            ariaLabel={t.cityPicker.closeModalAria}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4 group-hover/btn:rotate-90 transition-transform duration-200" />
          </SafarButton>
        </div>

        <div className="px-5 pb-3">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border-2 border-[#EA580C]/80 bg-white focus-within:border-[#EA580C] focus-within:ring-2 focus-within:ring-orange-100 transition">
            <Search className="w-4 h-4 text-[#EA580C] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.cityPicker.placeholder}
              className="w-full text-sm text-[#181326] placeholder:text-gray-400 focus:outline-none bg-transparent"
            />
            {query && (
              <SafarButton
                intent="icon"
                onClick={() => setQuery("")}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 cursor-pointer"
                ariaLabel={t.cityPicker.clearSearchAria}
              >
                <X className="w-3.5 h-3.5 group-hover/btn:rotate-90 transition-transform duration-200" />
              </SafarButton>
            )}
          </div>
        </div>

        <div className="px-5 py-2 text-[11px] font-bold tracking-wider uppercase text-gray-500 border-b border-gray-100">
          {query ? t.cityPicker.matchingHeader : t.cityPicker.defaultHeader}
        </div>

        <div className="overflow-y-auto flex-1 divide-y divide-gray-100 px-3 pb-4">
          {trimmedQuery && !hasExactMatch && (
            <button
              type="button"
              onClick={() => {
                onSelect(trimmedQuery);
                onClose();
              }}
              className="w-full flex items-center justify-between gap-3 px-2.5 py-3 rounded-xl text-left hover:bg-orange-50/60 transition cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#EA580C]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#181326] truncate">
                    {t.cityPicker.useCustomStop(trimmedQuery)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {t.cityPicker.customStopSub}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
            </button>
          )}

          {filteredHubs.length === 0 && !trimmedQuery ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-gray-700">
                {t.cityPicker.noStopsLoaded}
              </p>
            </div>
          ) : (
            filteredHubs.map((hub: HubStop, idx: number) => {
              const isSelected =
                hub.name.toLowerCase() === selectedCity.toLowerCase();
              const isOther =
                otherCity.trim().length > 0 &&
                hub.name.toLowerCase() === otherCity.toLowerCase();
              const displayName = localizeStopName(hub.name, language);
              const displayRegion = localizeStopRegion(
                hub.id,
                hub.region,
                language
              );
              const displayType = localizeStopType(hub.type, language);
              return (
                <motion.button
                  key={hub.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(idx * 0.025, 0.2),
                    ease: SAFAR_EASE,
                  }}
                  onClick={() => {
                    onSelect(hub.name);
                    onClose();
                  }}
                  className={`group w-full flex items-center justify-between gap-3 px-2.5 py-3 rounded-xl text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-orange-50/80"
                      : "hover:bg-gray-50 active:bg-gray-100"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <BusFront className="w-4 h-4 text-[#EA580C]" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#181326] truncate">
                          {displayName}
                        </span>
                        {isSelected && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-600 text-white">
                            {t.cityPicker.selectedBadge}
                          </span>
                        )}
                        {isOther && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                            {t.cityPicker.willSwapBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        {displayRegion}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#EA580C] text-[11px] font-bold">
                      {displayType}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 group-hover:text-[#EA580C] transition-all" />
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
