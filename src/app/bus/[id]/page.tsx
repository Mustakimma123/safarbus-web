"use client";

import React, { Suspense, use, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Box,
  Compass,
  Database,
  DoorOpen,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Bus3DViewerLazy } from "@/components/bus3d/Bus3DViewerLoader";
import { BusDetailsSheet } from "@/components/BusDetailsSheet";
import { LocalizedLoadingFallback } from "@/components/LocalizedLoadingFallback";
import {
  RevealCard,
  RevealHeading,
  RevealSection,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { SeatLayoutGrid } from "@/components/SeatLayoutGrid";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeStopName } from "@/i18n/translations";
import { formatShortDate, getTodayDateStr } from "@/lib/utils";
import { getBus3DAssetByBusId } from "@/services/bus3dRegistry";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";
import { Bus3DViewMode } from "@/types/bus3d";
import { BusSeat } from "@/types/safarbus";

function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function SeatSelectionContent({ params }: { params: Promise<{ id: string }> }) {
  const { id: busId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    origin: ctxOrigin,
    destination: ctxDest,
    journeyDate: ctxDate,
    setOrigin,
    setDestination,
    setJourneyDate,
    showToast,
  } = useSafarBus();
  const { language, t } = useTranslation();

  const from = searchParams.get("from") || ctxOrigin || "";
  const to = searchParams.get("to") || ctxDest || "";
  const date = searchParams.get("date") || ctxDate || getTodayDateStr();
  const viewParam = searchParams.get("view");

  const displayFrom = from
    ? localizeStopName(from, language)
    : t.search.originFallback;
  const displayTo = to
    ? localizeStopName(to, language)
    : t.search.destFallback;

  const decodedBusId = safeDecodeParam(busId);

  const busResult = useMemo(
    () =>
      safarBackend.getBusDetails(
        decodedBusId,
        from || "Origin",
        to || "Destination",
        date
      ),
    [decodedBusId, from, to, date]
  );
  const bus = busResult.data;

  const asset3d = useMemo(
    () => (bus ? getBus3DAssetByBusId(bus.asset3dId || bus.id) : null),
    [bus]
  );

  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerInitialMode, setViewerInitialMode] =
    useState<Bus3DViewMode>("exterior");

  // Auto-open 3D viewer if navigated via "Explore Bus in 3D" (?view=3d)
  useEffect(() => {
    if (viewParam === "3d" && asset3d) {
      const id = setTimeout(() => {
        setViewerInitialMode("exterior");
        setViewerOpen(true);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [viewParam, asset3d]);

  const searchReturnHref = `/search?from=${encodeURIComponent(
    from || bus?.from || "Origin"
  )}&to=${encodeURIComponent(
    to || bus?.to || "Destination"
  )}&date=${encodeURIComponent(date)}`;

  const openViewerInMode = (mode: Bus3DViewMode) => {
    setViewerInitialMode(mode);
    setViewerOpen(true);
  };

  const handleCloseViewer = () => {
    setViewerOpen(false);
    if (viewParam === "3d" && bus) {
      router.replace(
        `/bus/${encodeURIComponent(bus.id)}?from=${encodeURIComponent(
          from || bus.from
        )}&to=${encodeURIComponent(to || bus.to)}&date=${encodeURIComponent(
          date
        )}`,
        { scroll: false }
      );
    }
  };

  if (!bus || (!IS_BACKEND_CONNECTED && !bus.isDemo)) {
    return (
      <AppShell hideMobileNav>
        {/* Preserved Seat Selection Header & Legend Design */}
        <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <SafarLinkButton
                href={`/search?from=${encodeURIComponent(
                  from || "Origin"
                )}&to=${encodeURIComponent(
                  to || "Destination"
                )}&date=${encodeURIComponent(date)}`}
                intent="icon"
                surface="dark"
                ariaLabel={t.busDetails.backToResultsAria}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
              </SafarLinkButton>

              <RevealHeading
                immediate
                className="text-center min-w-0"
                title={
                  <h1 className="text-base sm:text-lg font-extrabold">
                    {t.busDetails.selectSeatsTitle}
                  </h1>
                }
                subtitle={
                  <p className="text-xs text-white/75 flex items-center justify-center gap-1.5 mt-0.5 truncate">
                    <span>{displayFrom}</span>
                    <ArrowRight className="w-3 h-3 text-[#F97316]" />
                    <span>{displayTo}</span>
                    <span>•</span>
                    <span>{formatShortDate(date, language)}</span>
                  </p>
                }
              />

              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/75 text-xs font-bold shrink-0">
                {t.busDetails.offlineBadge}
              </span>
            </div>

            <RevealSection
              immediate
              delay={0.05}
              className="bg-white/10 border border-white/10 rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-white border border-white/60 inline-block" />
                {t.busDetails.legend.available}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#3C1B33] border-2 border-[#F97316] inline-block" />
                {t.busDetails.legend.selected}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#CFCBC6] inline-block" />
                {t.busDetails.legend.booked}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#FCE7F3] border border-[#F472B6] inline-block" />
                {t.busDetails.legend.female}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#FEF3C7] border border-[#F59E0B] inline-block" />
                {t.busDetails.legend.locked}
              </span>
            </RevealSection>
          </div>
        </div>

        <div className="max-w-xl mx-auto px-4 py-12">
          <RevealCard
            immediate
            delay={0.08}
            className="bg-white rounded-3xl border border-[#EAE6E1] p-8 text-center space-y-3.5 shadow-xs"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 text-[#EA580C] flex items-center justify-center mx-auto">
              <Database className="w-7 h-7" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold uppercase tracking-wide">
              {t.common.backendIntegrationPending}
            </span>
            <h2 className="text-lg font-extrabold text-[#181326]">
              {t.busDetails.unavailableTitle}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              {t.busDetails.unavailableDesc}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <SafarLinkButton
                href={`/search?from=${encodeURIComponent(
                  from || "Origin"
                )}&to=${encodeURIComponent(
                  to || "Destination"
                )}&date=${encodeURIComponent(date)}`}
                intent="secondary"
                className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-[#181326]"
              >
                {t.busDetails.backToSearch}
              </SafarLinkButton>
              <SafarLinkButton
                href="/"
                intent="primary"
                className="px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
              >
                {t.busDetails.returnHome}
              </SafarLinkButton>
            </div>
          </RevealCard>
        </div>
      </AppShell>
    );
  }

  const handleToggleSeat = (seat: BusSeat) => {
    if (seat.status !== "available") return;
    setSelectedLabels((prev) =>
      prev.includes(seat.label)
        ? prev.filter((l) => l !== seat.label)
        : prev.length >= 6
        ? prev
        : [...prev, seat.label]
    );
  };

  const selectedSeatObjects = bus.seats.filter((s) =>
    selectedLabels.includes(s.label)
  );
  const baseSubtotal = selectedSeatObjects.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = selectedLabels.length * bus.convenienceFeePerSeat;
  const totalPayable = baseSubtotal + convenienceFee;

  const handleProceed = () => {
    if (bus.isDemo) {
      setOrigin(from || bus.from);
      setDestination(to || bus.to);
      setJourneyDate(date);
      setViewerOpen(false);
      router.push(
        `/checkout?busId=${encodeURIComponent(bus.id)}&from=${encodeURIComponent(
          from || bus.from
        )}&to=${encodeURIComponent(to || bus.to)}&date=${encodeURIComponent(
          date
        )}&seats=${encodeURIComponent(selectedLabels.join(","))}`
      );
      return;
    }

    const lockRes = safarBackend.lockSeats(bus.id, date, selectedLabels);
    if (!lockRes.ok) {
      showToast(
        lockRes.status === "backend_not_connected"
          ? t.backend.lockSeatsPending
          : lockRes.message || t.backend.lockSeatsPending,
        "info"
      );
    }
  };

  return (
    <AppShell hideMobileNav>
      <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SafarLinkButton
              href={searchReturnHref}
              intent="icon"
              surface="dark"
              ariaLabel={t.busDetails.backToResultsAria}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
            </SafarLinkButton>
            <RevealHeading
              immediate
              className="text-center min-w-0"
              title={
                <h1 className="text-base sm:text-lg font-extrabold">
                  {t.busDetails.selectSeatsTitle}
                </h1>
              }
              subtitle={
                <p className="text-xs text-white/75 mt-0.5 truncate">
                  {localizeStopName(bus.from, language)} →{" "}
                  {localizeStopName(bus.to, language)} •{" "}
                  {formatShortDate(date, language)}
                </p>
              }
            />
            {bus.isDemo ? (
              <span className="px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-extrabold shrink-0">
                {t.busDetails.demoPreviewBadge}
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0">
                {t.busDetails.liveBadge}
              </span>
            )}
          </div>

          <RevealSection
            immediate
            delay={0.05}
            className="bg-white/10 border border-white/10 rounded-2xl sm:rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[11px] font-semibold"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-white border border-white/60 inline-block" />
              {t.busDetails.legend.available}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#3C1B33] border-2 border-[#F97316] inline-block" />
              {t.busDetails.legend.selected}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#CFCBC6] inline-block" />
              {t.busDetails.legend.booked}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#FCE7F3] border border-[#F472B6] inline-block" />
              {t.busDetails.legend.reserved}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#FEF3C7] border border-[#F59E0B] inline-block" />
              {t.busDetails.legend.unavailable}
            </span>
          </RevealSection>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-48 space-y-4">
        {bus.isDemo && (
          <RevealSection immediate delay={0.04}>
            <div className="rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-amber-900">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{t.busDetails.demoMockWarning}</span>
            </div>
          </RevealSection>
        )}

        {asset3d && (
          <RevealCard
            immediate
            delay={0.06}
            className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#180C2B] via-[#271346] to-[#1D0F32] text-white border border-[#3B2364] shadow-lg"
          >
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-stretch">
              <div className="relative h-36 sm:h-auto min-h-[140px] bg-black/40 overflow-hidden">
                <Image
                  src={asset3d.previewImageUrl || bus.photos[0] || "/images/coach-exterior.jpg"}
                  alt={bus.busName || bus.operatorName}
                  fill
                  sizes="(max-width: 640px) 100vw, 180px"
                  className="object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-[#180C2B]/90 via-[#180C2B]/25 to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                  <Box className="w-3 h-3" />
                  3D
                </span>
              </div>

              <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold tracking-widest uppercase text-amber-300">
                    {t.busDetails.preview3dCardEyebrow}
                  </p>
                  <h2 className="text-base sm:text-lg font-extrabold text-white mt-0.5 leading-snug">
                    {t.busDetails.preview3dCardTitle}
                  </h2>
                  <p className="text-xs text-white/75 mt-1 leading-relaxed">
                    {t.busDetails.preview3dCardDesc}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SafarButton
                    intent="primary"
                    onClick={() => openViewerInMode("exterior")}
                    className="px-4 py-2.5 rounded-xl bg-safar-cta text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <Box className="w-4 h-4" />
                    <span>{t.busDetails.launch3dBtn}</span>
                  </SafarButton>

                  <button
                    type="button"
                    onClick={() => openViewerInMode("exterior")}
                    className="safar-focus-dark px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t.busDetails.quick3dExterior}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openViewerInMode("interior")}
                    className="safar-focus-dark px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t.busDetails.quick3dInterior}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openViewerInMode("seat")}
                    className="safar-focus-dark px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Armchair className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t.busDetails.quick3dSeats}</span>
                  </button>
                </div>
              </div>
            </div>
          </RevealCard>
        )}

        <RevealSection immediate delay={0.08}>
          <SeatLayoutGrid
            seats={bus.seats}
            selectedLabels={selectedLabels}
            hasDoubleDeck={bus.hasDoubleDeck}
            layoutLabel={bus.layoutLabel}
            onToggleSeat={handleToggleSeat}
          />
        </RevealSection>
      </div>

      <BusDetailsSheet
        bus={bus}
        journeyDate={date}
        selectedLabels={selectedLabels}
        baseSubtotal={baseSubtotal}
        convenienceFee={convenienceFee}
        totalPayable={totalPayable}
        onProceed={handleProceed}
      />

      <AnimatePresence>
        {viewerOpen && asset3d && (
          <Bus3DViewerLazy
            bus={bus}
            asset={asset3d}
            initialMode={viewerInitialMode}
            selectedLabels={selectedLabels}
            onToggleSeat={handleToggleSeat}
            onProceed={handleProceed}
            onClose={handleCloseViewer}
          />
        )}
      </AnimatePresence>
    </AppShell>
  );
}

export default function BusSeatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LocalizedLoadingFallback kind="seatMap" />}>
      <SeatSelectionContent params={params} />
    </Suspense>
  );
}
