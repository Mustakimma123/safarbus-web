"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  HelpCircle,
  Home,
  Sparkles,
  Ticket,
  User,
  X,
} from "lucide-react";
import { ScrollProgressHairline } from "@/components/motion/HeroParallax";
import {
  PageTransition,
  SAFAR_EASE,
  SAFAR_SPRING,
} from "@/components/motion/MotionPrimitives";
import { SafarLogo } from "@/components/SafarLogo";
import { useSafarBus } from "@/context/SafarBusContext";

interface AppShellProps {
  children: React.ReactNode;
  hideMobileNav?: boolean;
  hideDesktopHeader?: boolean;
}

export function AppShell({
  children,
  hideMobileNav = false,
  hideDesktopHeader = false,
}: AppShellProps) {
  const pathname = usePathname();
  const { language, setLanguage, userProfile, bookings, showToast } =
    useSafarBus();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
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
  }, [notifOpen]);

  const upcomingCount = bookings.filter((b) => b.status === "confirmed").length;

  const isHome = pathname === "/";
  const isBookings = pathname.startsWith("/bookings");
  const isAccount =
    pathname.startsWith("/account") ||
    pathname.startsWith("/rewards") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/legal");

  const labels = {
    home: language === "as" ? "হোম" : "Home",
    bookings: language === "as" ? "মোৰ টিকট" : "My Bookings",
    account: language === "as" ? "মোৰ একাউণ্ট" : "My Account",
    offers: language === "as" ? "অফাৰ" : "Offers",
    support: language === "as" ? "সহায়" : "Support",
  };

  const toggleLanguage = () => {
    const next = language === "en" ? "as" : "en";
    setLanguage(next);
    showToast(
      next === "as"
        ? "ভাষা অসমীয়ালৈ সলনি কৰা হ'ল (Assamese labels enabled)"
        : "Switched language to English",
      "info"
    );
  };

  const accountLabel = userProfile.fullName.trim() || labels.account;

  const desktopNavItems = [
    { href: "/", label: labels.home, active: isHome, icon: Home, badge: 0 },
    {
      href: "/bookings",
      label: labels.bookings,
      active: isBookings,
      icon: Ticket,
      badge: upcomingCount,
    },
    {
      href: "/rewards",
      label: labels.offers,
      active: pathname.startsWith("/rewards"),
      icon: Sparkles,
      badge: 0,
      amberIcon: true,
    },
    {
      href: "/support",
      label: labels.support,
      active: pathname.startsWith("/support"),
      icon: HelpCircle,
      badge: 0,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F4] text-[#181326]">
      {isHome && <ScrollProgressHairline />}
      {/* Desktop / Tablet Top Navigation Bar */}
      {!hideDesktopHeader && (
        <header className="hidden md:block sticky top-0 z-40 bg-[#140A24]/95 backdrop-blur-md border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3 lg:gap-6">
            <div className="flex items-center gap-3 lg:gap-8 min-w-0">
              <SafarLogo />
              <nav className="flex items-center gap-1 lg:gap-1.5">
                {desktopNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`safar-focus-dark relative px-2.5 lg:px-3.5 py-2 rounded-full text-xs lg:text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 lg:gap-2 ${
                        item.active
                          ? "text-[#181326]"
                          : "text-white/80 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {item.active && (
                        <motion.span
                          layoutId="desktop-nav-pill"
                          transition={SAFAR_SPRING}
                          className="absolute inset-0 rounded-full bg-white shadow-sm"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5 lg:gap-2">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.active
                              ? "text-[#EA580C]"
                              : item.amberIcon
                              ? "text-amber-400"
                              : ""
                          }`}
                        />
                        {item.label}
                        {item.badge > 0 && (
                          <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-orange-500 text-white leading-none">
                            {item.badge}
                          </span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2 lg:gap-3 shrink-0">
              <motion.button
                type="button"
                onClick={toggleLanguage}
                title="Switch Language (English / Assamese)"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                className="safar-focus-dark h-9 px-2.5 lg:px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs lg:text-sm font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <span className="text-amber-300">অ</span>
                <span className="text-[11px] text-white/80 uppercase">
                  {language}
                </span>
              </motion.button>

              {/* Notification Bell */}
              <div ref={notifContainerRef} className="relative shrink-0">
                <motion.button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  aria-haspopup="dialog"
                  whileHover={{ scale: 1.06, rotate: -6 }}
                  whileTap={{ scale: 0.92 }}
                  className="safar-focus-dark w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition relative cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                </motion.button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.18, ease: SAFAR_EASE }}
                      className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-[#EAE6E1] p-4 text-[#181326] z-50 origin-top-right"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-sm">Notifications</span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          aria-label="Close notifications"
                          className="btn-tactile safar-focus p-1 rounded-full hover:bg-gray-100 cursor-pointer"
                        >
                          <X className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>
                      <div className="py-5 text-center space-y-1">
                        <p className="text-xs font-bold text-[#181326]">
                          No notifications yet
                        </p>
                        <p className="text-[11px] text-gray-500 leading-relaxed">
                          Trip updates and boarding alerts will appear here once
                          backend notifications are enabled.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Account Avatar Pill */}
              <Link
                href="/account"
                className={`btn-tactile safar-focus-dark flex items-center gap-2 p-1 lg:pr-3.5 rounded-full border shrink-0 ${
                  isAccount
                    ? "bg-white text-[#181326] border-white"
                    : "bg-white/10 hover:bg-white/20 text-white border-white/15"
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-purple-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {userProfile.avatarInitials}
                </span>
                <span className="hidden lg:inline text-sm font-semibold max-w-[130px] truncate">
                  {accountLabel}
                </span>
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* Main Page Content with Smooth Page Entrance */}
      <main className={`flex-1 ${hideMobileNav ? "" : "pb-24 md:pb-12"}`}>
        <PageTransition key={pathname}>{children}</PageTransition>
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-[#EAE6E1] bg-white/80 py-6 mt-auto">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#181326]">SafarBus</span>
            <span>•</span>
            <span>Your journeys, all in one place.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/rewards" className="safar-focus rounded-md hover:text-[#EA580C] transition">
              Coupons &amp; Rewards
            </Link>
            <Link href="/support" className="safar-focus rounded-md hover:text-[#EA580C] transition">
              Help &amp; Support
            </Link>
            <Link href="/legal" className="safar-focus rounded-md hover:text-[#EA580C] transition">
              Privacy &amp; Terms
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Pill Bottom Navigation Bar */}
      {!hideMobileNav && (
        <div className="md:hidden fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
          <nav
            aria-label="Mobile Navigation"
            className="pointer-events-auto w-full max-w-md bg-[#6B6766]/92 backdrop-blur-xl rounded-full p-1.5 shadow-[0_12px_32px_rgba(20,10,36,0.28)] border border-white/25 flex items-center justify-between"
          >
            {[
              { href: "/", label: labels.home, active: isHome, icon: Home },
              {
                href: "/bookings",
                label: labels.bookings,
                active: isBookings,
                icon: Ticket,
              },
              {
                href: "/account",
                label: labels.account,
                active: isAccount,
                icon: User,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-label={tab.label}
                  className={`safar-focus-dark active:scale-95 transition-transform relative flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-bold ${
                    tab.active
                      ? "text-[#181326] flex-1"
                      : "text-white hover:bg-white/10 px-5"
                  }`}
                >
                  {tab.active && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={SAFAR_SPRING}
                      className="absolute inset-0 rounded-full bg-white shadow-md"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 ${
                        tab.active ? "text-[#EA580C]" : "text-white"
                      }`}
                    />
                    {tab.active && <span>{tab.label}</span>}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
