"use client";

import React, { Suspense, use, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Database } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BusDetailsSheet } from "@/components/BusDetailsSheet";
import {
  RevealCard,
  RevealHeading,
  RevealSection,
} from "@/components/motion/MotionPrimitives";
import { SafarLinkButton } from "@/components/motion/SafarButton";
import { SeatLayoutGrid } from "@/components/SeatLayoutGrid";
import { useSafarBus } from "@/context/SafarBusContext";
import { formatShortDate, getTodayDateStr } from "@/lib/utils";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";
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
  const searchParams = useSearchParams();
  const {
    origin: ctxOrigin,
    destination: ctxDest,
    journeyDate: ctxDate,
    showToast,
  } = useSafarBus();

  const from = searchParams.get("from") || ctxOrigin || "Origin";
  const to = searchParams.get("to") || ctxDest || "Destination";
  const date = searchParams.get("date") || ctxDate || getTodayDateStr();

  const busResult = useMemo(
    () =>
      safarBackend.getBusDetails(safeDecodeParam(busId), from, to, date),
    [busId, from, to, date]
  );
  const bus = busResult.data;

  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);

  if (!bus || !IS_BACKEND_CONNECTED) {
    return (
      <AppShell hideMobileNav>
        {/* Preserved Seat Selection Header & Legend Design */}
        <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <SafarLinkButton
                href={`/search?from=${encodeURIComponent(
                  from
                )}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(
                  date
                )}`}
                intent="icon"
                surface="dark"
                ariaLabel="Back to results"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
              </SafarLinkButton>

              <RevealHeading
                immediate
                className="text-center min-w-0"
                title={
                  <h1 className="text-base sm:text-lg font-extrabold">
                    Select Seats
                  </h1>
                }
                subtitle={
                  <p className="text-xs text-white/75 flex items-center justify-center gap-1.5 mt-0.5 truncate">
                    <span>{from}</span>
                    <ArrowRight className="w-3 h-3 text-[#F97316]" />
                    <span>{to}</span>
                    <span>•</span>
                    <span>{formatShortDate(date)}</span>
                  </p>
                }
              />

              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/75 text-xs font-bold shrink-0">
                Offline
              </span>
            </div>

            <RevealSection
              immediate
              delay={0.05}
              className="bg-white/10 border border-white/10 rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-white border border-white/60 inline-block" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#3C1B33] border-2 border-[#F97316] inline-block" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#CFCBC6] inline-block" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#FCE7F3] border border-[#F472B6] inline-block" />
                Female
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#FEF3C7] border border-[#F59E0B] inline-block" />
                Locked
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
              Backend Integration Pending
            </span>
            <h2 className="text-lg font-extrabold text-[#181326]">
              Live seat layout unavailable
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Real-time seat availability, coach photos, and seat locking will
              appear here once Supabase is connected.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <SafarLinkButton
                href={`/search?from=${encodeURIComponent(
                  from
                )}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(
                  date
                )}`}
                intent="secondary"
                className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-[#181326]"
              >
                Back to Search
              </SafarLinkButton>
              <SafarLinkButton
                href="/"
                intent="primary"
                className="px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
              >
                Return Home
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
    const lockRes = safarBackend.lockSeats(bus.id, date, selectedLabels);
    if (!lockRes.ok) {
      showToast(lockRes.message || "Seat locking requires backend connection", "info");
    }
  };

  return (
    <AppShell hideMobileNav>
      <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SafarLinkButton
              href="/search"
              intent="icon"
              surface="dark"
              ariaLabel="Back to results"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
            </SafarLinkButton>
            <RevealHeading
              immediate
              className="text-center min-w-0"
              title={
                <h1 className="text-base sm:text-lg font-extrabold">
                  Select Seats
                </h1>
              }
              subtitle={
                <p className="text-xs text-white/75 mt-0.5 truncate">
                  {bus.from} → {bus.to} • {formatShortDate(date)}
                </p>
              }
            />
            <span className="px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0">
              Live
            </span>
          </div>
        </div>
      </div>

      <RevealSection immediate delay={0.08} className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-48">
        <SeatLayoutGrid
          seats={bus.seats}
          selectedLabels={selectedLabels}
          hasDoubleDeck={bus.hasDoubleDeck}
          layoutLabel={bus.layoutLabel}
          onToggleSeat={handleToggleSeat}
        />
      </RevealSection>

      <BusDetailsSheet
        bus={bus}
        journeyDate={date}
        selectedLabels={selectedLabels}
        baseSubtotal={baseSubtotal}
        convenienceFee={convenienceFee}
        totalPayable={totalPayable}
        onProceed={handleProceed}
      />
    </AppShell>
  );
}

export default function BusSeatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F6F5F4] text-sm font-semibold text-gray-500">
          Loading seat map...
        </div>
      }
    >
      <SeatSelectionContent params={params} />
    </Suspense>
  );
}
