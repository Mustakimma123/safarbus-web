"use client";

import React, { useRef } from "react";
import {
  motion,
  MotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  SAFAR_EASE,
  useSharedMotionEnv,
} from "@/components/motion/MotionPrimitives";

export interface ResponsiveParallaxState {
  /** 1.0 desktop, 0.55 tablet, 0.28 mobile, 0 reduced-motion */
  intensity: number;
  reducedMotion: boolean;
  tier: "desktop" | "tablet" | "mobile";
}

/**
 * Reads shared responsive parallax intensity after hydration without duplicating
 * global resize/media listeners or causing scroll-time re-renders.
 */
export function useResponsiveParallax(): ResponsiveParallaxState {
  const { parallaxIntensity, reducedMotion, tier } = useSharedMotionEnv();
  return { intensity: parallaxIntensity, reducedMotion, tier };
}

/**
 * Subtle 2px top scroll-progress hairline driven purely by GPU scaleX.
 */
export function ScrollProgressHairline() {
  const { intensity } = useResponsiveParallax();
  const { scrollYProgress } = useScroll();
  const smoothScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX: smoothScaleX,
        opacity: intensity === 0 ? 0 : 0.9,
      }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#6D28D9] origin-left z-50 pointer-events-none"
    />
  );
}

/**
 * Midground decorative travel arcs & horizon waypoints that glide across the Hero
 * independently of the background photo and foreground text.
 */
export function HeroTravelDecorLayer({
  scrollProgress,
  intensity,
}: {
  scrollProgress: MotionValue<number>;
  intensity: number;
}) {
  const y = useTransform(scrollProgress, [0, 1], [0, 26 * intensity]);
  const x = useTransform(scrollProgress, [0, 1], [0, -22 * intensity]);
  const opacity = useTransform(
    scrollProgress,
    [0, 0.85],
    [0.9, Math.max(0.18, 0.9 - 0.65 * intensity)]
  );

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.75, delay: 0.15, ease: SAFAR_EASE }}
      style={{ y, x, opacity }}
      className="absolute inset-0 pointer-events-none overflow-hidden will-change-transform"
    >
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-35"
        fill="none"
      >
        <defs>
          <linearGradient id="heroArc1" x1="250" y1="360" x2="1120" y2="60">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.05" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="heroArc2" x1="400" y1="390" x2="1180" y2="140">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="60%" stopColor="#FDBA74" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#C084FC" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* Sweeping Intercity Trajectory Arcs */}
        <path
          d="M120 380 Q 620 90 1160 110"
          stroke="url(#heroArc1)"
          strokeWidth="1.6"
          strokeDasharray="6 8"
        />
        <path
          d="M280 405 Q 740 165 1210 190"
          stroke="url(#heroArc2)"
          strokeWidth="1.2"
        />

        {/* Subtle Topographic Highway Horizon Rings */}
        <circle
          cx="960"
          cy="145"
          r="95"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <circle
          cx="960"
          cy="145"
          r="155"
          stroke="rgba(249,115,22,0.08)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Route Waypoint Beacons */}
        <circle cx="645" cy="182" r="3" fill="#FDBA74" fillOpacity="0.55" />
        <circle cx="885" cy="130" r="3.5" fill="#F97316" fillOpacity="0.7" />
        <circle
          cx="885"
          cy="130"
          r="9"
          stroke="#F97316"
          strokeOpacity="0.3"
          strokeWidth="1"
        />
        <circle cx="1070" cy="116" r="2.5" fill="#C4B5FD" fillOpacity="0.6" />
      </svg>
    </motion.div>
  );
}

/**
 * Scroll-linked section wrapper creating smooth cinematic progression across the Home page.
 * Clamps comfortably to full opacity inside the active reading viewport so interactive cards remain crisp.
 */
export function ScrollLinkedSection({
  children,
  className = "",
  intensity = 1,
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    mass: 0.3,
    restDelta: 0.001,
  });

  const y = useTransform(
    smoothProgress,
    [0, 0.18, 0.82, 1],
    [18 * intensity, 0, 0, -8 * intensity]
  );
  const scale = useTransform(
    smoothProgress,
    [0, 0.16, 0.84, 1],
    [1 - 0.018 * intensity, 1, 1, 1 - 0.01 * intensity]
  );
  const opacity = useTransform(
    smoothProgress,
    [0, 0.09, 0.9, 1],
    [intensity > 0 ? 0.65 : 1, 1, 1, intensity > 0 ? 0.86 : 1]
  );

  return (
    <motion.div
      ref={ref}
      style={{ y, scale, opacity }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
