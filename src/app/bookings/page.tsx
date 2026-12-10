"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BusFront,
  Calendar,
  Check,
  Copy,
  Database,
  Ticket,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ETicketModal } from "@/components/ETicketModal";
import {
  AnimatedCount,
  RevealCard,
  RevealHeading,
  RevealSection,
  SAFAR_EASE,
  SAFAR_SPRING,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeStopName } from "@/i18n/translations";
import { formatFullTicketDate, formatRupees } from "@/lib/utils";
import { IS_BACKEND_CONNECTED } from "@/services/safarBackend";
import { BookingRecord } from "@/types/safarbus";

type BookingTab = "upcoming" | "completed" | "cancelled";

export default function BookingsPage() {
  const { bookings, showToast } = useSafarBus();
  const { language, t } = useTranslation();
  const [activeTab, setActiveTab] = useState<BookingTab>("upcoming");
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const upcomingList = useMemo(
    () => bookings.filter((b) => b.status === "confirmed"),
    [bookings]
  );
  const completedList = useMemo(
    () => bookings.filter((b) => b.status === "completed"),
    [bookings]
  );
  const cancelledList = useMemo(
    () => bookings.filter((b) => b.status === "cancelled"),
    [bookings]
  );

  const displayedList =
    activeTab === "upcoming"
      ? upcomingList
      : activeTab === "completed"
      ? completedList
      : cancelledList;

  const handleCopy = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedId(id);
    showToast(t.toast.copiedId(id));
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <AppShell>
      {/* Dark Header */}
      <div className="bg-safar-hero rounded-b-[28px] text-white pb-12 pt-5 sm:pt-7 px-4 sm:px-6 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-start justify-between gap-4">
          <RevealHeading
            immediate
            eyebrow={
              <p className="text-[11px] font-extrabold tracking-widest uppercase text-amber-400">
                {t.bookings.eyebrow}
              </p>
            }
            title={
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-0.5">
                {t.bookings.title}
              </h1>
            }
            subtitle={
              <p className="text-xs sm:text-sm text-white/75 mt-1">
                {t.bookings.subtitle}
              </p>
            }
          />

          <RevealCard
            immediate
            delay={0.06}
            className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center shrink-0"
          >
            <p className="text-xl font-extrabold leading-none">
              <AnimatedCount value={upcomingList.length} />
            </p>
            <p className="text-[10px] font-bold tracking-wider uppercase text-amber-300 mt-1">
              {t.bookings.upcomingStatLabel}
            </p>
          </RevealCard>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-7 relative z-10 space-y-5">
        {/* Segmented Tab Bar with Smooth Shared Indicator */}
        <RevealSection
          immediate
          delay={0.08}
          className="bg-white rounded-2xl p-1.5 shadow-md border border-[#EAE6E1]"
        >
          <div
            role="tablist"
            aria-label={t.bookings.tabListAria}
            className="grid grid-cols-3 gap-1"
          >
          {(
            [
              {
                id: "upcoming" as const,
                label: t.bookings.tabUpcoming(upcomingList.length),
              },
              {
                id: "completed" as const,
                label: t.bookings.tabCompleted(completedList.length),
              },
              {
                id: "cancelled" as const,
                label: t.bookings.tabCancelled(cancelledList.length),
              },
            ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`safar-focus relative py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer active:scale-[0.98] transition-transform ${
                  active ? "text-white" : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bookings-tab-pill"
                    transition={SAFAR_SPRING}
                    className="absolute inset-0 rounded-xl bg-safar-tab-active shadow-sm"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
          </div>
        </RevealSection>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: SAFAR_EASE }}
          >
            {displayedList.length === 0 ? (
              <RevealCard
                immediate
                delay={0.04}
                className="bg-white rounded-3xl border border-[#EAE6E1] p-8 sm:p-10 text-center space-y-3.5 shadow-xs"
              >
                <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
                  {IS_BACKEND_CONNECTED ? (
                    <Ticket className="w-7 h-7" />
                  ) : (
                    <Database className="w-7 h-7" />
                  )}
                </div>
                {!IS_BACKEND_CONNECTED && (
                  <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold uppercase tracking-wide">
                    {t.common.supabaseSyncPending}
                  </span>
                )}
                <h2 className="text-base font-extrabold text-[#181326]">
                  {t.bookings.emptyTitle(t.bookings.tabLabel[activeTab])}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                  {IS_BACKEND_CONNECTED
                    ? t.bookings.emptyDescConnected(
                        t.bookings.tabLabel[activeTab]
                      )
                    : t.bookings.emptyDescPending}
                </p>
                <SafarLinkButton
                  href="/"
                  intent="primary"
                  className="inline-block px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
                >
                  {t.bookings.searchRoutesCta}
                </SafarLinkButton>
              </RevealCard>
            ) : (
              <StaggerContainer immediate className="space-y-4">
                {displayedList.map((booking) => (
                  <StaggerItem key={booking.id} variant="scale">
                    <article
                      className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs hover:shadow-md transition p-5 overflow-hidden"
                    >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                          booking.status === "confirmed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                            : booking.status === "cancelled"
                            ? "bg-rose-50 text-rose-700 border border-rose-200/80"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {t.bookings.statusLabel[booking.status]}
                      </span>

                      <SafarButton
                        intent="secondary"
                        enableRipple={false}
                        onClick={() => handleCopy(booking.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200/80 text-[11px] font-mono font-bold text-gray-600 cursor-pointer"
                      >
                        <span>{booking.id}</span>
                        {copiedId === booking.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3 text-gray-400" />
                        )}
                      </SafarButton>
                    </div>

                    <div className="mt-3">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#181326]">
                        {booking.operatorName}
                      </h2>
                    </div>

                    <div className="mt-4 rounded-2xl bg-[#FAF9F8] border border-[#F0ECE6] p-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">
                          {t.bookings.sourceLabel}
                        </p>
                        <p className="text-sm font-extrabold text-[#181326] mt-0.5">
                          {localizeStopName(booking.from, language)}
                        </p>
                        <p className="text-xs font-bold text-gray-600">
                          {booking.departureTime}
                        </p>
                      </div>

                      <div className="flex flex-col items-center px-1">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-gray-200 text-[10px] font-bold text-gray-600 mb-1.5">
                          {booking.duration}
                        </span>
                        <div className="w-20 sm:w-28 flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]" />
                          <div className="h-[2px] flex-1 bg-gradient-to-r from-[#EA580C] to-[#24134B]" />
                          <span className="w-5 h-5 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center -mx-1">
                            <BusFront className="w-3 h-3 text-[#EA580C]" />
                          </span>
                          <div className="h-[2px] flex-1 bg-[#24134B]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#24134B]" />
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase text-gray-400">
                          {t.bookings.destinationLabel}
                        </p>
                        <p className="text-sm font-extrabold text-[#181326] mt-0.5">
                          {localizeStopName(booking.to, language)}
                        </p>
                        <p className="text-xs font-bold text-gray-600">
                          {booking.arrivalTime}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-gray-600">
                        <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                        {formatFullTicketDate(booking.journeyDate, language)}
                      </span>

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-bold text-[11px]">
                        <Users className="w-3.5 h-3.5 text-gray-500" />
                        {t.bookings.paxBadge(booking.passengers.length)}
                      </span>
                    </div>

                    <div className="ticket-divider my-4 border-t border-dashed border-gray-200" />

                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {t.bookings.totalFareLabel}
                        </p>
                        <p className="text-xl font-extrabold text-[#181326]">
                          {formatRupees(booking.totalFare)}
                        </p>
                      </div>

                      <SafarButton
                        intent="primary"
                        onClick={() => setSelectedBooking(booking)}
                        className="px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>{t.bookings.viewETicket}</span>
                      </SafarButton>
                    </div>
                    </article>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <ETicketModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </AppShell>
  );
}
