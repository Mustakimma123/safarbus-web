"use client";

import React from "react";
import { ArrowLeft, Copy, Database, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  RevealCard,
  RevealHeading,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useSafarBus } from "@/context/SafarBusContext";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";

export default function RewardsPage() {
  const { showToast } = useSafarBus();
  const couponsResult = safarBackend.fetchCoupons();
  const coupons = couponsResult.data;

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Copied promo code ${code}`);
  };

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
                PROMOTIONS &amp; VOUCHERS
              </p>
            }
            title={
              <h1 className="text-2xl font-extrabold">My Coupons &amp; Rewards</h1>
            }
          />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-4">
        {coupons.length === 0 ? (
          <RevealCard
            immediate
            delay={0.08}
            className="bg-white rounded-3xl border border-[#EAE6E1] p-8 sm:p-10 text-center space-y-3.5 shadow-xs"
          >
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
              <Database className="w-7 h-7" />
            </div>
            {!IS_BACKEND_CONNECTED && (
              <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold uppercase tracking-wide">
                Supabase Sync Pending
              </span>
            )}
            <h2 className="text-base font-extrabold text-[#181326]">
              No coupons or rewards available
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Verified operator promo codes and partner QR vouchers will load
              here once Supabase integration is enabled.
            </p>
            <SafarLinkButton
              href="/"
              intent="primary"
              className="inline-block px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
            >
              Back to Home
            </SafarLinkButton>
          </RevealCard>
        ) : (
          <StaggerContainer immediate className="space-y-4">
            {coupons.map((coupon) => (
              <StaggerItem key={coupon.id} variant="scale">
                <article
                  className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#EA580C] text-[11px] font-extrabold inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {coupon.partner}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-400">
                    Valid until {coupon.validUntil}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-[#181326]">
                  {coupon.title}
                </h2>
                <p className="text-xs text-gray-600">{coupon.description}</p>
              </div>
              <SafarButton
                intent="secondary"
                onClick={() => handleCopy(coupon.code)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#181326] text-xs font-mono font-extrabold inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <span>{coupon.code}</span>
                <Copy className="w-3.5 h-3.5 text-[#EA580C]" />
              </SafarButton>
                </article>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </AppShell>
  );
}
