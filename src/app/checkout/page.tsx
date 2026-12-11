"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BusFront,
  Check,
  Database,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { LocalizedLoadingFallback } from "@/components/LocalizedLoadingFallback";
import { RevealCard, RevealSection } from "@/components/motion/MotionPrimitives";
import { SafarButton, SafarLinkButton } from "@/components/motion/SafarButton";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeGender, localizeStopName } from "@/i18n/translations";
import {
  formatRupees,
  formatShortDate,
  getInitials,
  isValidEmail,
  isValidIndianPhone,
  normalizeIndianPhone,
} from "@/lib/utils";
import { IS_BACKEND_CONNECTED, safarBackend } from "@/services/safarBackend";

type CheckoutErrKey =
  | "contactName"
  | "contactPhone"
  | "contactEmail"
  | "paxName"
  | "paxAge"
  | null;

function CheckoutContent() {
  const searchParams = useSearchParams();
  const {
    origin,
    destination,
    journeyDate,
    userProfile,
    savedPassengers,
    addSavedPassenger,
    showToast,
  } = useSafarBus();
  const { language, t } = useTranslation();

  const paramBusId = searchParams.get("busId") || "";
  const paramFrom = searchParams.get("from") || origin;
  const paramTo = searchParams.get("to") || destination;
  const paramDate = searchParams.get("date") || journeyDate;
  const paramSeats = useMemo(
    () =>
      (searchParams.get("seats") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [searchParams]
  );

  const selectedDemoBus = useMemo(() => {
    if (!paramBusId) return null;
    const res = safarBackend.getBusDetails(
      paramBusId,
      paramFrom || "Origin",
      paramTo || "Destination",
      paramDate
    );
    return res.data;
  }, [paramBusId, paramFrom, paramTo, paramDate]);

  const demoSeatSummary = useMemo(() => {
    if (!selectedDemoBus || paramSeats.length === 0) return null;
    const matched = selectedDemoBus.seats.filter((s) =>
      paramSeats.includes(s.label)
    );
    if (matched.length === 0) return null;
    const base = matched.reduce((acc, s) => acc + s.price, 0);
    const fee = matched.length * selectedDemoBus.convenienceFeePerSeat;
    return {
      labels: matched.map((s) => s.label),
      total: base + fee,
    };
  }, [selectedDemoBus, paramSeats]);

  const backHref = selectedDemoBus
    ? `/bus/${encodeURIComponent(selectedDemoBus.id)}?from=${encodeURIComponent(
        paramFrom
      )}&to=${encodeURIComponent(paramTo)}&date=${encodeURIComponent(paramDate)}`
    : "/search";

  const [contactName, setContactName] = useState(userProfile.fullName);
  const [contactPhone, setContactPhone] = useState(
    normalizeIndianPhone(userProfile.phone)
  );
  const [contactEmail, setContactEmail] = useState(userProfile.email);

  const [paxName, setPaxName] = useState("");
  const [paxAge, setPaxAge] = useState("");
  const [paxGender, setPaxGender] = useState<"Male" | "Female" | "Other">(
    "Male"
  );
  const [saveForFuture, setSaveForFuture] = useState(false);
  const [validationErrorKey, setValidationErrorKey] =
    useState<CheckoutErrKey>(null);

  const validationError =
    validationErrorKey === "contactName"
      ? t.checkout.errContactName
      : validationErrorKey === "contactPhone"
      ? t.checkout.errContactPhone
      : validationErrorKey === "contactEmail"
      ? t.checkout.errContactEmail
      : validationErrorKey === "paxName"
      ? t.checkout.errPaxName
      : validationErrorKey === "paxAge"
      ? t.checkout.errPaxAge
      : null;

  const handleQuickFill = (
    name: string,
    age: number,
    gender: "Male" | "Female" | "Other"
  ) => {
    setPaxName(name);
    setPaxAge(String(age));
    setPaxGender(gender);
    setValidationErrorKey(null);
    showToast(t.checkout.filledToast(name), "info");
  };

  const handleValidateAndSaveTraveler = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) {
      setValidationErrorKey("contactName");
      return;
    }
    if (!isValidIndianPhone(contactPhone)) {
      setValidationErrorKey("contactPhone");
      return;
    }
    if (!isValidEmail(contactEmail)) {
      setValidationErrorKey("contactEmail");
      return;
    }
    if (!paxName.trim()) {
      setValidationErrorKey("paxName");
      return;
    }
    const ageNum = Number(paxAge);
    if (!paxAge || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 110) {
      setValidationErrorKey("paxAge");
      return;
    }

    setValidationErrorKey(null);

    if (saveForFuture) {
      const exists = savedPassengers.some(
        (sp) => sp.name.toLowerCase() === paxName.trim().toLowerCase()
      );
      if (!exists) {
        addSavedPassenger({
          name: paxName.trim(),
          age: ageNum,
          gender: paxGender,
        });
      }
    }

    const res = safarBackend.createBookingAndPay();
    showToast(
      res.status === "backend_not_connected"
        ? t.backend.paymentPending
        : res.message || t.backend.paymentPending,
      "info"
    );
  };

  return (
    <AppShell hideMobileNav>
      {/* Dark Header with 3-Step Stepper */}
      <div className="bg-safar-hero rounded-b-[28px] text-white shadow-lg">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SafarLinkButton
              href={backHref}
              intent="icon"
              surface="dark"
              ariaLabel={t.checkout.backToSearchAria}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-0.5 transition-transform" />
            </SafarLinkButton>

            <div className="text-center">
              <h1 className="text-base sm:text-lg font-extrabold">
                {t.checkout.headerTitle}
              </h1>
              <p className="text-xs text-white/75 mt-0.5">
                {t.checkout.stepSubtitle}
              </p>
            </div>

            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold">
              {t.checkout.checkoutBadge}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="py-2 rounded-xl bg-white/10 text-white/75 text-xs font-bold flex items-center justify-center gap-1.5">
              <span>{t.checkout.stepSeats}</span>
            </div>
            <div className="py-2 rounded-xl bg-[#FACC15] text-[#181326] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md">
              <Check className="w-3.5 h-3.5" />
              <span>{t.checkout.stepDetails}</span>
            </div>
            <div className="py-2 rounded-xl bg-white/10 text-white/60 text-xs font-extrabold flex items-center justify-center gap-1.5">
              <span>{t.checkout.stepPay}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Honest Backend Notice Banner */}
      {!IS_BACKEND_CONNECTED && (
        <RevealSection
          immediate
          delay={0.02}
          className="bg-amber-50 border-b border-amber-200/80 py-2.5 px-4 text-center"
        >
          <p className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>{t.checkout.backendNotice}</span>
          </p>
        </RevealSection>
      )}

      <form
        onSubmit={handleValidateAndSaveTraveler}
        className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-32 space-y-4"
      >
        {/* Route Context Card */}
        <RevealCard
          immediate
          delay={0.05}
          className="bg-white rounded-2xl border border-[#EAE6E1] p-4 space-y-3 shadow-xs"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
                <BusFront className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#181326] truncate">
                  {paramFrom && paramTo
                    ? `${localizeStopName(paramFrom, language)} → ${localizeStopName(
                        paramTo,
                        language
                      )}`
                    : t.checkout.noActiveTrip}
                </p>
                <p className="text-xs text-gray-500">
                  {formatShortDate(paramDate, language)}
                  {selectedDemoBus
                    ? ` • ${selectedDemoBus.busName || selectedDemoBus.operatorName}`
                    : ""}
                </p>
              </div>
            </div>
            <Link
              href={selectedDemoBus ? backHref : "/"}
              className="text-xs font-bold text-[#EA580C] hover:underline shrink-0"
            >
              {t.common.change}
            </Link>
          </div>

          {demoSeatSummary && (
            <div className="pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-gray-500">
                  {t.checkout.selectedSeatsSummaryLabel}:
                </span>
                {demoSeatSummary.labels.map((lbl) => (
                  <span
                    key={lbl}
                    className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#EA580C] font-extrabold"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-gray-500">
                  {t.checkout.mockTotalLabel}:
                </span>
                <span className="font-extrabold text-[#181326]">
                  {formatRupees(demoSeatSummary.total)}
                </span>
              </div>
              <p className="w-full text-[11px] font-medium text-amber-700">
                {t.checkout.demoSummaryNotice}
              </p>
            </div>
          )}
        </RevealCard>

        {/* Booking Contact Card */}
        <RevealCard
          immediate
          delay={0.09}
          className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#181326]">
                {t.checkout.bookingContactTitle}
              </h2>
              <p className="text-xs text-gray-500">
                {t.checkout.bookingContactSub}
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#EA580C]">
              <Mail className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="checkout-contact-name"
                className="block text-xs font-bold text-gray-700 mb-1"
              >
                {t.checkout.contactNameLabel}
              </label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] border border-transparent focus-within:border-[#EA580C] focus-within:bg-white transition">
                <User className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  id="checkout-contact-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={t.checkout.contactNamePlaceholder}
                  className="w-full text-sm font-semibold text-[#181326] bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="checkout-contact-phone"
                className="block text-xs font-bold text-gray-700 mb-1"
              >
                {t.checkout.contactPhoneLabel}
              </label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] border border-transparent focus-within:border-[#EA580C] focus-within:bg-white transition">
                <span className="text-sm font-extrabold text-[#181326] pr-2 border-r border-gray-300">
                  +91
                </span>
                <input
                  id="checkout-contact-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={t.checkout.phonePlaceholder}
                  className="w-full text-sm font-semibold text-[#181326] bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="checkout-contact-email"
                className="block text-xs font-bold text-gray-700 mb-1"
              >
                {t.checkout.contactEmailLabel}
              </label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] border border-transparent focus-within:border-[#EA580C] focus-within:bg-white transition">
                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  id="checkout-contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={t.checkout.emailPlaceholder}
                  className="w-full text-sm font-semibold text-[#181326] bg-transparent focus:outline-none"
                />
              </div>
            </div>
          </div>
        </RevealCard>

        {/* Saved Passengers Quick Fill */}
        {savedPassengers.length > 0 && (
          <RevealCard
            delay={0.04}
            className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#181326]">
                {t.checkout.savedPassengersTitle}
              </h2>
              <span className="text-[11px] font-semibold text-gray-500">
                {t.checkout.tapQuickFill}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {savedPassengers.map((sp) => (
                <SafarButton
                  key={sp.id}
                  intent="secondary"
                  onClick={() => handleQuickFill(sp.name, sp.age, sp.gender)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#FAF9F8] hover:bg-orange-50 border border-[#EAE6E1] hover:border-orange-300 cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-full bg-white border border-gray-200 text-xs font-extrabold text-gray-600 flex items-center justify-center">
                    {getInitials(sp.name)}
                  </span>
                  <div className="text-left">
                    <p className="text-xs font-bold text-[#181326]">
                      {sp.name}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {t.checkout.quickFillAgeSuffix(
                        sp.age,
                        localizeGender(sp.gender, language)
                      )}
                    </p>
                  </div>
                </SafarButton>
              ))}
            </div>
          </RevealCard>
        )}

        {/* Primary Passenger Card */}
        <RevealCard
          delay={0.06}
          className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs p-5 space-y-3.5"
        >
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#EA580C] to-[#7C2D12] text-white text-xs font-extrabold flex items-center justify-center">
              1
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#181326]">
                {t.checkout.passengerHeader}
              </h3>
              <p className="text-[11px] text-gray-500">
                {t.checkout.primaryTraveler}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="checkout-pax-name"
                className="text-xs font-bold text-gray-700"
              >
                {t.checkout.paxNameLabel}
              </label>
              <SafarButton
                intent="secondary"
                enableRipple={false}
                onClick={() => {
                  if (contactName.trim()) setPaxName(contactName.trim());
                }}
                className="px-2.5 py-0.5 rounded-full bg-gray-100 hover:bg-orange-50 text-[11px] font-bold text-gray-600 hover:text-[#EA580C] cursor-pointer"
              >
                {t.checkout.sameAsContact}
              </SafarButton>
            </div>
            <input
              id="checkout-pax-name"
              type="text"
              value={paxName}
              onChange={(e) => setPaxName(e.target.value)}
              placeholder={t.checkout.paxNamePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold text-[#181326] focus:outline-none focus:ring-2 focus:ring-orange-200"
            />
          </div>

          <div className="grid grid-cols-[110px_1fr] gap-3">
            <div>
              <label
                htmlFor="checkout-pax-age"
                className="block text-xs font-bold text-gray-700 mb-1"
              >
                {t.checkout.ageLabel}
              </label>
              <input
                id="checkout-pax-age"
                type="number"
                min={1}
                max={110}
                value={paxAge}
                onChange={(e) => setPaxAge(e.target.value)}
                placeholder={t.checkout.agePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-bold text-[#181326] focus:outline-none focus:ring-2 focus:ring-orange-200"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-gray-700 mb-1">
                {t.checkout.genderLabel}
              </span>
              <div
                role="group"
                aria-label={t.checkout.genderLabel}
                className="grid grid-cols-3 gap-1.5"
              >
                {(["Male", "Female", "Other"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={paxGender === g}
                    onClick={() => setPaxGender(g)}
                    className={`btn-tactile safar-focus py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      paxGender === g
                        ? "border-[#EA580C] bg-orange-50 text-[#EA580C]"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {localizeGender(g, language)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={saveForFuture}
              onChange={(e) => setSaveForFuture(e.target.checked)}
              className="w-4 h-4 accent-[#EA580C] rounded"
            />
            <span>{t.checkout.saveForFuture}</span>
          </label>
        </RevealCard>

        {validationError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700"
          >
            {validationError}
          </div>
        )}

        {/* Sticky Bottom Bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#EAE6E1] shadow-[0_-8px_30px_rgba(24,19,38,0.1)]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium text-gray-500">
                {t.checkout.paymentStatusLabel}
              </p>
              <p className="text-xs sm:text-sm font-extrabold text-[#181326] mt-0.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>{t.checkout.pendingBackendConnection}</span>
              </p>
            </div>

            <SafarButton
              type="submit"
              intent="muted"
              enableRipple={false}
              className="px-5 py-3 rounded-2xl bg-slate-200 text-slate-600 hover:bg-slate-300/80 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{t.checkout.paymentUnavailable}</span>
            </SafarButton>
          </div>
        </div>
      </form>
    </AppShell>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<LocalizedLoadingFallback kind="search" />}>
      <CheckoutContent />
    </Suspense>
  );
}
