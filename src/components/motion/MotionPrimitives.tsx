"use client";

import React, { useEffect, useState } from "react";
import {
  motion,
  MotionConfig,
  useReducedMotion,
  type Transition,
  type Variants,
} from "framer-motion";
import { BusFront } from "lucide-react";

export const SAFAR_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SAFAR_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Fast, lightweight page entrance transition using GPU-only transform & opacity.
 */
export function PageTransition({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: SAFAR_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export type RevealVariant = "fade-up" | "scale" | "slide-left" | "slide-right";

export interface SharedMotionEnv {
  tier: "desktop" | "tablet" | "mobile";
  offsetScale: number;
  staggerScale: number;
  parallaxIntensity: number;
  reducedMotion: boolean;
  hasFineHover: boolean;
}

export type ViewportRevealConfig = SharedMotionEnv;

const DEFAULT_REVEAL_CONFIG: SharedMotionEnv = {
  tier: "desktop",
  offsetScale: 1,
  staggerScale: 1,
  parallaxIntensity: 1,
  reducedMotion: false,
  hasFineHover: false,
};

let cachedMotionEnv: SharedMotionEnv = DEFAULT_REVEAL_CONFIG;
const motionListeners = new Set<() => void>();
let teardownGlobalMotionListeners: (() => void) | null = null;

function readBrowserMotionEnv(): SharedMotionEnv {
  if (typeof window === "undefined") return DEFAULT_REVEAL_CONFIG;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const hasFineHover = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;
  const w = window.innerWidth;
  const tier: SharedMotionEnv["tier"] =
    w >= 1024 ? "desktop" : w >= 768 ? "tablet" : "mobile";

  return {
    tier,
    offsetScale: reducedMotion
      ? 0
      : tier === "desktop"
      ? 1
      : tier === "tablet"
      ? 0.65
      : 0.42,
    staggerScale: reducedMotion
      ? 0
      : tier === "desktop"
      ? 1
      : tier === "tablet"
      ? 0.78
      : 0.58,
    parallaxIntensity: reducedMotion
      ? 0
      : tier === "desktop"
      ? 1
      : tier === "tablet"
      ? 0.55
      : 0.28,
    reducedMotion,
    hasFineHover,
  };
}

function areMotionEnvsEqual(a: SharedMotionEnv, b: SharedMotionEnv): boolean {
  return (
    a.tier === b.tier &&
    a.offsetScale === b.offsetScale &&
    a.staggerScale === b.staggerScale &&
    a.parallaxIntensity === b.parallaxIntensity &&
    a.reducedMotion === b.reducedMotion &&
    a.hasFineHover === b.hasFineHover
  );
}

function attachGlobalMotionListeners() {
  if (teardownGlobalMotionListeners || typeof window === "undefined") return;

  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");

  const sync = () => {
    const next = readBrowserMotionEnv();
    if (!areMotionEnvsEqual(cachedMotionEnv, next)) {
      cachedMotionEnv = next;
      motionListeners.forEach((notify) => notify());
    }
  };

  sync();
  window.addEventListener("resize", sync, { passive: true });
  reducedMq.addEventListener("change", sync);
  hoverMq.addEventListener("change", sync);

  teardownGlobalMotionListeners = () => {
    window.removeEventListener("resize", sync);
    reducedMq.removeEventListener("change", sync);
    hoverMq.removeEventListener("change", sync);
    teardownGlobalMotionListeners = null;
  };
}

/**
 * Single shared post-hydration subscription for viewport tier, reduced-motion,
 * and fine-pointer capability (O(1) DOM listeners across the whole app).
 */
export function useSharedMotionEnv(): SharedMotionEnv {
  const [env, setEnv] = useState<SharedMotionEnv>(DEFAULT_REVEAL_CONFIG);

  useEffect(() => {
    attachGlobalMotionListeners();
    const update = () => {
      setEnv((prev) =>
        areMotionEnvsEqual(prev, cachedMotionEnv) ? prev : cachedMotionEnv
      );
    };
    motionListeners.add(update);
    update();

    return () => {
      motionListeners.delete(update);
      if (motionListeners.size === 0 && teardownGlobalMotionListeners) {
        teardownGlobalMotionListeners();
      }
    };
  }, []);

  return env;
}

/**
 * Computes responsive scroll-reveal scaling post-hydration so desktop, tablet,
 * and mobile receive calibrated motion distances without SSR hydration mismatches.
 */
export function useViewportRevealConfig(): ViewportRevealConfig {
  return useSharedMotionEnv();
}

function getHiddenOffsetState(variant: RevealVariant, offsetScale: number) {
  switch (variant) {
    case "scale":
      return {
        opacity: 0,
        y: 12 * offsetScale,
        scale: offsetScale === 0 ? 1 : 1 - 0.015 * offsetScale,
      };
    case "slide-left":
      return {
        opacity: 0,
        x: 14 * offsetScale,
      };
    case "slide-right":
      return {
        opacity: 0,
        x: -14 * offsetScale,
      };
    case "fade-up":
    default:
      return {
        opacity: 0,
        y: 16 * offsetScale,
      };
  }
}

const SECTION_VARIANTS: Variants = {
  hidden: (custom: { variant: RevealVariant; offsetScale: number }) =>
    getHiddenOffsetState(custom.variant, custom.offsetScale),
  visible: (custom: {
    delay: number;
    duration: number;
  }) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      duration: custom.duration,
      delay: custom.delay,
      ease: SAFAR_EASE,
    },
  }),
};

/**
 * Scroll-triggered section reveal using IntersectionObserver via Framer Motion whileInView.
 * Defaults to amount="some" so tall content on mobile never stays invisible.
 */
export function RevealSection({
  children,
  className = "",
  delay = 0,
  duration = 0.4,
  variant = "fade-up",
  immediate = false,
  amount = "some",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  variant?: RevealVariant;
  immediate?: boolean;
  amount?: "some" | "all" | number;
}) {
  const { offsetScale } = useViewportRevealConfig();
  const custom = { variant, offsetScale, delay, duration };

  return (
    <motion.div
      custom={custom}
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: { once: true, amount },
          })}
      variants={SECTION_VARIANTS}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle elevation & scale card entrance for content containers and empty states.
 */
export function RevealCard({
  children,
  className = "",
  delay = 0,
  immediate = false,
  amount = "some",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  amount?: "some" | "all" | number;
}) {
  return (
    <RevealSection
      variant="scale"
      delay={delay}
      duration={0.38}
      immediate={immediate}
      amount={amount}
      className={className}
    >
      {children}
    </RevealSection>
  );
}

const HEADING_ITEM_VARIANTS: Variants = {
  hidden: (offsetScale: number) => ({
    opacity: 0,
    y: 10 * offsetScale,
  }),
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.34, ease: SAFAR_EASE },
  },
};

/**
 * Sequential heading, optional eyebrow, and subtitle entrance for page headers and sections.
 */
export function RevealHeading({
  eyebrow,
  title,
  subtitle,
  children,
  className = "",
  delay = 0,
  immediate = false,
  amount = "some",
}: {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  amount?: "some" | "all" | number;
}) {
  const { offsetScale, staggerScale } = useViewportRevealConfig();

  if (children && !eyebrow && !title && !subtitle) {
    return (
      <RevealSection
        variant="fade-up"
        delay={delay}
        duration={0.34}
        immediate={immediate}
        amount={amount}
        className={className}
      >
        {children}
      </RevealSection>
    );
  }

  return (
    <motion.div
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: { once: true, amount },
          })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: 0.055 * staggerScale,
          },
        },
      }}
      className={className}
    >
      {eyebrow && (
        <motion.div custom={offsetScale} variants={HEADING_ITEM_VARIANTS}>
          {eyebrow}
        </motion.div>
      )}
      {title && (
        <motion.div custom={offsetScale} variants={HEADING_ITEM_VARIANTS}>
          {title}
        </motion.div>
      )}
      {subtitle && (
        <motion.div custom={offsetScale} variants={HEADING_ITEM_VARIANTS}>
          {subtitle}
        </motion.div>
      )}
      {children}
    </motion.div>
  );
}

const STAGGER_ITEM_VARIANTS: Variants = {
  hidden: (custom: { variant: RevealVariant; offsetScale: number }) =>
    getHiddenOffsetState(custom.variant, custom.offsetScale),
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.34, ease: SAFAR_EASE },
  },
};

/**
 * Staggered list / grid container & item for crisp card choreography.
 */
export function StaggerContainer({
  children,
  className = "",
  stagger = 0.05,
  delayChildren = 0.02,
  immediate = false,
  amount = "some",
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  immediate?: boolean;
  amount?: "some" | "all" | number;
}) {
  const { staggerScale } = useViewportRevealConfig();

  return (
    <motion.div
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: { once: true, amount },
          })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren,
            staggerChildren: stagger * staggerScale,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
  variant = "fade-up",
}: {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
}) {
  const { offsetScale } = useViewportRevealConfig();

  return (
    <motion.div
      custom={{ variant, offsetScale }}
      variants={STAGGER_ITEM_VARIANTS}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle travel-identity animated bus & route line used in hero/route headers.
 * Uses CSS media queries & MotionConfig reducedMotion="user" to stay 100% SSR-safe.
 */
export function AnimatedBusRouteTrack({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative flex items-center gap-2 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Origin Beacon */}
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-50" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F97316]" />
      </span>

      {/* Animated Highway Line & Gliding Coach */}
      <div className="relative flex-1 h-5 flex items-center overflow-hidden">
        <svg
          className="w-full h-2"
          viewBox="0 0 200 6"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="safarTrackGrad" x1="0" y1="0" x2="200" y2="0">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <line
            x1="0"
            y1="3"
            x2="200"
            y2="3"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="3"
            x2="200"
            y2="3"
            stroke="url(#safarTrackGrad)"
            strokeWidth="2"
            strokeDasharray="6 6"
            className="animate-highway-dash"
          />
        </svg>

        {!compact && (
          <motion.div
            initial={{ left: "8%" }}
            animate={{ left: ["8%", "86%", "8%"] }}
            transition={{
              duration: 7.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-5 rounded-full bg-[#1C0D26]/90 border border-orange-400/50 shadow-sm flex items-center justify-center text-amber-300"
          >
            <BusFront className="w-3 h-3" />
          </motion.div>
        )}
      </div>

      {/* Destination Pin */}
      <span className="h-2.5 w-2.5 rounded-full bg-purple-400 border border-white/40 shrink-0" />
    </div>
  );
}

/**
 * Smooth numerical counter for real dynamic state counts (never fake metrics).
 */
export function AnimatedCount({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduced) {
      const id = setTimeout(() => setDisplay(value), 0);
      return () => clearTimeout(id);
    }

    const start = display;
    if (start === value) return;
    const duration = 320;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - t0;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced]);

  return <span>{display}</span>;
}

export { SafarButton as RippleButton } from "@/components/motion/SafarButton";
