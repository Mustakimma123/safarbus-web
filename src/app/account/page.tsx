"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronRight,
  Edit3,
  FileText,
  Globe,
  HelpCircle,
  Mail,
  Phone,
  Plus,
  Shield,
  SlidersHorizontal,
  Ticket,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  AnimatedCount,
  RevealCard,
  RevealHeading,
  RevealSection,
  SAFAR_EASE,
  SAFAR_SPRING,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { SafarLogo } from "@/components/SafarLogo";
import { useSafarBus, useTranslation } from "@/context/SafarBusContext";
import { localizeGender } from "@/i18n/translations";
import {
  getInitials,
  isValidEmail,
  isValidIndianPhone,
  normalizeIndianPhone,
} from "@/lib/utils";
import { safarBackend } from "@/services/safarBackend";
import { SavedPassenger } from "@/types/safarbus";

export default function AccountPage() {
  const { language, t } = useTranslation();
  const {
    userProfile,
    updateProfile,
    preferences,
    updatePreferences,
    resetLocalData,
    savedPassengers,
    addSavedPassenger,
    updateSavedPassenger,
    deleteSavedPassenger,
    bookings,
    showToast,
  } = useSafarBus();

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [profileErrorKey, setProfileErrorKey] = useState<
    "name" | "phone" | "email" | null
  >(null);

  const [paxModalOpen, setPaxModalOpen] = useState(false);
  const [editingPaxId, setEditingPaxId] = useState<string | null>(null);
  const [paxName, setPaxName] = useState("");
  const [paxAge, setPaxAge] = useState("");
  const [paxGender, setPaxGender] = useState<"Male" | "Female" | "Other">(
    "Male"
  );
  const [paxPhone, setPaxPhone] = useState("");
  const [paxErrorKey, setPaxErrorKey] = useState<
    "name" | "age" | "phone" | null
  >(null);

  const profileError =
    profileErrorKey === "name"
      ? t.account.errProfileNameRequired
      : profileErrorKey === "phone"
        ? t.account.errProfilePhoneInvalid
        : profileErrorKey === "email"
          ? t.account.errProfileEmailInvalid
          : null;

  const paxError =
    paxErrorKey === "name"
      ? t.account.errTravelerNameRequired
      : paxErrorKey === "age"
        ? t.account.errTravelerAgeInvalid
        : paxErrorKey === "phone"
          ? t.account.errTravelerPhoneInvalid
          : null;

  const [deletePaxTarget, setDeletePaxTarget] = useState<SavedPassenger | null>(
    null
  );
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    if (!editProfileOpen && !paxModalOpen && !deletePaxTarget && !clearConfirmOpen) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (clearConfirmOpen) setClearConfirmOpen(false);
      else if (deletePaxTarget) setDeletePaxTarget(null);
      else if (paxModalOpen) setPaxModalOpen(false);
      else if (editProfileOpen) setEditProfileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editProfileOpen, paxModalOpen, deletePaxTarget, clearConfirmOpen]);

  const openEditProfile = () => {
    setDraftName(userProfile.fullName);
    setDraftPhone(normalizeIndianPhone(userProfile.phone));
    setDraftEmail(userProfile.email);
    setProfileErrorKey(null);
    setEditProfileOpen(true);
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) {
      setProfileErrorKey("name");
      return;
    }
    if (draftPhone.trim() && !isValidIndianPhone(draftPhone)) {
      setProfileErrorKey("phone");
      return;
    }
    if (!isValidEmail(draftEmail)) {
      setProfileErrorKey("email");
      return;
    }
    const cleanDigits = normalizeIndianPhone(draftPhone);
    updateProfile({
      fullName: draftName.trim(),
      phone: cleanDigits
        ? `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
        : "",
      email: draftEmail.trim(),
    });
    setProfileErrorKey(null);
    setEditProfileOpen(false);
  };

  const openAddPax = () => {
    setEditingPaxId(null);
    setPaxName("");
    setPaxAge("");
    setPaxGender("Male");
    setPaxPhone("");
    setPaxErrorKey(null);
    setPaxModalOpen(true);
  };

  const openEditPax = (pax: SavedPassenger) => {
    setEditingPaxId(pax.id);
    setPaxName(pax.name);
    setPaxAge(String(pax.age));
    setPaxGender(pax.gender);
    setPaxPhone(pax.phone || "");
    setPaxErrorKey(null);
    setPaxModalOpen(true);
  };

  const handleSavePax = (e: React.FormEvent) => {
    e.preventDefault();
    const ageNum = Number(paxAge);
    if (!paxName.trim()) {
      setPaxErrorKey("name");
      return;
    }
    if (!paxAge || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 110) {
      setPaxErrorKey("age");
      return;
    }
    if (paxPhone.trim() && !isValidIndianPhone(paxPhone)) {
      setPaxErrorKey("phone");
      return;
    }
    const payload = {
      name: paxName.trim(),
      age: ageNum,
      gender: paxGender,
      phone: paxPhone.trim() ? normalizeIndianPhone(paxPhone) : undefined,
    };

    if (editingPaxId) {
      updateSavedPassenger(editingPaxId, payload);
    } else {
      addSavedPassenger(payload);
    }
    setPaxErrorKey(null);
    setPaxModalOpen(false);
  };

  const handleVerifyPhoneClick = () => {
    const res = safarBackend.requestPhoneVerification(userProfile.phone);
    showToast(
      res.status === "backend_not_connected"
        ? t.backend.otpPending
        : res.message || t.backend.otpPending,
      "info"
    );
  };

  const hasProfileName = userProfile.fullName.trim().length > 0;

  return (
    <AppShell>
      {/* Dark Header */}
      <div className="bg-safar-hero rounded-b-[28px] text-white pt-4 sm:pt-6 pb-20 px-4 sm:px-6 shadow-lg">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex md:hidden items-center justify-between">
            <SafarLogo />
            <Link
              href="/bookings"
              aria-label={t.account.myBookingsBellAria}
              className="btn-tactile safar-focus-dark w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
            </Link>
          </div>

          <RevealHeading
            immediate
            title={
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                {t.account.title}
              </h1>
            }
            subtitle={
              <p className="text-xs sm:text-sm text-white/75 mt-0.5">
                {t.account.subtitle}
              </p>
            }
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-14 relative z-10 space-y-6">
        {/* Profile Summary Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SAFAR_EASE }}
          className="bg-white rounded-3xl border border-[#EAE6E1] shadow-md p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <motion.div
              key={userProfile.avatarInitials}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={SAFAR_SPRING}
              className="w-16 h-16 rounded-full border-2 border-[#EA580C] bg-[#FAF7F2] text-[#181326] text-xl font-extrabold flex items-center justify-center"
            >
              {userProfile.avatarInitials}
            </motion.div>

            <SafarButton
              intent="secondary"
              onClick={openEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#EA580C] text-xs font-extrabold cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>
                {hasProfileName ? t.account.editProfile : t.account.setUpProfile}
              </span>
            </SafarButton>
          </div>

          <div className="mt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#181326]">
                {hasProfileName ? userProfile.fullName : t.account.guestPassenger}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-bold">
                {t.account.localProfileBadge}
              </span>
            </div>
            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
              <Mail className="w-3.5 h-3.5 text-gray-400" />
              {userProfile.email || t.account.noEmailYet}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <Link
              href="/bookings"
              className="btn-tactile safar-focus rounded-2xl bg-[#FAF9F8] hover:bg-orange-50/40 border border-[#EAE6E1] p-3.5 text-center"
            >
              <p className="text-xl font-extrabold text-[#181326]">
                <AnimatedCount value={bookings.length} />
              </p>
              <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                {t.account.syncedTrips}
              </p>
            </Link>
            <div className="rounded-2xl bg-[#FAF9F8] border border-[#EAE6E1] p-3.5 text-center">
              <p className="text-xl font-extrabold text-[#181326]">
                <AnimatedCount value={savedPassengers.length} />
              </p>
              <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                {t.account.savedTravelers}
              </p>
            </div>
          </div>
        </motion.section>

        {/* Account Information Section */}
        <section className="space-y-2.5">
          <RevealHeading className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-extrabold tracking-wider uppercase text-gray-500">
              {t.account.sectionInfo}
            </h3>
            <button
              type="button"
              onClick={openEditProfile}
              className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
            >
              {t.common.edit}
            </button>
          </RevealHeading>

          <RevealCard
            delay={0.04}
            className="bg-white rounded-2xl border border-[#EAE6E1] divide-y divide-gray-100 shadow-xs overflow-hidden"
          >
            <div className="p-4 flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {t.account.fullNameLabel}
                </p>
                <p
                  className={`text-sm font-extrabold truncate ${
                    hasProfileName
                      ? "text-[#181326]"
                      : "text-gray-400 font-medium"
                  }`}
                >
                  {userProfile.fullName || t.common.notSet}
                </p>
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    {t.account.phoneLabel}
                  </p>
                  <p
                    className={`text-sm font-extrabold truncate ${
                      userProfile.phone
                        ? "text-[#181326]"
                        : "text-gray-400 font-medium"
                    }`}
                  >
                    {userProfile.phone || t.common.notSet}
                  </p>
                </div>
              </div>
              {userProfile.phone ? (
                <SafarButton
                  intent="secondary"
                  enableRipple={false}
                  onClick={handleVerifyPhoneClick}
                  className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0 cursor-pointer hover:bg-amber-100"
                >
                  {t.account.authPendingBtn}
                </SafarButton>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[11px] font-bold shrink-0">
                  {t.common.optional}
                </span>
              )}
            </div>

            <div className="p-4 flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {t.account.roleLabel}
                </p>
                <p className="text-sm font-extrabold text-[#181326]">
                  {userProfile.role === "Passenger"
                    ? t.account.passengerRole
                    : userProfile.role}{" "}
                  • {t.account.roleLocalStorageSuffix}
                </p>
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    {t.account.emailLabel}
                  </p>
                  <p
                    className={`text-sm font-extrabold truncate ${
                      userProfile.email
                        ? "text-[#181326]"
                        : "text-gray-400 font-medium"
                    }`}
                  >
                    {userProfile.email || t.common.notSet}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[11px] font-bold shrink-0">
                {userProfile.email ? t.common.savedLocally : t.common.optional}
              </span>
            </div>
          </RevealCard>
        </section>

        {/* Saved Passengers Section */}
        <section className="space-y-2.5">
          <RevealHeading className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-extrabold tracking-wider uppercase text-gray-500">
              {t.account.sectionSavedPax(savedPassengers.length)}
            </h3>
            <SafarButton
              intent="primary"
              onClick={openAddPax}
              className="px-3.5 py-1.5 rounded-full bg-safar-cta text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.common.add}</span>
            </SafarButton>
          </RevealHeading>

          {savedPassengers.length === 0 ? (
            <RevealCard
              delay={0.04}
              className="bg-white rounded-2xl border border-[#EAE6E1] p-6 text-center space-y-2 shadow-xs"
            >
              <p className="text-sm font-bold text-[#181326]">
                {t.account.emptySavedTitle}
              </p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                {t.account.emptySavedDesc}
              </p>
            </RevealCard>
          ) : (
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {savedPassengers.map((pax) => (
                  <motion.div
                    key={pax.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -24, scale: 0.96 }}
                    transition={{ duration: 0.24, ease: SAFAR_EASE }}
                    className="bg-white rounded-2xl border border-[#EAE6E1] p-4 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-orange-50 border border-orange-100 text-[#EA580C] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {getInitials(pax.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#181326] truncate">
                          {pax.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {t.account.yearsOld(pax.age)} •{" "}
                          {localizeGender(pax.gender, language)}
                          {pax.phone ? ` • +91 ${pax.phone}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <SafarButton
                        intent="icon"
                        onClick={() => openEditPax(pax)}
                        ariaLabel={t.account.editTravelerAria(pax.name)}
                        className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </SafarButton>
                      <SafarButton
                        intent="icon"
                        onClick={() => setDeletePaxTarget(pax)}
                        ariaLabel={t.account.deleteTravelerAria(pax.name)}
                        className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </SafarButton>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* User Preferences Section */}
        <section className="space-y-2.5">
          <RevealHeading className="px-1">
            <h3 className="text-[11px] font-extrabold tracking-wider uppercase text-gray-500">
              {t.account.sectionPreferences}
            </h3>
          </RevealHeading>

          <RevealCard
            delay={0.04}
            className="bg-white rounded-2xl border border-[#EAE6E1] divide-y divide-gray-100 shadow-xs overflow-hidden"
          >
            <div className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[#181326]">
                    {t.account.displayLanguageTitle}
                  </p>
                  <p className="text-xs text-gray-500">
                    {t.account.displayLanguageSub}
                  </p>
                </div>
              </div>
              <div
                role="group"
                aria-label={t.account.displayLanguageAria}
                className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl shrink-0"
              >
                {(
                  [
                    { code: "en" as const, label: t.account.langEnglish },
                    { code: "as" as const, label: t.account.langAssamese },
                  ]
                ).map((opt) => {
                  const active = preferences.language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePreferences({ language: opt.code })}
                      className={`safar-focus relative px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "text-[#181326]"
                          : "text-gray-500 hover:text-[#181326]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="pref-lang-pill"
                          transition={SAFAR_SPRING}
                          className="absolute inset-0 rounded-lg bg-white shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[#181326]">
                    {t.account.seatPrefTitle}
                  </p>
                  <p className="text-xs text-gray-500">
                    {t.account.seatPrefSub}
                  </p>
                </div>
              </div>
              <select
                aria-label={t.account.seatPrefAria}
                value={preferences.seatPreference}
                onChange={(e) =>
                  updatePreferences({
                    seatPreference: e.target.value as
                      | "any"
                      | "window"
                      | "aisle",
                  })
                }
                className="safar-focus px-3 py-1.5 rounded-xl bg-gray-100 text-xs font-bold text-[#181326] cursor-pointer shrink-0"
              >
                <option value="any">{t.account.seatPrefAny}</option>
                <option value="window">{t.account.seatPrefWindow}</option>
                <option value="aisle">{t.account.seatPrefAisle}</option>
              </select>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[#181326]">
                  {t.account.alertsTitle}
                </p>
                <p className="text-xs text-gray-500">{t.account.alertsSub}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.smsUpdates}
                aria-label={t.account.alertsAria}
                onClick={() =>
                  updatePreferences({ smsUpdates: !preferences.smsUpdates })
                }
                className={`safar-focus shrink-0 w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                  preferences.smsUpdates ? "bg-[#EA580C]" : "bg-gray-300"
                }`}
              >
                <motion.span
                  layout
                  transition={SAFAR_SPRING}
                  className={`block w-5 h-5 rounded-full bg-white shadow ${
                    preferences.smsUpdates ? "ml-5" : "ml-0"
                  }`}
                />
              </button>
            </div>
          </RevealCard>
        </section>

        {/* Actions & Services Section */}
        <section className="space-y-2.5">
          <RevealHeading className="px-1">
            <h3 className="text-[11px] font-extrabold tracking-wider uppercase text-gray-500">
              {t.account.sectionActions}
            </h3>
          </RevealHeading>

          <RevealCard
            delay={0.04}
            className="bg-white rounded-2xl border border-[#EAE6E1] shadow-xs overflow-hidden"
          >
            <StaggerContainer className="divide-y divide-gray-100">
              {[
                {
                  href: "/bookings",
                  title: t.account.actionBookingsTitle,
                  sub: t.account.actionBookingsSub,
                  icon: Ticket,
                  iconBox: "bg-orange-50 text-[#EA580C]",
                },
                {
                  href: "/rewards",
                  title: t.account.actionRewardsTitle,
                  sub: t.account.actionRewardsSub,
                  icon: Ticket,
                  iconBox: "bg-emerald-50 text-emerald-600",
                },
                {
                  href: "/support",
                  title: t.account.actionSupportTitle,
                  sub: t.account.actionSupportSub,
                  icon: HelpCircle,
                  iconBox: "bg-sky-50 text-sky-600",
                },
                {
                  href: "/legal",
                  title: t.account.actionLegalTitle,
                  sub: t.account.actionLegalSub,
                  icon: FileText,
                  iconBox: "bg-slate-100 text-slate-600",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <StaggerItem key={item.href}>
                    <Link
                      href={item.href}
                      className="group p-4 flex items-center justify-between gap-3 hover:bg-gray-50 transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${item.iconBox}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#181326]">
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {item.sub}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 group-hover:text-[#EA580C] transition-all shrink-0" />
                    </Link>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </RevealCard>
        </section>

        {/* Reset Local Data */}
        <RevealSection className="space-y-3 pt-1 pb-4 text-center">
          <SafarButton
            intent="danger"
            onClick={() => setClearConfirmOpen(true)}
            className="w-full py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.account.clearAllBtn}</span>
          </SafarButton>
          <p className="text-[11px] text-gray-400">
            {t.account.footerTagline}
          </p>
        </RevealSection>
      </div>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {editProfileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setEditProfileOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={t.account.editProfile}
          >
            <motion.form
              initial={{ scale: 0.96, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={SAFAR_SPRING}
              onSubmit={saveProfile}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#181326]">
                  {t.account.editProfile}
                </h2>
                <SafarButton
                  intent="icon"
                  onClick={() => setEditProfileOpen(false)}
                  ariaLabel={t.account.closeEditProfileAria}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-gray-600 group-hover/btn:rotate-90 transition-transform duration-200" />
                </SafarButton>
              </div>
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="account-profile-name"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.formNameLabel}
                  </label>
                  <input
                    id="account-profile-name"
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={t.account.formNamePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-profile-phone"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.formPhoneOptionalLabel}
                  </label>
                  <input
                    id="account-profile-phone"
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    placeholder={t.account.formPhonePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-profile-email"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.formEmailOptionalLabel}
                  </label>
                  <input
                    id="account-profile-email"
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder={t.account.formEmailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
              </div>

              {profileError && (
                <p
                  role="alert"
                  className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
                >
                  {profileError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <SafarButton
                  intent="secondary"
                  onClick={() => setEditProfileOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {t.common.cancel}
                </SafarButton>
                <SafarButton
                  type="submit"
                  intent="primary"
                  className="flex-1 py-3 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md cursor-pointer"
                >
                  {t.account.saveChangesBtn}
                </SafarButton>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Saved Passenger Modal */}
      <AnimatePresence>
        {paxModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPaxModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={
              editingPaxId
                ? t.account.editTravelerTitle
                : t.account.addTravelerTitle
            }
          >
            <motion.form
              initial={{ scale: 0.96, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={SAFAR_SPRING}
              onSubmit={handleSavePax}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#181326]">
                  {editingPaxId
                    ? t.account.editTravelerTitle
                    : t.account.addTravelerTitle}
                </h2>
                <SafarButton
                  intent="icon"
                  onClick={() => setPaxModalOpen(false)}
                  ariaLabel={t.account.closeTravelerAria}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-gray-600 group-hover/btn:rotate-90 transition-transform duration-200" />
                </SafarButton>
              </div>
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="account-traveler-name"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.formNameLabel}
                  </label>
                  <input
                    id="account-traveler-name"
                    type="text"
                    value={paxName}
                    onChange={(e) => setPaxName(e.target.value)}
                    placeholder={t.account.travelerNamePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-traveler-age"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.travelerAgeLabel}
                  </label>
                  <input
                    id="account-traveler-age"
                    type="number"
                    min={1}
                    max={110}
                    value={paxAge}
                    onChange={(e) => setPaxAge(e.target.value)}
                    placeholder={t.account.travelerAgePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
                <div>
                  <span className="block text-xs font-bold text-gray-700 mb-1">
                    {t.account.travelerGenderLabel}
                  </span>
                  <div
                    role="group"
                    aria-label={t.account.travelerGenderAria}
                    className="grid grid-cols-3 gap-2"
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
                            : "border-gray-200 text-gray-700"
                        }`}
                      >
                        {localizeGender(g, language)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="account-traveler-phone"
                    className="block text-xs font-bold text-gray-700 mb-1"
                  >
                    {t.account.travelerPhoneOptional}
                  </label>
                  <input
                    id="account-traveler-phone"
                    type="tel"
                    value={paxPhone}
                    onChange={(e) => setPaxPhone(e.target.value)}
                    placeholder={t.account.formPhonePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
              </div>

              {paxError && (
                <p
                  role="alert"
                  className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
                >
                  {paxError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <SafarButton
                  intent="secondary"
                  onClick={() => setPaxModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {t.common.cancel}
                </SafarButton>
                <SafarButton
                  type="submit"
                  intent="primary"
                  className="flex-1 py-3 rounded-xl bg-safar-cta text-white text-xs font-extrabold shadow-md cursor-pointer"
                >
                  {editingPaxId
                    ? t.account.updateTravelerBtn
                    : t.account.saveTravelerBtn}
                </SafarButton>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Traveler Confirmation Modal */}
      <AnimatePresence>
        {deletePaxTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setDeletePaxTarget(null)}
            role="dialog"
            aria-modal="true"
            aria-label={t.account.deleteModalAria}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SAFAR_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#181326]">
                {t.account.deleteModalTitle}
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t.account.deleteModalPrefix}{" "}
                <span className="font-bold text-[#181326]">
                  {deletePaxTarget.name}
                </span>{" "}
                {t.account.deleteModalSuffix}
              </p>
              <div className="flex gap-3">
                <SafarButton
                  intent="secondary"
                  onClick={() => setDeletePaxTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                >
                  {t.common.cancel}
                </SafarButton>
                <SafarButton
                  intent="danger"
                  onClick={() => {
                    deleteSavedPassenger(deletePaxTarget.id);
                    setDeletePaxTarget(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  {t.common.remove}
                </SafarButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear Local Data Confirmation Modal */}
      <AnimatePresence>
        {clearConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setClearConfirmOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={t.account.clearModalAria}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SAFAR_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#181326]">
                {t.account.clearModalTitle}
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t.account.clearModalDesc}
              </p>
              <div className="flex gap-3">
                <SafarButton
                  intent="secondary"
                  onClick={() => setClearConfirmOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                >
                  {t.common.cancel}
                </SafarButton>
                <SafarButton
                  intent="danger"
                  onClick={() => {
                    resetLocalData();
                    setClearConfirmOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  {t.account.clearConfirmBtn}
                </SafarButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
