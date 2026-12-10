"use client";

import React from "react";
import { BusFront } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RevealCard } from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";

export default function BusRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  return (
    <AppShell hideMobileNav>
      <div className="bg-safar-hero rounded-b-[28px] text-white px-4 sm:px-6 pt-6 pb-8 shadow-lg">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-lg sm:text-xl font-extrabold">
            {t.busDetails.errorRouteTitle}
          </h1>
          <p className="text-xs text-white/75 mt-1">
            {t.busDetails.errorRouteSub}
          </p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 py-12">
        <RevealCard
          immediate
          className="bg-white rounded-3xl border border-[#EAE6E1] p-8 text-center space-y-4 shadow-xs"
        >
          <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 text-[#EA580C] flex items-center justify-center mx-auto">
            <BusFront className="w-7 h-7" />
          </div>
          <p className="text-sm font-bold text-[#181326]">
            {t.busDetails.errorRouteHeading}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <SafarButton
              intent="secondary"
              onClick={reset}
              className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-[#181326] cursor-pointer"
            >
              {t.busDetails.tryAgain}
            </SafarButton>
            <SafarLinkButton
              href="/"
              intent="primary"
              className="px-5 py-2.5 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md"
            >
              {t.busDetails.returnHome}
            </SafarLinkButton>
          </div>
        </RevealCard>
      </div>
    </AppShell>
  );
}
