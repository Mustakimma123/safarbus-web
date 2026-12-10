"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpDown,
  Calendar,
  ChevronRight,
  History,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CityPickerModal } from "@/components/CityPickerModal";
import { DatePickerModal } from "@/components/DatePickerModal";
import {
  HeroTravelDecorLayer,
  ScrollLinkedSection,
  useResponsiveParallax,
} from "@/components/motion/HeroParallax";
import { ScenicBusAnimation } from "@/components/motion/ScenicBusAnimation";
import {
  RevealCard,
  RevealHeading,
  SAFAR_EASE,
  SAFAR_SPRING,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { SafarLogo } from "@/components/SafarLogo";
import { SpecialOffersCarousel } from "@/components/SpecialOffersCarousel";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { ROUTE_STOPS } from "@/data/stopsDirectory";
import {
  getTranslations,
  localizeStopName,
  localizeStopRegion,
  localizeStopType,
} from "@/i18n/translations";
import { formatShortDate } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { intensity, tier } = useResponsiveParallax();
  const { language, t } = useTranslation();

  const { scrollY } = useScroll();

  // Normalized 0..1 progress over the first 360px of window scroll so parallax
  // responds from pixel 1 even beneath the sticky 64px desktop header.
  const rawHeroProgress = useTransform(scrollY, [0, 360], [0, 1], { clamp: true });

  // Smooth spring inertia on hero scroll progression (zero React re-renders during scroll)
  const smoothHeroProgress = useSpring(rawHeroProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.35,
    restDelta: 0.001,
  });

  // Layer 1: Hero Background Photo (deepest layer, subtle downward drift + slow dolly-in)
  const bgY = useTransform(smoothHeroProgress, [0, 1], [0, 68 * intensity]);
  const bgScale = useTransform(
    smoothHeroProgress,
    [0, 1],
    [1.04, 1.04 + 0.09 * intensity]
  );
  const bgOpacity = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0.38, Math.max(0.16, 0.38 - 0.18 * intensity)]
  );

  // Layer 2: Background Lighting & Dual Ambient Glows
  const amberGlowY = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, 44 * intensity]
  );
  const amberGlowX = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, 26 * intensity]
  );
  const amberGlowScale = useTransform(
    smoothHeroProgress,
    [0, 1],
    [1, 1 + 0.18 * intensity]
  );
  const amberGlowOpacity = useTransform(
    smoothHeroProgress,
    [0, 0.9],
    [0.9, Math.max(0.25, 0.9 - 0.55 * intensity)]
  );
  const violetGlowY = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, 28 * intensity]
  );
  const violetGlowX = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, -20 * intensity]
  );

  // Layer 4: Hero Heading & Subtitle (gentle upward lift & fade out toward bottom rim)
  const heroTextY = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, -24 * intensity]
  );
  const heroTextScale = useTransform(
    smoothHeroProgress,
    [0, 1],
    [1, 1 - 0.025 * intensity]
  );
  const heroTextOpacity = useTransform(
    smoothHeroProgress,
    [0, 0.85],
    [1, Math.max(0.3, 1 - 0.65 * intensity)]
  );

  // Layer 5: Floating Search Card (controlled parallax bridge)
  const searchCardY = useTransform(
    smoothHeroProgress,
    [0, 1],
    [0, -14 * intensity]
  );

  // Layer 6: Supporting Trust Strip
  const trustY = useTransform(smoothHeroProgress, [0, 1], [0, -6 * intensity]);
  const trustOpacity = useTransform(
    smoothHeroProgress,
    [0, 0.95],
    [1, Math.max(0.7, 1 - 0.22 * intensity)]
  );

  const {
    setLanguage,
    origin,
    setOrigin,
    destination,
    setDestination,
    journeyDate,
    setJourneyDate,
    passengersCount,
    setPassengersCount,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    userProfile,
    showToast,
  } = useSafarBus();

  const [cityModal, setCityModal] = useState<"origin" | "destination" | null>(
    null
  );
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [formErrorKey, setFormErrorKey] = useState<
    "origin" | "dest" | "same" | null
  >(null);
  const [swapRotation, setSwapRotation] = useState(0);

  const formError =
    formErrorKey === "origin"
      ? t.home.errorOriginRequired
      : formErrorKey === "dest"
        ? t.home.errorDestRequired
        : formErrorKey === "same"
          ? t.home.errorSameCity
          : null;

  const handleSwapCities = () => {
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
    setSwapRotation((r) => r + 180);
    setFormErrorKey(null);
  };

  const handleSelectCity = (city: string) => {
    setFormErrorKey(null);
    if (cityModal === "origin") {
      if (destination && city.toLowerCase() === destination.toLowerCase()) {
        setDestination(origin);
      }
      setOrigin(city);
    } else if (cityModal === "destination") {
      if (origin && city.toLowerCase() === origin.toLowerCase()) {
        setOrigin(destination);
      }
      setDestination(city);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim()) {
      setFormErrorKey("origin");
      return;
    }
    if (!destination.trim()) {
      setFormErrorKey("dest");
      return;
    }
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setFormErrorKey("same");
      return;
    }

    setFormErrorKey(null);
    addRecentSearch(
      origin.trim(),
      destination.trim(),
      journeyDate,
      passengersCount
    );
    router.push(
      `/search?from=${encodeURIComponent(origin.trim())}&to=${encodeURIComponent(
        destination.trim()
      )}&date=${encodeURIComponent(journeyDate)}&pax=${passengersCount}`
    );
  };

  const handleRunRecent = (
    from: string,
    to: string,
    date: string,
    pax: number
  ) => {
    setOrigin(from);
    setDestination(to);
    setJourneyDate(date);
    setPassengersCount(pax);
    router.push(
      `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
        to
      )}&date=${encodeURIComponent(date)}&pax=${pax}`
    );
  };

  const toggleLanguage = () => {
    const next = language === "en" ? "as" : "en";
    setLanguage(next);
    showToast(getTranslations(next).common.switchToast, "info");
  };

  return (
    <AppShell>
      {/* Multi-Layered Parallax Hero Banner */}
      <section
        className="relative bg-safar-hero rounded-b-[32px] overflow-hidden pb-28 sm:pb-32"
      >
        {/* Layer 1: Hero Background Image with Entrance + Scroll Parallax */}
        <motion.div
          style={{ y: bgY, scale: bgScale, opacity: bgOpacity }}
          className="absolute inset-0 pointer-events-none will-change-transform"
        >
          <motion.div
            initial={{ opacity: 0.25, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: SAFAR_EASE }}
            className="relative w-full h-full"
          >
            <Image
              src="/images/hero-night-bus.jpg"
              alt={t.home.heroImageAlt}
              fill
              priority
              sizes="100vw"
              quality={75}
              className="object-cover mix-blend-luminosity"
            />
          </motion.div>
        </motion.div>

        {/* Layer 2: Ambient Lighting & Atmospheric Glows */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, ease: SAFAR_EASE }}
          style={{
            y: amberGlowY,
            x: amberGlowX,
            scale: amberGlowScale,
            opacity: amberGlowOpacity,
          }}
          aria-hidden="true"
          className="absolute -top-20 right-[8%] w-72 h-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none will-change-transform"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ duration: 0.85, delay: 0.1, ease: SAFAR_EASE }}
          style={{ y: violetGlowY, x: violetGlowX }}
          aria-hidden="true"
          className="absolute bottom-0 left-[5%] w-80 h-60 rounded-full bg-purple-600/20 blur-3xl pointer-events-none will-change-transform"
        />

        {/* Layer 3: Midground Travel Decorative Trajectory & Waypoints */}
        <HeroTravelDecorLayer
          scrollProgress={smoothHeroProgress}
          intensity={intensity}
        />

        {/* Atmospheric Gradient Scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#12081F]/80 via-[#1D0F2F]/60 to-[#12081F]/95 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8">
          {/* Mobile Top Bar */}
          <div className="flex md:hidden items-center justify-between mb-6">
            <SafarLogo />
            <div className="flex items-center gap-2">
              <SafarButton
                intent="icon"
                surface="dark"
                onClick={toggleLanguage}
                ariaLabel={t.common.switchLangAria}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-bold flex items-center justify-center cursor-pointer"
              >
                {language === "as" ? "EN" : "অ"}
              </SafarButton>
              <SafarLinkButton
                href="/account"
                intent="icon"
                surface="dark"
                ariaLabel={t.nav.account}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold flex items-center justify-center"
              >
                {userProfile.avatarInitials}
              </SafarLinkButton>
            </div>
          </div>

          {/* Layer 4: Hero Heading, Subtitle & Scroll-Linked Route Horizon */}
          <motion.div
            style={{ y: heroTextY, scale: heroTextScale, opacity: heroTextOpacity }}
            className="max-w-2xl pb-3 pt-1 sm:pt-3 origin-left will-change-transform"
          >
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: SAFAR_EASE }}
              className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight"
            >
              {t.home.heroTitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: SAFAR_EASE }}
              className="text-sm sm:text-base text-white/80 mt-1.5 font-medium"
            >
              {t.home.heroSubtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.14, ease: SAFAR_EASE }}
              className="mt-4"
            >
              <ScenicBusAnimation
                scrollProgress={smoothHeroProgress}
                intensity={intensity}
                tier={tier}
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-24 sm:-mt-28 relative z-10 space-y-6">
        {/* Layer 5: Elevated Floating Search Card (Spring Entrance + Controlled Parallax Bridge) */}
        <motion.div
          style={{ y: searchCardY }}
          className="will-change-transform"
        >
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SAFAR_SPRING, delay: 0.1 }}
            className="bg-white rounded-[28px] shadow-[0_18px_50px_rgba(24,19,38,0.12)] border border-[#EAE6E1] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <div className="flex items-center gap-6">
                <span className="relative text-sm font-extrabold text-[#181326] pb-3 -mb-3.5 border-b-2 border-[#24134B]">
                  {t.home.oneWay}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-gray-500" />
                <label htmlFor="pax-select" className="sr-only">
                  {t.home.passengersLabel}
                </label>
                <select
                  id="pax-select"
                  value={passengersCount}
                  onChange={(e) => setPassengersCount(Number(e.target.value))}
                  className="safar-focus text-xs font-bold text-[#181326] bg-gray-100 hover:bg-gray-200/70 rounded-full px-3 py-1.5 transition cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {t.home.passengerOption(n)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_0.9fr] gap-3 relative">
              {/* Origin Input */}
              <div className="relative">
                <div className="w-full h-13 px-4 rounded-2xl bg-[#F3F2F5] hover:bg-[#ECEAEF] border border-transparent hover:border-orange-200/70 focus-within:ring-2 focus-within:ring-[#EA580C] focus-within:ring-offset-2 focus-within:ring-offset-white flex items-center justify-between gap-2 transition">
                  <button
                    type="button"
                    onClick={() => setCityModal("origin")}
                    className="focus:outline-none flex-1 flex items-center gap-3 text-left min-w-0 h-full rounded-xl cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 text-gray-600 shrink-0" />
                    <span
                      className={`text-sm font-bold truncate ${
                        origin ? "text-[#181326]" : "text-gray-500 font-medium"
                      }`}
                    >
                      {origin
                        ? localizeStopName(origin, language)
                        : t.home.chooseOrigin}
                    </span>
                  </button>
                  {origin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOrigin("");
                      }}
                      aria-label={t.home.clearOriginAria}
                      className="btn-tactile safar-focus w-7 h-7 rounded-full text-gray-500 hover:text-[#181326] hover:bg-black/5 flex items-center justify-center shrink-0 cursor-pointer mr-9 md:mr-2 group"
                    >
                      <X className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-200" />
                    </button>
                  )}
                </div>

                {/* Floating Swap Button */}
                <motion.button
                  type="button"
                  onClick={handleSwapCities}
                  aria-label={t.home.swapAria}
                  animate={{ rotate: swapRotation }}
                  whileTap={{ scale: 0.9 }}
                  transition={SAFAR_SPRING}
                  className="safar-focus absolute right-3 md:-right-4 -bottom-4 md:top-1/2 md:-translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#F3E8FF] hover:bg-[#E9D5FF] border-2 border-white shadow-md flex items-center justify-center text-[#4C1D95] cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </motion.button>
              </div>

              {/* Destination Input */}
              <div className="relative">
                <div className="w-full h-13 px-4 rounded-2xl bg-[#F3F2F5] hover:bg-[#ECEAEF] border border-transparent hover:border-orange-200/70 focus-within:ring-2 focus-within:ring-[#EA580C] focus-within:ring-offset-2 focus-within:ring-offset-white flex items-center justify-between gap-2 transition">
                  <button
                    type="button"
                    onClick={() => setCityModal("destination")}
                    className="focus:outline-none flex-1 flex items-center gap-3 text-left min-w-0 h-full rounded-xl cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-gray-600 shrink-0" />
                    <span
                      className={`text-sm font-bold truncate ${
                        destination
                          ? "text-[#181326]"
                          : "text-gray-500 font-medium"
                      }`}
                    >
                      {destination
                        ? localizeStopName(destination, language)
                        : t.home.chooseDestination}
                    </span>
                  </button>
                  {destination && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDestination("");
                      }}
                      aria-label={t.home.clearDestinationAria}
                      className="btn-tactile safar-focus w-7 h-7 rounded-full text-gray-500 hover:text-[#181326] hover:bg-black/5 flex items-center justify-center shrink-0 cursor-pointer group"
                    >
                      <X className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-200" />
                    </button>
                  )}
                </div>
              </div>

              {/* Journey Date Picker Input */}
              <button
                type="button"
                onClick={() => setDateModalOpen(true)}
                className="btn-tactile safar-focus w-full h-13 px-4 rounded-2xl bg-[#F3F2F5] hover:bg-[#ECEAEF] border border-transparent hover:border-orange-200/70 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar className="w-4 h-4 text-gray-600 shrink-0" />
                  <span className="text-sm font-bold text-[#181326] truncate">
                    {formatShortDate(journeyDate, language)}
                  </span>
                </div>
                <span className="text-xs font-medium text-gray-500 shrink-0">
                  {t.home.depart}
                </span>
              </button>
            </div>

            <AnimatePresence>
              {formError && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="mt-3 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
                >
                  {formError}
                </motion.p>
              )}
            </AnimatePresence>

            <SafarButton
              type="submit"
              intent="primary"
              className="mt-4 w-full h-13 rounded-2xl bg-safar-cta text-white font-extrabold text-base shadow-lg hover:shadow-xl cursor-pointer"
            >
              {t.home.searchButton}
            </SafarButton>
          </motion.form>
        </motion.div>

        {/* Layer 6: Trust Guarantee Strip */}
        <motion.div
          style={{ y: trustY, opacity: trustOpacity }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.2, ease: SAFAR_EASE }}
          className="flex items-center justify-center gap-2 text-xs font-medium text-gray-500 will-change-transform"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{t.home.trustStrip}</span>
        </motion.div>

        {/* Scroll-Linked Home Section 1: Recent Searches */}
        <ScrollLinkedSection intensity={intensity} className="space-y-3">
          <RevealHeading className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#181326]">
              {t.home.recentSearches}
            </h2>
            {recentSearches.length > 0 && (
              <SafarButton
                intent="danger"
                enableRipple={false}
                onClick={clearRecentSearches}
                className="px-2 py-1 rounded-lg text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                {t.common.clear}
              </SafarButton>
            )}
          </RevealHeading>

          {recentSearches.length === 0 ? (
            <RevealCard className="bg-white rounded-2xl border border-[#EAE6E1] p-5 text-center text-xs text-gray-500">
              {t.home.recentEmpty}
            </RevealCard>
          ) : (
            <div className="flex flex-wrap gap-3">
              <AnimatePresence>
                {recentSearches.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    onClick={() =>
                      handleRunRecent(
                        item.from,
                        item.to,
                        item.date,
                        item.passengers
                      )
                    }
                    className="btn-tactile safar-focus group bg-white hover:bg-orange-50/40 border border-[#EAE6E1] hover:border-orange-200 rounded-2xl px-4 py-3 shadow-xs flex items-center gap-3 cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                      <History className="w-4 h-4" />
                    </span>
                    <div className="text-left">
                      <p className="text-xs sm:text-sm font-extrabold text-[#181326] flex items-center gap-1.5">
                        <span>{localizeStopName(item.from, language)}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{localizeStopName(item.to, language)}</span>
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {formatShortDate(item.date, language)} •{" "}
                        {t.home.paxShort(item.passengers)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 ml-1 group-hover:translate-x-0.5 group-hover:text-[#EA580C] transition-all" />
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollLinkedSection>

        {/* Scroll-Linked Home Section 2: Special Offers */}
        <ScrollLinkedSection intensity={intensity}>
          <SpecialOffersCarousel />
        </ScrollLinkedSection>

        {/* Scroll-Linked Home Section 3: Boarding Hubs */}
        <ScrollLinkedSection intensity={intensity} className="pt-2 space-y-3">
          <RevealHeading
            title={
              <h2 className="text-base font-extrabold text-[#181326]">
                {t.home.boardingHubs}
              </h2>
            }
            subtitle={
              <p className="text-xs text-gray-500">{t.home.boardingHubsSub}</p>
            }
          />

          <StaggerContainer className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ROUTE_STOPS.filter((h) => h.popular).map((hub) => {
              const displayHubName = localizeStopName(hub.name, language);
              return (
                <StaggerItem key={hub.id} variant="scale">
                  <button
                    type="button"
                    onClick={() => {
                      if (hub.name === "Guwahati") {
                        setDestination("Guwahati");
                        showToast(
                          t.home.destSetToast(
                            localizeStopName("Guwahati", language)
                          ),
                          "info"
                        );
                      } else {
                        setOrigin(hub.name);
                        if (!destination) setDestination("Guwahati");
                        showToast(t.home.originSetToast(displayHubName), "info");
                      }
                      setFormErrorKey(null);
                    }}
                    className="btn-tactile safar-focus w-full bg-white hover:bg-orange-50/50 border border-[#EAE6E1] hover:border-orange-200 rounded-2xl p-3.5 text-left shadow-xs hover:shadow-md cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-extrabold text-[#181326] group-hover:text-[#EA580C] transition truncate">
                        {displayHubName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#EA580C] text-[10px] font-bold shrink-0">
                        {localizeStopType(hub.type, language)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 truncate">
                      {localizeStopRegion(hub.id, hub.region, language)}
                    </p>
                  </button>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </ScrollLinkedSection>
      </div>

      <CityPickerModal
        open={cityModal !== null}
        mode={cityModal || "origin"}
        selectedCity={cityModal === "origin" ? origin : destination}
        otherCity={cityModal === "origin" ? destination : origin}
        onSelect={handleSelectCity}
        onClose={() => setCityModal(null)}
      />

      <DatePickerModal
        open={dateModalOpen}
        selectedDate={journeyDate}
        onConfirm={(d) => setJourneyDate(d)}
        onClose={() => setDateModalOpen(false)}
      />
    </AppShell>
  );
}
