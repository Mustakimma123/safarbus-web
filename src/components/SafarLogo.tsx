"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { SAFAR_EASE } from "@/components/motion/MotionPrimitives";
import { useTranslation } from "@/context/SafarBusContext";

interface SafarLogoProps {
  compact?: boolean;
  href?: string;
}

export function SafarLogo({ compact = false, href = "/" }: SafarLogoProps) {
  const { t } = useTranslation();

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#140A24] rounded-xl"
      aria-label={t.common.logoAria}
    >
      {/* Animated App Icon Badge (MotionConfig reducedMotion="user" handles reduced-motion safely post-hydration) */}
      <motion.span
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: SAFAR_EASE }}
        whileHover={{ scale: 1.07, rotate: -2 }}
        whileTap={{ scale: 0.95 }}
        className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#312E81] border border-white/15 shadow-md flex items-center justify-center overflow-hidden shrink-0"
      >
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="roadS" x1="6" y1="6" x2="30" y2="30">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <motion.path
            d="M25 8C19 8 11 10.5 11 15C11 19 25 17 25 22C25 26.5 15 28 10 28"
            stroke="url(#roadS)"
            strokeWidth="3.2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: SAFAR_EASE }}
          />
          <motion.path
            d="M25 8C19 8 11 10.5 11 15C11 19 25 17 25 22C25 26.5 15 28 10 28"
            stroke="#FFFFFF"
            strokeWidth="0.9"
            strokeDasharray="2.5 2.5"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          />
          <motion.circle
            cx="25.5"
            cy="8"
            r="2"
            fill="#38BDF8"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.25, delay: 0.15 }}
          />
          <motion.circle
            cx="10.5"
            cy="28"
            r="2"
            fill="#F97316"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.25, delay: 0.4 }}
          />
        </svg>
      </motion.span>

      {!compact && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: SAFAR_EASE }}
          className="flex flex-col leading-none"
        >
          <span className="text-[19px] font-extrabold tracking-tight flex items-baseline">
            <span className="text-white">Safar</span>
            <span className="text-[#F59E0B]">Bus</span>
          </span>
          <svg
            viewBox="0 0 92 6"
            className="w-[74px] h-1.5 -mt-0.5"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M2 4.5C28 1 64 1 90 3.5"
              stroke="#EA580C"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.52, delay: 0.2, ease: SAFAR_EASE }}
            />
          </svg>
        </motion.span>
      )}
    </Link>
  );
}
