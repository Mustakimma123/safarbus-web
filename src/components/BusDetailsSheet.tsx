"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Droplets,
  ShieldCheck,
  Snowflake,
  Star,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { SAFAR_EASE, SAFAR_SPRING } from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";
import { localizeAmenity, localizeStopName } from "@/i18n/translations";
import { BusService } from "@/types/safarbus";
import {
  addDaysToDateStr,
  formatDayMonthComma,
  formatRupees,
} from "@/lib/utils";

interface BusDetailsSheetProps {
  bus: BusService;
  journeyDate: string;
  selectedLabels: string[];
  baseSubtotal: number;
  convenienceFee: number;
  totalPayable: number;
  onProceed: () => void;
}

export function BusDetailsSheet({
  bus,
  journeyDate,
  selectedLabels,
  baseSubtotal,
  convenienceFee,
  totalPayable,
  onProceed,
}: BusDetailsSheetProps) {
  const { language, t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!previewPhoto && !expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewPhoto) setPreviewPhoto(null);
        else setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewPhoto, expanded]);

  const arrivalDate = addDaysToDateStr(journeyDate, bus.nextDayOffset);

  const amenityIcon = (name: string) => {
    const low = name.toLowerCase();
    if (low.includes("wifi"))
      return <Wifi className="w-3.5 h-3.5 text-purple-600" />;
    if (low.includes("ac"))
      return <Snowflake className="w-3.5 h-3.5 text-sky-600" />;
    if (low.includes("charg"))
      return <Zap className="w-3.5 h-3.5 text-amber-600" />;
    if (low.includes("water"))
      return <Droplets className="w-3.5 h-3.5 text-cyan-600" />;
    return <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />;
  };

  return (
    <>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs"
            onClick={() => setExpanded(false)}
          />
        )}
      </AnimatePresence>

      <motion.div
        layout
        transition={SAFAR_SPRING}
        className={`fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#EAE6E1] shadow-[0_-10px_40px_rgba(20,10,36,0.14)] rounded-t-3xl ${
          expanded ? "max-h-[88vh] flex flex-col" : ""
        }`}
      >
        <div className="max-w-3xl mx-auto w-full flex flex-col overflow-hidden flex-1">
          <div className="px-4 sm:px-6 pt-2.5 pb-2 shrink-0">
            <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mb-2" />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-[#181326] cursor-pointer"
              >
                {expanded ? (
                  <ArrowDown className="w-3.5 h-3.5 text-[#EA580C]" />
                ) : (
                  <ArrowUp className="w-3.5 h-3.5 text-[#EA580C]" />
                )}
                <span>
                  {expanded
                    ? t.busDetails.sheetCollapseHint
                    : t.busDetails.sheetExpandHint}
                </span>
              </button>

              <SafarButton
                intent="secondary"
                onClick={() => setExpanded((v) => !v)}
                className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-bold hover:bg-orange-100 cursor-pointer"
              >
                {expanded ? t.busDetails.collapse : t.busDetails.expand}
              </SafarButton>
            </div>
          </div>

          <div className="px-4 sm:px-6 py-2.5 border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-10 rounded-lg overflow-hidden border border-gray-200 shrink-0">
                <Image
                  src={bus.photos[0] || "/images/coach-exterior.jpg"}
                  alt={bus.operatorName}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-extrabold text-[#181326] truncate">
                  {bus.operatorName}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold uppercase">
                    {bus.coachType}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-mono text-[10px] font-semibold">
                    {bus.registrationNumber}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <span className="font-extrabold text-[#181326]">
                {bus.departureTime}
              </span>
              <div className="flex-1 flex items-center gap-1.5">
                <span className="h-[2px] flex-1 bg-gradient-to-r from-[#EA580C] to-amber-400 rounded" />
                <span className="px-2 py-0.5 rounded-full bg-gray-100 text-[10px] font-bold text-gray-600">
                  {bus.duration}
                </span>
                <span className="h-[2px] flex-1 bg-gradient-to-r from-amber-400 to-[#24134B] rounded" />
              </div>
              <span className="font-extrabold text-[#181326]">
                {bus.arrivalTime}
              </span>
            </div>
          </div>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.22, ease: SAFAR_EASE }}
                className="overflow-y-auto px-4 sm:px-6 py-4 space-y-6 flex-1"
              >
                <div>
                  <h4 className="text-sm font-extrabold text-[#181326] mb-2.5">
                    {t.busDetails.coachPhotos}
                  </h4>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                    {bus.photos.map((src, idx) => (
                      <button
                        key={`${src}-${idx}`}
                        type="button"
                        onClick={() => setPreviewPhoto(src)}
                        className="btn-tactile safar-focus relative w-44 h-28 rounded-2xl overflow-hidden border border-gray-200 shrink-0 hover:opacity-95 cursor-pointer"
                      >
                        <Image
                          src={src}
                          alt={t.busDetails.photoAlt(bus.operatorName, idx + 1)}
                          fill
                          sizes="176px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#181326] mb-2.5">
                    {t.busDetails.journeySchedule}
                  </h4>
                  <div className="rounded-2xl border border-[#EAE6E1] bg-white p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C] mt-1.5 shrink-0" />
                        <div>
                          <p className="text-sm font-extrabold text-[#181326]">
                            {localizeStopName(bus.from, language)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatDayMonthComma(journeyDate, language)}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {bus.boardingPointNote}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-[#181326]">
                        {bus.departureTime}
                      </span>
                    </div>

                    <div className="ml-1 pl-4 border-l-2 border-gray-200 py-1 text-xs font-semibold text-gray-400">
                      {bus.duration}
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#181326] mt-1.5 shrink-0" />
                        <div>
                          <p className="text-sm font-extrabold text-[#181326]">
                            {localizeStopName(bus.to, language)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatDayMonthComma(arrivalDate, language)}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {bus.droppingPointNote}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-[#181326]">
                        {bus.arrivalTime}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#181326] mb-2.5">
                    {t.busDetails.amenities}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {bus.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EAE6E1] text-xs font-bold text-[#181326]"
                      >
                        {amenityIcon(amenity)}
                        {localizeAmenity(amenity, language)}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#181326]">
                    {t.busDetails.ratingsTitle}
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5 mb-2.5">
                    {t.busDetails.ratingsSummary(
                      bus.ratingAverage.toFixed(1),
                      bus.reviewCount
                    )}
                  </p>

                  <div className="rounded-2xl border border-[#EAE6E1] p-4 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = bus.reviews.filter(
                        (r) => r.rating === stars
                      ).length;
                      const pct =
                        bus.reviews.length > 0
                          ? Math.round((count / bus.reviews.length) * 100)
                          : 0;
                      return (
                        <div
                          key={stars}
                          className="flex items-center gap-3 text-xs"
                        >
                          <span className="w-6 flex items-center gap-0.5 font-bold text-gray-600">
                            {stars}
                            <Star className="w-3 h-3 fill-gray-400 text-gray-400" />
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-4 text-right text-gray-500 font-semibold">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {bus.reviews.length === 0 ? (
                    <p className="text-xs text-gray-500 mt-2.5">
                      {t.busDetails.noReviewsYet}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {bus.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-xl bg-gray-50 border border-gray-100 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#181326]">
                              {rev.author}
                            </span>
                            <span className="text-amber-600 font-bold">
                              ★ {rev.rating}.0 • {rev.date}
                            </span>
                          </div>
                          <p className="text-gray-600 mt-1">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#181326] mb-2.5">
                    {t.busDetails.cancellationPolicy}
                  </h4>
                  <div className="rounded-2xl border border-[#EAE6E1] divide-y divide-gray-100 overflow-hidden">
                    {bus.cancellationPolicy.map((tier) => (
                      <div
                        key={tier.window}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-gray-600 font-medium">
                          {tier.window}
                        </span>
                        <span
                          className={`font-extrabold ${
                            tier.tone === "green"
                              ? "text-emerald-600"
                              : tier.tone === "orange"
                              ? "text-orange-600"
                              : "text-red-600"
                          }`}
                        >
                          {tier.refundText}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-gray-100 flex items-center justify-between gap-4 shrink-0">
            <div>
              <p className="text-xs font-medium text-gray-500">
                {selectedLabels.length > 0
                  ? t.busDetails.selectedSeatsPrefix(selectedLabels.join(", "))
                  : t.busDetails.selectYourSeats}
              </p>
              <div className="flex flex-wrap items-baseline gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold text-[#181326]">
                  {formatRupees(baseSubtotal)}
                </span>
                {selectedLabels.length > 0 && (
                  <span className="text-xs font-bold text-emerald-600">
                    {t.busDetails.convFeeText(
                      formatRupees(convenienceFee),
                      selectedLabels.length
                    )}
                  </span>
                )}
              </div>
            </div>

            <SafarButton
              intent="primary"
              disabled={selectedLabels.length === 0}
              onClick={onProceed}
              className={`px-5 py-3 rounded-2xl text-sm font-bold inline-flex items-center gap-1.5 ${
                selectedLabels.length > 0
                  ? "bg-safar-cta text-white shadow-lg hover:shadow-xl cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              {selectedLabels.length > 0 ? (
                <>
                  <span>
                    {t.busDetails.proceedWithSummary(
                      selectedLabels.length,
                      formatRupees(totalPayable)
                    )}
                  </span>
                  <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
                </>
              ) : (
                <>
                  <span>{t.busDetails.proceedToBook}</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </SafarButton>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {previewPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
            onClick={() => setPreviewPhoto(null)}
          >
            <SafarButton
              intent="icon"
              surface="dark"
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              ariaLabel={t.busDetails.closePhotoAria}
            >
              <X className="w-5 h-5 group-hover/btn:rotate-90 transition-transform duration-200" />
            </SafarButton>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full h-[75vh] rounded-2xl overflow-hidden"
            >
              <Image
                src={previewPhoto}
                alt={t.busDetails.coachPreviewAlt}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-contain rounded-2xl"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
