"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  BusFront,
  Check,
  Copy,
  Download,
  Mail,
  Share2,
  Ticket,
  X,
} from "lucide-react";
import { SAFAR_SPRING } from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeGender, localizeStopName } from "@/i18n/translations";
import {
  addDaysToDateStr,
  formatFullTicketDate,
  formatRupees,
  getInitials,
} from "@/lib/utils";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";
import { BookingRecord } from "@/types/safarbus";

interface ETicketModalProps {
  booking: BookingRecord | null;
  onClose: () => void;
}

export function ETicketModal({ booking, onClose }: ETicketModalProps) {
  return (
    <AnimatePresence>
      {booking && (
        <ETicketDialog key={booking.id} booking={booking} onClose={onClose} />
      )}
    </AnimatePresence>
  );
}

function ETicketDialog({
  booking,
  onClose,
}: {
  booking: BookingRecord;
  onClose: () => void;
}) {
  const { showToast } = useSafarBus();
  const { language, t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const arrivalDate = addDaysToDateStr(
    booking.journeyDate,
    booking.nextDayOffset
  );

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(booking.id).catch(() => {});
    setCopied(true);
    showToast(t.toast.copiedId(booking.id));
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShare = async () => {
    const shareText = `SafarBus ${t.eTicket.title} (${booking.id}): ${localizeStopName(
      booking.from,
      language
    )} → ${localizeStopName(booking.to, language)} • ${formatFullTicketDate(
      booking.journeyDate,
      language
    )} • ${booking.departureTime} (${booking.operatorName}).`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.eTicket.shareTitle(booking.id),
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(shareText).catch(() => {});
    showToast(t.eTicket.shareCopiedToast);
  };

  const handleSendEmail = () => {
    const target = booking.contactEmail || booking.contactPhone;
    const res = safarBackend.sendETicket(booking.id, target);
    showToast(
      res.status === "backend_not_connected"
        ? t.backend.sendTicketPending
        : res.message || t.backend.sendTicketPending,
      "info"
    );
  };

  const handleCancel = () => {
    const res = safarBackend.cancelBooking(booking.id);
    showToast(
      res.status === "backend_not_connected"
        ? t.backend.cancelPending
        : res.message || t.backend.cancelPending,
      "info"
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-xs p-0 md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.eTicket.title}
    >
      <motion.div
        initial={{ y: 28, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={SAFAR_SPRING}
        className="w-full md:max-w-lg bg-white rounded-t-3xl md:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 md:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="px-5 pt-3 pb-3 border-b border-gray-100 flex items-start justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-extrabold text-[#181326]">
                {t.eTicket.title}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                  booking.status === "confirmed"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : booking.status === "cancelled"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                {t.bookings.statusLabel[booking.status]}
              </span>
            </div>
            <SafarButton
              intent="secondary"
              enableRipple={false}
              onClick={handleCopyRef}
              className="mt-1 inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-xs font-mono font-semibold text-gray-500 hover:text-[#181326] cursor-pointer"
            >
              <span>{booking.id}</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-gray-400" />
              )}
            </SafarButton>
          </div>

          <SafarButton
            intent="icon"
            onClick={onClose}
            ariaLabel={t.eTicket.closeAria}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4 group-hover/btn:rotate-90 transition-transform duration-200" />
          </SafarButton>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-3.5 flex-1">
          <div className="bg-safar-ticket-banner rounded-2xl p-4 text-white shadow-md flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5" />
                {t.eTicket.bookingRefEyebrow}
              </p>
              <p className="text-base sm:text-lg font-extrabold font-mono tracking-tight mt-1 truncate">
                {booking.id}
              </p>
              <p className="text-xs text-white/85 mt-1 truncate">
                {localizeStopName(booking.from, language)} →{" "}
                {localizeStopName(booking.to, language)} •{" "}
                {booking.registrationNumber}
              </p>
            </div>

            <div className="p-2 rounded-xl bg-white shadow-sm shrink-0">
              <QrCodeSvg
                value={booking.id}
                size={74}
                ariaLabel={t.eTicket.qrCodeAria(booking.id)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE6E1] bg-white p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#EA580C] shrink-0">
                <BusFront className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {t.eTicket.busCoachLabel}
                </p>
                <p className="text-sm font-extrabold text-[#181326] truncate">
                  {booking.operatorName}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-mono text-[11px] font-bold shrink-0">
              {booking.registrationNumber}
            </span>
          </div>

          <div className="rounded-2xl border border-[#EAE6E1] bg-white p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                {t.eTicket.boardingLabel}
              </p>
              <p className="text-sm font-extrabold text-[#181326] mt-0.5">
                {localizeStopName(booking.from, language)}
              </p>
              <p className="text-[11px] text-gray-500">
                {formatFullTicketDate(booking.journeyDate, language)}
              </p>
            </div>

            <ArrowRight className="w-4 h-4 text-[#EA580C] shrink-0" />

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                {t.eTicket.droppingLabel}
              </p>
              <p className="text-sm font-extrabold text-[#181326] mt-0.5">
                {localizeStopName(booking.to, language)}
              </p>
              <p className="text-[11px] text-gray-500">
                {formatFullTicketDate(arrivalDate, language)}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-extrabold text-[#181326]">
              {t.eTicket.passengersSeatsTitle}
            </h3>
            <div className="space-y-2">
              {booking.passengers.map((pax, idx) => (
                <div
                  key={`${pax.name}-${pax.seatLabel}-${idx}`}
                  className="rounded-2xl border border-[#EAE6E1] bg-white p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-orange-50 border border-orange-100 text-[#EA580C] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {getInitials(pax.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181326] truncate">
                        {pax.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {t.eTicket.ageAndGender(
                          pax.age,
                          localizeGender(pax.gender, language)
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-orange-50 border border-orange-200/70 text-[#EA580C] text-xs font-extrabold shrink-0">
                    {pax.seatLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE6E1] bg-[#FAF9F8] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-gray-600">
              <span>{t.eTicket.baseFare}</span>
              <span className="font-bold text-[#181326]">
                {formatRupees(booking.baseFare)}.00
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>{t.eTicket.convenienceFee}</span>
              <span className="font-bold text-[#181326]">
                {formatRupees(booking.convenienceFee)}.00
              </span>
            </div>
            <div className="border-t border-gray-200 pt-2.5 flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#181326]">
                {t.eTicket.grandTotal}
              </span>
              <span className="text-base font-extrabold text-[#181326]">
                {formatRupees(booking.totalFare)}.00
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-2.5">
              <SafarButton
                intent="secondary"
                onClick={handlePrint}
                className="py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-extrabold text-[#181326] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t.eTicket.printBtn}</span>
              </SafarButton>
              <SafarButton
                intent="primary"
                onClick={handleShare}
                className="py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>{t.eTicket.shareBtn}</span>
              </SafarButton>
            </div>

            <SafarButton
              intent="muted"
              disabled={!IS_BACKEND_CONNECTED}
              onClick={handleSendEmail}
              className="w-full py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[#D97706] disabled:opacity-50 text-xs font-extrabold flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Mail className="w-4 h-4" />
              <span>{t.eTicket.sendEmailBtn}</span>
            </SafarButton>

            {booking.status === "confirmed" && (
              <SafarButton
                intent="muted"
                disabled={!IS_BACKEND_CONNECTED}
                onClick={handleCancel}
                className="w-full py-2.5 rounded-xl bg-rose-50/70 border border-rose-200 text-rose-600 disabled:opacity-50 text-xs font-extrabold flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Ban className="w-4 h-4" />
                <span>{t.eTicket.cancelTicketBtn}</span>
              </SafarButton>
            )}
          </div>

          <p className="text-[11px] text-center text-gray-400 pt-1 pb-2">
            {t.eTicket.boardingNote}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
