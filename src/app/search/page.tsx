"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Box,
  BusFront,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BusCard } from "@/components/BusCard";
import { DatePickerModal } from "@/components/DatePickerModal";
import { LocalizedLoadingFallback } from "@/components/LocalizedLoadingFallback";
import {
  AnimatedBusRouteTrack,
  RevealCard,
  RevealSection,
  SAFAR_EASE,
  SAFAR_SPRING,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeStopName } from "@/i18n/translations";
import {
  addDaysToDateStr,
  formatCompactDayMonth,
  formatShortDate,
  getTodayDateStr,
} from "@/lib/utils";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";

type FilterOption = "all" | "ac" | "non-ac" | "under-1200" | "night";
type SortOption = "cheapest" | "earliest" | "fastest" | "seats";

function SearchResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    origin: ctxOrigin,
    destination: ctxDest,
    journeyDate: ctxDate,
    passengersCount: ctxPax,
    setOrigin,
    setDestination,
    setJourneyDate,
  } = useSafarBus();
  const { language, t } = useTranslation();

  const todayStr = getTodayDateStr();
  const from = searchParams.get("from") || ctxOrigin || "";
  const to = searchParams.get("to") || ctxDest || "";
  const date = searchParams.get("date") || ctxDate || todayStr;
  const rawPaxParam = searchParams.get("pax");
  const parsedPax = rawPaxParam ? Number(rawPaxParam) : NaN;
  const pax =
    Number.isFinite(parsedPax) && parsedPax >= 1
      ? Math.min(6, Math.trunc(parsedPax))
      : ctxPax || 1;

  const [activeFilter, setActiveFilter] = useState<FilterOption>("all");
  const [sortBy, setSortBy] = useState<SortOption>("cheapest");
  const [sortOpen, setSortOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(e.target as Node)
      ) {
        setSortOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [sortOpen]);

  const prevDate = addDaysToDateStr(date, -1);
  const nextDate = addDaysToDateStr(date, 1);

  const searchResult = useMemo(
    () =>
      safarBackend.searchBuses({
        from,
        to,
        date,
        passengers: pax,
      }),
    [from, to, date, pax]
  );

  const rawBuses = searchResult.data;

  const filteredBuses = useMemo(() => {
    const list = rawBuses.filter((bus) => {
      if (activeFilter === "ac") return bus.isAC;
      if (activeFilter === "non-ac") return !bus.isAC;
      if (activeFilter === "under-1200") return bus.basePrice < 1200;
      if (activeFilter === "night") return bus.isNight;
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "cheapest") return a.basePrice - b.basePrice;
      if (sortBy === "fastest") return a.durationMinutes - b.durationMinutes;
      if (sortBy === "seats") return b.seatsLeft - a.seatsLeft;
      return a.departureTime.localeCompare(b.departureTime);
    });
    return sorted;
  }, [rawBuses, activeFilter, sortBy]);

  const navigateSearch = (newFrom: string, newTo: string, newDate: string) => {
    setOrigin(newFrom);
    setDestination(newTo);
    setJourneyDate(newDate);
    router.push(
      `/search?from=${encodeURIComponent(newFrom)}&to=${encodeURIComponent(
        newTo
      )}&date=${encodeURIComponent(newDate)}&pax=${pax}`
    );
  };

  const sortLabels: Record<SortOption, string> = t.search.sortOptions;

  const hasValidRoute = Boolean(
    from.trim() &&
      to.trim() &&
      from.trim().toLowerCase() !== to.trim().toLowerCase()
  );

  return (
    <AppShell>
      {/* Dark Header */}
      <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SafarLinkButton
              href="/"
              intent="icon"
              surface="dark"
              ariaLabel={t.search.backToSearchAria}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
            </SafarLinkButton>

            <motion.div
              key={`${from}-${to}-${date}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: SAFAR_EASE }}
              className="text-center min-w-0"
            >
              <h1 className="text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 truncate">
                <span>
                  {from ? localizeStopName(from, language) : t.search.originFallback}
                </span>
                <ArrowRight className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>
                  {to ? localizeStopName(to, language) : t.search.destFallback}
                </span>
              </h1>
              <p className="text-xs text-white/75 mt-0.5">
                {formatShortDate(date, language)} • {t.home.passengerOption(pax)}
              </p>
              {hasValidRoute && (
                <AnimatedBusRouteTrack
                  compact
                  className="max-w-[140px] mx-auto mt-1"
                />
              )}
            </motion.div>

            <motion.button
              type="button"
              disabled={!hasValidRoute}
              onClick={() => navigateSearch(to, from, date)}
              aria-label={t.search.swapRouteAria}
              title={t.search.swapRouteTitle}
              whileHover={hasValidRoute ? { rotate: 180 } : undefined}
              whileTap={hasValidRoute ? { scale: 0.92 } : undefined}
              transition={SAFAR_SPRING}
              className="safar-focus-dark w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center text-amber-300 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Date Strip */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <SafarButton
              intent="secondary"
              surface="dark"
              enableRipple={false}
              disabled={date <= todayStr}
              onClick={() => navigateSearch(from, to, prevDate)}
              className="px-2.5 sm:px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[11px] sm:text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5 group-hover/btn:-translate-x-0.5 transition-transform" />
              <span>{formatCompactDayMonth(prevDate, language)}</span>
            </SafarButton>

            <motion.div
              key={date}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, ease: SAFAR_EASE }}
              className="flex-1 min-w-0 bg-white text-[#181326] rounded-full py-2 px-2.5 sm:px-4 text-center text-[11px] sm:text-sm font-extrabold shadow-sm truncate"
            >
              {formatCompactDayMonth(date, language)} •{" "}
              <span className="text-gray-500">
                {t.search.busesCountBadge(rawBuses.length)}
              </span>
            </motion.div>

            <SafarButton
              intent="secondary"
              surface="dark"
              enableRipple={false}
              onClick={() => navigateSearch(from, to, nextDate)}
              className="px-2.5 sm:px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-[11px] sm:text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>{formatCompactDayMonth(nextDate, language)}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </SafarButton>

            <SafarButton
              intent="icon"
              surface="dark"
              onClick={() => setCalendarOpen(true)}
              ariaLabel={t.search.pickAnotherDateAria}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-white" />
            </SafarButton>
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls + Results Area */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <RevealSection immediate delay={0.04} className="relative z-30">
          <div className="flex items-center gap-2 pb-1">
            {/* Sort Dropdown outside overflow-x-auto so menu is never clipped */}
            <div ref={sortDropdownRef} className="relative shrink-0 z-30">
            <SafarButton
              intent="secondary"
              onClick={() => setSortOpen((v) => !v)}
              ariaLabel={t.search.sortButtonAria(sortLabels[sortBy])}
              className="px-3.5 py-2 rounded-full bg-white border border-[#EAE6E1] hover:border-orange-300 text-xs font-bold text-[#181326] flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#EA580C] group-hover/btn:scale-110 transition-transform" />
              <span>{t.search.sortLabel(sortLabels[sortBy])}</span>
            </SafarButton>

            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  role="menu"
                  aria-label={t.search.sortMenuAria}
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: SAFAR_EASE }}
                  className="absolute left-0 mt-1.5 w-48 bg-white rounded-2xl shadow-xl border border-[#EAE6E1] py-1.5 z-40 origin-top-left"
                >
                  {(Object.keys(sortLabels) as SortOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      role="menuitemradio"
                      aria-checked={sortBy === opt}
                      onClick={() => {
                        setSortBy(opt);
                        setSortOpen(false);
                      }}
                      className={`safar-focus w-full px-3.5 py-2 text-left text-xs font-bold transition cursor-pointer ${
                        sortBy === opt
                          ? "bg-orange-50 text-[#EA580C]"
                          : "text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {sortLabels[opt]}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1 py-0.5">
            {(
              [
                { id: "all", label: t.search.filterOptions.all },
                { id: "ac", label: t.search.filterOptions.ac },
                { id: "non-ac", label: t.search.filterOptions.nonAc },
                { id: "under-1200", label: t.search.filterOptions.under1200 },
                { id: "night", label: t.search.filterOptions.night },
              ] as { id: FilterOption; label: string }[]
            ).map((chip) => {
              const active = activeFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveFilter(chip.id)}
                  className={`safar-focus relative px-4 py-2 rounded-full text-xs font-bold shrink-0 cursor-pointer active:scale-95 transition-transform ${
                    active
                      ? "text-white"
                      : "bg-white border border-[#EAE6E1] text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="search-filter-pill"
                      transition={SAFAR_SPRING}
                      className="absolute inset-0 rounded-full bg-[#1A102B] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{chip.label}</span>
                </button>
              );
            })}
          </div>
          </div>
        </RevealSection>

        <RevealSection
          immediate
          delay={0.08}
          className="relative z-10 flex items-center justify-between text-xs"
        >
          <span className="font-extrabold text-[#181326]">
            {t.search.showingCount(filteredBuses.length)}
          </span>
          <span className="text-gray-500 font-medium">
            {IS_BACKEND_CONNECTED
              ? t.search.allTaxesIncluded
              : rawBuses.some((b) => b.isDemo)
              ? t.search.demoMockNotice
              : t.search.liveSyncPending}
          </span>
        </RevealSection>

        {!hasValidRoute ? (
          <RevealCard
            immediate
            delay={0.1}
            className="bg-white rounded-3xl border border-[#EAE6E1] p-10 text-center space-y-3 shadow-xs"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
              <BusFront className="w-7 h-7" />
            </div>
            <h2 className="text-base font-extrabold text-[#181326]">
              {t.search.selectRouteTitle}
            </h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {t.search.selectRouteDesc}
            </p>
            <SafarLinkButton
              href="/"
              intent="primary"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
            >
              <span>{t.search.chooseRouteCta}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </SafarLinkButton>
          </RevealCard>
        ) : !IS_BACKEND_CONNECTED && rawBuses.length === 0 ? (
          <RevealCard
            immediate
            delay={0.1}
            className="bg-white rounded-3xl border border-[#EAE6E1] p-8 sm:p-10 text-center space-y-3.5 shadow-xs"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 text-[#EA580C] flex items-center justify-center mx-auto">
              <Database className="w-7 h-7" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold uppercase tracking-wide">
              {t.common.backendIntegrationPending}
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#181326]">
              {t.search.pendingTitle}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              {t.search.pendingDescPrefix}{" "}
              <span className="font-bold text-[#181326]">
                {localizeStopName(from, language)} →{" "}
                {localizeStopName(to, language)}
              </span>{" "}
              {t.search.pendingDescOn}{" "}
              <span className="font-bold text-[#181326]">
                {formatShortDate(date, language)}
              </span>
              . {t.search.pendingDescSuffix}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <SafarButton
                intent="secondary"
                onClick={() => setCalendarOpen(true)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-[#181326] cursor-pointer"
              >
                {t.search.changeDate}
              </SafarButton>
              <SafarLinkButton
                href="/"
                intent="primary"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
              >
                <span>{t.search.modifySearch}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </SafarLinkButton>
            </div>
          </RevealCard>
        ) : filteredBuses.length === 0 ? (
          <RevealCard
            immediate
            delay={0.1}
            className="bg-white rounded-3xl border border-[#EAE6E1] p-10 text-center space-y-3"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
              <BusFront className="w-7 h-7" />
            </div>
            <h2 className="text-base font-extrabold text-[#181326]">
              {t.search.noFilterMatchTitle}
            </h2>
            <SafarButton
              intent="secondary"
              onClick={() => setActiveFilter("all")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A102B] text-white text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 group-hover/btn:-rotate-90 transition-transform duration-300" />
              <span>{t.search.resetFilters}</span>
            </SafarButton>
          </RevealCard>
        ) : (
          <div className="space-y-4">
            {!IS_BACKEND_CONNECTED && rawBuses.some((b) => b.isDemo) && (
              <div className="rounded-2xl bg-gradient-to-r from-[#1A102B] via-[#281544] to-[#1D0F2F] text-white p-4 border border-white/10 shadow-sm flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-400/35 text-amber-300 flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase">
                    {t.search.demoBannerTitle}
                  </p>
                  <p className="text-xs text-white/80 mt-0.5 leading-relaxed">
                    {t.search.demoBannerDesc}
                  </p>
                </div>
              </div>
            )}

            <StaggerContainer className="space-y-4">
              {filteredBuses.map((bus) => (
                <StaggerItem key={bus.id} variant="scale">
                  <BusCard bus={bus} journeyDate={date} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        )}
      </div>

      <DatePickerModal
        open={calendarOpen}
        selectedDate={date}
        onConfirm={(newD) => navigateSearch(from, to, newD)}
        onClose={() => setCalendarOpen(false)}
      />
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<LocalizedLoadingFallback kind="search" />}>
      <SearchResultsContent />
    </Suspense>
  );
}
