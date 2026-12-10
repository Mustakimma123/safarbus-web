"use client";

import React from "react";
import { motion, MotionValue, useTransform } from "framer-motion";
import { SAFAR_EASE } from "@/components/motion/MotionPrimitives";

interface ScenicBusAnimationProps {
  scrollProgress: MotionValue<number>;
  intensity: number;
  tier: "desktop" | "tablet" | "mobile";
}

/**
 * Upgraded SafarBus moving-coach experience for the Home Hero.
 * Combines a smooth arrival cruise (with decelerating ease) and scroll-linked
 * highway progression with mathematically synchronized wheel rotation.
 * Pure CSS responsive sizing prevents any post-hydration layout snap.
 */
export function ScenicBusAnimation({
  scrollProgress,
  intensity,
  tier,
}: ScenicBusAnimationProps) {
  const isMobile = tier === "mobile";
  const isTablet = tier === "tablet";

  // Wheel circumference in CSS px (diameter 14px desktop/tablet, 12px mobile)
  const wheelCircumference = isMobile ? 37.7 : 43.98;

  // Responsive scroll travel distance so coach always remains within road bounds
  const baseTravelPx = isMobile ? 135 : isTablet ? 200 : 265;
  const scrollTravelPx = intensity === 0 ? 0 : baseTravelPx;
  const scrollWheelDeg = (scrollTravelPx / wheelCircumference) * 360;

  // Opening cruise distance (entry from left boarding hub -> open-road cruising spot)
  const entryTravelPx = isMobile ? 32 : 68;
  const entryWheelDeg = (entryTravelPx / wheelCircumference) * 360;

  // GPU transforms coupled directly to spring-smoothed scroll progress
  const coachScrollX = useTransform(scrollProgress, [0, 1], [0, scrollTravelPx]);
  const wheelScrollRotate = useTransform(
    scrollProgress,
    [0, 1],
    [0, scrollWheelDeg]
  );

  // Subtle road lane counter-parallax & route progress glow
  const laneParallaxX = useTransform(
    scrollProgress,
    [0, 1],
    [0, intensity === 0 ? 0 : isMobile ? -14 : -30]
  );
  const progressLineScaleX = useTransform(
    scrollProgress,
    [0, 1],
    [intensity === 0 ? 0.34 : 0.28, intensity === 0 ? 0.34 : 0.88]
  );
  const destGlowOpacity = useTransform(scrollProgress, [0, 0.85], [0.5, 1]);

  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-xl h-[68px] sm:h-[78px] select-none overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] via-[#1B0E2E]/45 to-[#0F071B]/80 backdrop-blur-[2px] px-3 sm:px-4 flex flex-col justify-end pb-2.5"
    >
      {/* Layer 1: Distant Night Horizon Silhouette (desktop & tablet only) */}
      <svg
        viewBox="0 0 600 44"
        preserveAspectRatio="none"
        className="hidden md:block absolute inset-x-0 top-1 w-full h-9 opacity-25 pointer-events-none"
        fill="none"
      >
        <path
          d="M0 40 L70 24 L135 34 L220 14 L305 31 L395 18 L485 33 L555 21 L600 28 L600 44 L0 44 Z"
          fill="rgba(168, 85, 247, 0.28)"
        />
        <circle cx="515" cy="14" r="1.5" fill="#FDE68A" fillOpacity="0.8" />
        <circle cx="195" cy="10" r="1.2" fill="#FFFFFF" fillOpacity="0.6" />
        <circle cx="345" cy="8" r="1.2" fill="#FDBA74" fillOpacity="0.6" />
      </svg>

      {/* Layer 2: Multi-Depth Roadway, Lane Markings & Route Progress Trail */}
      <div className="relative w-full h-3.5 flex items-center">
        <div className="absolute inset-x-2 bottom-0 h-3 rounded-full bg-[#130A20]/90 border-t border-white/15 shadow-inner overflow-hidden">
          <motion.div
            style={{ scaleX: progressLineScaleX }}
            className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-r from-[#F97316]/60 via-[#F59E0B]/55 to-[#A855F7]/50"
          />

          <motion.div
            style={{ x: laneParallaxX }}
            className="absolute inset-y-0 -left-4 -right-12 flex items-center will-change-transform"
          >
            <svg
              className="w-full h-[2px]"
              viewBox="0 0 640 2"
              preserveAspectRatio="none"
              fill="none"
            >
              <line
                x1="0"
                y1="1"
                x2="640"
                y2="1"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.5"
                strokeDasharray="10 12"
              />
            </svg>
          </motion.div>
        </div>

        {/* Origin Boarding Beacon (Left) */}
        <span className="relative z-10 w-3 h-3 rounded-full bg-[#F97316] border-2 border-[#160B26] shadow-[0_0_10px_rgba(249,115,22,0.85)] shrink-0" />

        <div className="flex-1" />

        {/* Destination Beacon (Right) */}
        <motion.span
          style={{ opacity: destGlowOpacity }}
          className="relative z-10 w-3 h-3 rounded-full bg-[#A855F7] border-2 border-[#160B26] shadow-[0_0_12px_rgba(168,85,247,0.85)] shrink-0"
        />
      </div>

      {/* Layer 3: Moving Coach Bus & Synchronized Wheels */}
      <div className="pointer-events-none absolute bottom-[12px] left-12 sm:left-24 w-[76px] sm:w-[92px] h-[32px] sm:h-[38px]">
        <motion.div
          initial={{ x: -entryTravelPx, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 1.15, ease: SAFAR_EASE }}
          className="w-full h-full will-change-transform"
        >
          <motion.div
            style={{ x: coachScrollX }}
            className="relative w-full h-full will-change-transform"
          >
            {/* Headlight Warm Beam Cone */}
            <svg
              viewBox="0 0 64 28"
              className="absolute -right-[46px] sm:-right-[54px] bottom-[3px] w-[52px] sm:w-[60px] h-[24px] pointer-events-none"
              fill="none"
            >
              <defs>
                <linearGradient
                  id="coachHeadlightBeam"
                  x1="0"
                  y1="14"
                  x2="64"
                  y2="14"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="0.48" />
                  <stop offset="45%" stopColor="#FDBA74" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                points="0,12 64,2 64,26 0,18"
                fill="url(#coachHeadlightBeam)"
              />
            </svg>

            {/* Soft Road Contact Shadow */}
            <div className="absolute -bottom-[2px] inset-x-1.5 h-[4px] rounded-full bg-black/65 blur-[1.5px]" />

            {/* Modern SafarBus Coach Body SVG */}
            <svg
              viewBox="0 0 92 38"
              className="w-full h-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
              fill="none"
            >
              <defs>
                <linearGradient id="coachShell" x1="0" y1="4" x2="90" y2="30">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="65%" stopColor="#F1F5F9" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </linearGradient>
                <linearGradient id="coachStripe" x1="6" y1="20" x2="88" y2="22">
                  <stop offset="0%" stopColor="#2B175C" />
                  <stop offset="50%" stopColor="#EA580C" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <linearGradient id="coachGlass" x1="0" y1="7" x2="0" y2="18">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0.92" />
                </linearGradient>
              </defs>

              {/* Roof AC Pod */}
              <rect
                x="26"
                y="2"
                width="30"
                height="3.2"
                rx="1.6"
                fill="#E2E8F0"
              />

              {/* Aerodynamic Coach Body Shell */}
              <path
                d="M4 10 C4 6.5 7 4.5 11 4.5 L77 4.5 C83.5 4.5 87.5 8.5 89 15 L90.5 23.5 C91 26.8 88.8 29 85.5 29 L7 29 C4.8 29 3.5 27.5 3.5 25 L4 10 Z"
                fill="url(#coachShell)"
              />

              {/* Signature SafarBus Beltline Livery Stripe */}
              <path
                d="M3.8 20.5 L89.8 20.5 L90.2 23.8 L3.6 23.8 Z"
                fill="url(#coachStripe)"
              />

              {/* Panoramic Front Windshield */}
              <path
                d="M72 7.5 L83.5 7.5 C86.2 7.5 87.8 11 88.5 16.5 L72 16.5 Z"
                fill="url(#coachGlass)"
              />

              {/* Side Passenger Windows */}
              <rect
                x="8.5"
                y="8"
                width="13"
                height="8.5"
                rx="1.8"
                fill="url(#coachGlass)"
              />
              <rect
                x="23.5"
                y="8"
                width="14"
                height="8.5"
                rx="1.8"
                fill="url(#coachGlass)"
              />
              <rect
                x="39.5"
                y="8"
                width="14"
                height="8.5"
                rx="1.8"
                fill="url(#coachGlass)"
              />
              <rect
                x="55.5"
                y="8"
                width="14"
                height="8.5"
                rx="1.8"
                fill="url(#coachGlass)"
              />

              {/* Window Specular Highlights */}
              <line
                x1="11"
                y1="9.5"
                x2="16"
                y2="9.5"
                stroke="#BAE6FD"
                strokeWidth="0.8"
                strokeOpacity="0.65"
                strokeLinecap="round"
              />
              <line
                x1="75"
                y1="9.5"
                x2="82"
                y2="9.5"
                stroke="#BAE6FD"
                strokeWidth="0.9"
                strokeOpacity="0.7"
                strokeLinecap="round"
              />

              {/* Wheel Arches */}
              <circle cx="22" cy="29.5" r="7.4" fill="#130A20" />
              <circle cx="71" cy="29.5" r="7.4" fill="#130A20" />

              {/* Headlight & Tail-light */}
              <rect
                x="86.5"
                y="24"
                width="3.6"
                height="2.6"
                rx="1"
                fill="#FEF08A"
              />
              <rect
                x="3.5"
                y="24"
                width="2.4"
                height="3"
                rx="0.8"
                fill="#FB7185"
              />
            </svg>

            {/* Rear Wheel */}
            <CoachWheel
              positionClass="left-[12px] sm:left-[15px] w-[12px] sm:w-[14px] h-[12px] sm:h-[14px]"
              entryWheelDeg={entryWheelDeg}
              scrollWheelRotate={wheelScrollRotate}
            />

            {/* Front Wheel */}
            <CoachWheel
              positionClass="left-[53px] sm:left-[64px] w-[12px] sm:w-[14px] h-[12px] sm:h-[14px]"
              entryWheelDeg={entryWheelDeg}
              scrollWheelRotate={wheelScrollRotate}
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function CoachWheel({
  positionClass,
  entryWheelDeg,
  scrollWheelRotate,
}: {
  positionClass: string;
  entryWheelDeg: number;
  scrollWheelRotate: MotionValue<number>;
}) {
  return (
    <div className={`absolute bottom-[1px] ${positionClass}`}>
      <motion.div
        initial={{ rotate: -entryWheelDeg }}
        animate={{ rotate: 0 }}
        transition={{ duration: 1.15, ease: SAFAR_EASE }}
        className="w-full h-full will-change-transform"
      >
        <motion.div
          style={{ rotate: scrollWheelRotate }}
          className="w-full h-full will-change-transform"
        >
          <svg viewBox="0 0 16 16" className="w-full h-full" fill="none">
            <circle
              cx="8"
              cy="8"
              r="7.2"
              fill="#1F2937"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
            <circle cx="8" cy="8" r="4.4" fill="#94A3B8" />
            <line
              x1="8"
              y1="3.8"
              x2="8"
              y2="12.2"
              stroke="#1E293B"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <line
              x1="3.8"
              y1="8"
              x2="12.2"
              y2="8"
              stroke="#1E293B"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <line
              x1="5"
              y1="5"
              x2="11"
              y2="11"
              stroke="#1E293B"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <circle cx="8" cy="8" r="1.7" fill="#F97316" />
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
