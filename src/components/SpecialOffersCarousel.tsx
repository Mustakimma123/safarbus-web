"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { SAFAR_EASE } from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";
import { safarBackend } from "@/services/safarBackend";

export function SpecialOffersCarousel() {
  const { t } = useTranslation();
  const offersResult = safarBackend.fetchPromoOffers();
  const offers = offersResult.data;
  const [activeIndex, setActiveIndex] = useState(0);

  if (offers.length === 0) {
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[#181326]">
              {t.home.specialOffers}
            </h2>
          </div>
          <Link
            href="/rewards"
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            {t.home.rewardsLink}
          </Link>
        </div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2, ease: SAFAR_EASE }}
          className="bg-white rounded-2xl border border-[#EAE6E1] p-6 text-center space-y-1.5 shadow-2xs"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto mb-1">
            <Sparkles className="w-5 h-5" />
          </div>
          <p className="text-sm font-extrabold text-[#181326]">
            {t.home.noOffersTitle}
          </p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            {t.home.noOffersDesc}
          </p>
        </motion.div>
      </section>
    );
  }

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + offers.length) % offers.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % offers.length);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-extrabold text-[#181326]">
            {t.home.specialOffers}
          </h2>
          <span className="px-2 py-0.5 rounded-md bg-orange-100 text-[#EA580C] text-[10px] font-extrabold tracking-wider uppercase">
            {t.home.promoBadge}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <SafarButton
            intent="icon"
            onClick={goPrev}
            ariaLabel={t.home.prevOfferAria}
            className="w-7 h-7 rounded-full bg-white border border-[#EAE6E1] flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 group-hover/btn:-translate-x-0.5 transition-transform" />
          </SafarButton>
          <SafarButton
            intent="icon"
            onClick={goNext}
            ariaLabel={t.home.nextOfferAria}
            className="w-7 h-7 rounded-full bg-white border border-[#EAE6E1] flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
          </SafarButton>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl shadow-md h-44 sm:h-52">
        <AnimatePresence mode="wait">
          <motion.div
            key={offers[activeIndex].id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.3, ease: SAFAR_EASE }}
            className="absolute inset-0"
          >
            <Image
              src={offers[activeIndex].image}
              alt={offers[activeIndex].title}
              fill
              sizes="(max-width: 768px) 100vw, 896px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />
            <div className="absolute inset-0 p-5 flex flex-col justify-end">
              <p className="text-[11px] font-extrabold tracking-wider uppercase text-amber-300">
                {offers[activeIndex].badge}
              </p>
              <h3 className="text-lg font-extrabold text-white mt-0.5">
                {offers[activeIndex].title}
              </h3>
              <p className="text-xs text-white/80 mt-1">
                {offers[activeIndex].subtitle}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
