"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  Database,
  MessageSquare,
  Send,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  RevealCard,
  RevealHeading,
  RevealSection,
  SAFAR_EASE,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";

export default function SupportPage() {
  const { userProfile, showToast } = useSafarBus();
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [subject, setSubject] = useState("");
  const [bookingRef, setBookingRef] = useState("");
  const [message, setMessage] = useState("");
  const [hasErr, setHasErr] = useState(false);

  const formError = hasErr ? t.support.errSubjectMessageRequired : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setHasErr(true);
      return;
    }
    setHasErr(false);

    const res = safarBackend.submitSupportRequest({
      name: userProfile.fullName || "Guest Passenger",
      email: userProfile.email || "",
      subject: subject.trim(),
      bookingRef: bookingRef.trim() || undefined,
      message: message.trim(),
    });

    showToast(
      res.status === "backend_not_connected"
        ? t.backend.supportPending
        : res.message || t.backend.supportPending,
      "info"
    );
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
            ariaLabel={t.support.backToAccountAria}
          >
            <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
          </SafarLinkButton>
          <RevealHeading
            immediate
            eyebrow={
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                {t.support.eyebrow}
              </p>
            }
            title={<h1 className="text-2xl font-extrabold">{t.support.title}</h1>}
          />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {!IS_BACKEND_CONNECTED && (
          <RevealSection
            immediate
            delay={0.05}
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3"
          >
            <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-0.5">
              <p className="font-extrabold">{t.support.pendingBannerTitle}</p>
              <p className="leading-relaxed">{t.support.pendingBannerDesc}</p>
            </div>
          </RevealSection>
        )}

        <section className="space-y-2.5">
          <RevealHeading immediate delay={0.06}>
            <h2 className="text-base font-extrabold text-[#181326]">
              {t.support.faqHeading}
            </h2>
          </RevealHeading>
          <RevealCard
            immediate
            delay={0.08}
            className="bg-white rounded-2xl border border-[#EAE6E1] overflow-hidden shadow-xs"
          >
            <StaggerContainer
              immediate
              stagger={0.05}
              className="divide-y divide-gray-100"
            >
              {t.support.faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <StaggerItem key={idx}>
                    <div>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="safar-focus w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-gray-50 transition cursor-pointer active:bg-gray-100/70"
                      >
                        <span className="text-sm font-bold text-[#181326]">
                          {item.q}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.22, ease: SAFAR_EASE }}
                          className="shrink-0"
                        >
                          <ChevronDown
                            className={`w-4 h-4 ${
                              isOpen ? "text-[#EA580C]" : "text-gray-400"
                            }`}
                          />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: SAFAR_EASE }}
                            className="overflow-hidden"
                          >
                            <p className="px-4 pb-4 text-xs text-gray-600 leading-relaxed">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </RevealCard>
        </section>

        <RevealCard delay={0.06}>
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#EA580C]" />
                <h2 className="text-base font-extrabold text-[#181326]">
                  {t.support.formTitle}
                </h2>
              </div>
              {!IS_BACKEND_CONNECTED && (
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-bold">
                  {t.common.backendPending}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="support-subject"
                  className="block text-xs font-bold text-gray-700 mb-1"
                >
                  {t.support.subjectLabel}
                </label>
                <input
                  id="support-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.support.subjectPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                />
              </div>
              <div>
                <label
                  htmlFor="support-booking-ref"
                  className="block text-xs font-bold text-gray-700 mb-1"
                >
                  {t.support.bookingRefLabel}
                </label>
                <input
                  id="support-booking-ref"
                  type="text"
                  value={bookingRef}
                  onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                  placeholder={t.support.bookingRefPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="support-details"
                className="block text-xs font-bold text-gray-700 mb-1"
              >
                {t.support.detailsLabel}
              </label>
              <textarea
                id="support-details"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.support.detailsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-200"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
              >
                {formError}
              </p>
            )}

            <SafarButton
              type="submit"
              intent="muted"
              enableRipple={false}
              className="px-6 py-3 rounded-xl bg-slate-200 hover:bg-slate-300/80 text-slate-700 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.support.submitDisabledBtn}</span>
            </SafarButton>
          </form>
        </RevealCard>
      </div>
    </AppShell>
  );
}
