"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import {
  SAFAR_EASE,
  useSharedMotionEnv,
} from "@/components/motion/MotionPrimitives";
import { useTranslation } from "@/context/SafarBusContext";

export type SafarButtonIntent =
  | "primary"
  | "secondary"
  | "danger"
  | "muted"
  | "icon";

interface RippleInstance {
  id: number;
  x: number;
  y: number;
  size: number;
}

function getRippleBg(intent: SafarButtonIntent): string {
  if (intent === "primary") return "bg-white/25";
  if (intent === "danger") return "bg-rose-500/15";
  if (intent === "secondary") return "bg-orange-500/15";
  return "bg-black/10";
}

function getFocusRing(
  intent: SafarButtonIntent,
  surface: "light" | "dark"
): string {
  if (surface === "dark") {
    return "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#140A24]";
  }
  if (intent === "danger") {
    return "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white";
  }
  return "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 focus-visible:ring-offset-white";
}

export interface SafarButtonProps {
  children: React.ReactNode;
  intent?: SafarButtonIntent;
  surface?: "light" | "dark";
  loading?: boolean;
  loadingText?: string;
  enableRipple?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  ariaLabel?: string;
  title?: string;
}

/**
 * Unified SafarBus button micro-interaction component.
 * - Calibrated hover/press physics (pointer-aware so touch devices do not stick in hover)
 * - Boundary-clipped click ripple (strictly disabled when button is disabled/loading or reduced-motion is set)
 * - Accessible keyboard focus rings and safe loading state
 */
export function SafarButton({
  children,
  intent = "primary",
  surface = "light",
  loading = false,
  loadingText,
  enableRipple,
  disabled = false,
  type = "button",
  onClick,
  className = "",
  ariaLabel,
  title,
}: SafarButtonProps) {
  const { t } = useTranslation();
  const { reducedMotion: reduced, hasFineHover } = useSharedMotionEnv();
  const [ripples, setRipples] = useState<RippleInstance[]>([]);

  const isDisabled = disabled || loading;
  const shouldRipple =
    enableRipple ?? (intent === "primary" || intent === "secondary" || intent === "danger");

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;

    if (shouldRipple && !reduced) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.15;
      const isKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = isKeyboard
        ? rect.width / 2 - size / 2
        : e.clientX - rect.left - size / 2;
      const y = isKeyboard
        ? rect.height / 2 - size / 2
        : e.clientY - rect.top - size / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
    }

    onClick?.(e);
  };

  const hoverAnim =
    isDisabled || !hasFineHover
      ? undefined
      : intent === "icon"
      ? { scale: 1.07 }
      : intent === "muted"
      ? { scale: 1.0 }
      : intent === "primary"
      ? { y: -1.5, scale: 1.012 }
      : { y: -1, scale: 1.008 };

  const tapAnim = isDisabled
    ? undefined
    : intent === "icon"
    ? { scale: 0.91 }
    : intent === "muted"
    ? { scale: 0.99 }
    : { scale: 0.975 };

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      title={title}
      onClick={handleClick}
      whileHover={hoverAnim}
      whileTap={tapAnim}
      transition={{ duration: 0.16, ease: SAFAR_EASE }}
      className={`group/btn relative overflow-hidden isolate ${getFocusRing(
        intent,
        surface
      )} ${className}`}
    >
      {loading ? (
        <span className="inline-flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{loadingText || t.common.processing}</span>
        </span>
      ) : (
        children
      )}

      {shouldRipple &&
        ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
            }}
            className={`pointer-events-none absolute rounded-full animate-ripple ${getRippleBg(
              intent
            )}`}
          />
        ))}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

export interface SafarLinkButtonProps {
  href: string;
  children: React.ReactNode;
  intent?: "primary" | "secondary" | "icon";
  surface?: "light" | "dark";
  enableRipple?: boolean;
  className?: string;
  ariaLabel?: string;
  title?: string;
}

/**
 * Semantic Next.js Link CTA with matching SafarButton micro-interactions and contained ripple.
 */
export function SafarLinkButton({
  href,
  children,
  intent = "primary",
  surface = "light",
  enableRipple,
  className = "",
  ariaLabel,
  title,
}: SafarLinkButtonProps) {
  const { reducedMotion: reduced, hasFineHover } = useSharedMotionEnv();
  const [ripples, setRipples] = useState<RippleInstance[]>([]);

  const shouldRipple = enableRipple ?? (intent === "primary" || intent === "secondary");

  const handlePointerRipple = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldRipple || reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.15;
    const isKeyboard = e.clientX === 0 && e.clientY === 0;
    const x = isKeyboard
      ? rect.width / 2 - size / 2
      : e.clientX - rect.left - size / 2;
    const y = isKeyboard
      ? rect.height / 2 - size / 2
      : e.clientY - rect.top - size / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 540);
  };

  const hoverAnim = !hasFineHover
    ? undefined
    : intent === "icon"
    ? { scale: 1.07 }
    : intent === "primary"
    ? { y: -1.5, scale: 1.012 }
    : { y: -1, scale: 1.008 };

  const tapAnim = intent === "icon" ? { scale: 0.91 } : { scale: 0.975 };

  return (
    <MotionLink
      href={href}
      aria-label={ariaLabel}
      title={title}
      onClick={handlePointerRipple}
      whileHover={hoverAnim}
      whileTap={tapAnim}
      transition={{ duration: 0.16, ease: SAFAR_EASE }}
      className={`group/btn relative overflow-hidden isolate ${getFocusRing(
        intent,
        surface
      )} ${className}`}
    >
      {children}
      {shouldRipple &&
        ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
            }}
            className={`pointer-events-none absolute rounded-full animate-ripple ${getRippleBg(
              intent
            )}`}
          />
        ))}
    </MotionLink>
  );
}
