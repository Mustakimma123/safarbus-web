"use client";

import React from "react";
import { motion } from "framer-motion";
import { Armchair, Box, BusFront, ChevronRight } from "lucide-react";
import { SAFAR_EASE } from "@/components/motion/MotionPrimitives";
import { SafarLinkButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";
import { localizeStopName } from "@/i18n/translations";
import { BusService } from "@/types/safarbus";
import {
  addDaysToDateStr,
  formatDayMonthComma,
  formatRupees,
} from "@/lib/utils";

interface BusCardProps {
  bus: BusService;
  journeyDate: string;
  seatsLeftOverride?: number;
}

export const BusCard = React.memo(function BusCard({
  bus,
  journeyDate,
  seatsLeftOverride,
}: BusCardProps) {
  const { language, t } = useTranslation();
  const arrivalDate = addDaysToDateStr(journeyDate, bus.nextDayOffset);
  const seatsLeft =
    seatsLeftOverride !== undefined ? seatsLeftOverride : bus.seatsLeft;

  const seatHref = `/bus/${encodeURIComponent(bus.id)}?from=${encodeURIComponent(
    bus.from
  )}&to=${encodeURIComponent(bus.to)}&date=${encodeURIComponent(journeyDate)}`;
  const viewer3dHref = `${seatHref}&view=3d`;
  const has3DExperience = Boolean(bus.isDemo || bus.asset3dId);

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: SAFAR_EASE }}
      className="group bg-white rounded-2xl border border-[#EAE6E1] shadow-sm hover:shadow-md hover:border-orange-200 transition-all p-5 overflow-hidden"
    >
      {/* Top Operator & AC/NON-AC Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-extrabold text-[#181326] leading-tight">
              {bus.operatorName}
            </h3>
            {bus.isDemo && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#EA580C]/12 to-[#7E22CE]/12 border border-orange-300/70 text-[#C2410C] text-[10px] font-extrabold tracking-wide uppercase">
                <Box className="w-3 h-3" />
                {t.search.demoCoachBadge}
              </span>
            )}
          </div>
          {bus.busName && (
            <p className="text-xs font-bold text-[#24134B]/80 mt-0.5">
              {bus.busName}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDE047] border border-[#CA8A04]/40 text-[#181326] font-mono text-[11px] font-bold tracking-tight">
              <span className="text-[9px]">•</span>
              {bus.registrationNumber}
              <span className="text-[9px]">•</span>
            </span>
            <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
              • {bus.coachType}
            </span>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide shrink-0 ${
            bus.isAC
              ? "bg-sky-50 text-sky-700 border border-sky-200/70"
              : "bg-slate-100 text-slate-600 border border-slate-200/80"
          }`}
        >
          {bus.isAC ? t.search.acBadge : t.search.nonAcBadge}
        </span>
      </div>

      {/* Journey Timeline Row */}
      <div className="mt-5 grid grid-cols-[1fr_minmax(100px,1.4fr)_1fr] items-center gap-3">
        <div>
          <p className="text-base sm:text-lg font-extrabold text-[#181326]">
            {bus.departureTime}
          </p>
          <p className="text-xs font-semibold text-gray-600 mt-0.5 truncate">
            {localizeStopName(bus.from, language)}
          </p>
          <p className="text-[11px] text-gray-500">
            {formatDayMonthComma(journeyDate, language)}
          </p>
        </div>

        <div className="flex flex-col items-center">
          <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-[11px] font-bold text-gray-600 mb-2">
            {bus.duration}
          </span>
          <div className="w-full relative flex items-center">
            <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" />
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#EA580C] via-amber-500 to-[#24134B]" />
            <span className="w-6 h-6 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0 -mx-1 z-10 group-hover:scale-110 transition-transform">
              <BusFront className="w-3.5 h-3.5 text-[#EA580C]" />
            </span>
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#EA580C]/70 to-[#24134B]" />
            <span className="w-2 h-2 rounded-full bg-[#24134B] shrink-0" />
          </div>
        </div>

        <div className="text-right">
          <p className="text-base sm:text-lg font-extrabold text-[#181326]">
            {bus.arrivalTime}
          </p>
          <p className="text-xs font-semibold text-gray-600 mt-0.5 truncate">
            {localizeStopName(bus.to, language)}
          </p>
          <p className="text-[11px] text-gray-500">
            {formatDayMonthComma(arrivalDate, language)}
          </p>
        </div>
      </div>

      {/* Ticket Divider with Notches */}
      <div className="ticket-divider my-4 border-t border-dashed border-gray-200" />

      {/* Bottom Price & Book Now Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-gray-500">
            {t.search.startingFrom}
          </p>
          <p className="text-xl font-extrabold text-[#181326] leading-tight">
            {formatRupees(bus.basePrice)}
          </p>
          <p
            className={`text-[11px] font-bold mt-0.5 ${
              seatsLeft <= 5 ? "text-orange-600" : "text-emerald-600"
            }`}
          >
            {t.search.seatsLeft(seatsLeft)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {has3DExperience && (
            <SafarLinkButton
              href={viewer3dHref}
              intent="secondary"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-orange-50 border border-[#EA580C]/40 text-[#181326] text-xs sm:text-sm font-extrabold shadow-2xs"
            >
              <Box className="w-4 h-4 text-[#EA580C]" />
              <span>{t.search.explore3dBtn}</span>
            </SafarLinkButton>
          )}

          <SafarLinkButton
            href={seatHref}
            intent="primary"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-safar-cta text-white text-sm font-bold shadow-md hover:shadow-lg"
          >
            <Armchair className="w-4 h-4" />
            <span>{t.search.bookNow}</span>
            <ChevronRight className="w-4 h-4 -ml-1 group-hover/btn:translate-x-0.5 transition-transform" />
          </SafarLinkButton>
        </div>
      </div>
    </motion.article>
  );
});
