"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  RevealHeading,
  RevealSection,
  SAFAR_EASE,
  SAFAR_SPRING,
} from "@/components/motion/MotionPrimitives";
import { SafarLinkButton } from "@/components/motion/SafarButton";

export default function LegalPage() {
  const [tab, setTab] = useState<"privacy" | "terms">("privacy");

  return (
    <AppShell>
      <div className="bg-safar-hero rounded-b-[28px] text-white px-4 sm:px-6 pt-5 pb-10 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <SafarLinkButton
            href="/account"
            intent="icon"
            surface="dark"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            ariaLabel="Back to My Account"
          >
            <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
          </SafarLinkButton>
          <RevealHeading
            immediate
            eyebrow={
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                SAFARBUS POLICIES
              </p>
            }
            title={<h1 className="text-2xl font-extrabold">Privacy &amp; Terms</h1>}
          />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        <RevealSection
          immediate
          delay={0.06}
          className="bg-white rounded-2xl p-1.5 border border-[#EAE6E1] max-w-sm"
        >
          <div
            role="tablist"
            aria-label="Legal Document Tabs"
            className="grid grid-cols-2 gap-1"
          >
          {(["privacy", "terms"] as const).map((item) => {
            const active = tab === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item)}
                className={`safar-focus relative py-2 rounded-xl text-xs font-extrabold cursor-pointer active:scale-[0.98] transition-transform ${
                  active ? "text-white" : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="legal-tab-pill"
                    transition={SAFAR_SPRING}
                    className="absolute inset-0 rounded-xl bg-safar-tab-active"
                  />
                )}
                <span className="relative z-10">
                  {item === "privacy" ? "Privacy Policy" : "Terms of Service"}
                </span>
              </button>
            );
          })}
          </div>
        </RevealSection>

        <AnimatePresence mode="wait">
          <motion.article
            key={tab}
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.22, ease: SAFAR_EASE }}
            className="bg-white rounded-2xl border border-[#EAE6E1] p-6 space-y-4 text-sm text-gray-700 leading-relaxed shadow-xs"
          >
            <div className="flex items-center gap-2 text-[#EA580C] font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>SafarBus Frontend Edition</span>
            </div>

            {tab === "privacy" ? (
              <>
                <h2 className="text-lg font-extrabold text-[#181326]">
                  How SafarBus Handles Your Data
                </h2>
                <p>
                  In this frontend release, your profile details, preferences,
                  recent searches, and saved travelers are stored exclusively in
                  your browser&apos;s localStorage and are never transmitted to
                  an external server.
                </p>
                <p>
                  Once Supabase authentication and booking services are
                  integrated, account synchronization will follow explicit user
                  sign-in and consent.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-extrabold text-[#181326]">
                  Passenger Boarding &amp; Booking Terms
                </h2>
                <p>
                  Passengers boarding intercity coaches must arrive at their
                  designated boarding hub prior to scheduled departure and carry
                  a valid photo ID matching their confirmed E-Ticket.
                </p>
                <p>
                  Live schedule availability, online payments, and ticket
                  cancellations are governed by each coach operator&apos;s terms
                  once live backend booking is active.
                </p>
              </>
            )}
          </motion.article>
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
