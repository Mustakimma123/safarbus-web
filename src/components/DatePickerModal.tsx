"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  SAFAR_EASE,
  SAFAR_SPRING,
} from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { useTranslation } from "@/context/SafarBusContext";
import {
  formatCalendarMonthYear,
  getCalendarWeekdays,
  getTodayDateStr,
  getTomorrowDateStr,
} from "@/lib/utils";

interface DatePickerModalProps {
  open: boolean;
  selectedDate: string; // YYYY-MM-DD
  onConfirm: (date: string) => void;
  onClose: () => void;
}

export function DatePickerModal(props: DatePickerModalProps) {
  return (
    <AnimatePresence>
      {props.open && <DatePickerDialog key="date-dialog" {...props} />}
    </AnimatePresence>
  );
}

function DatePickerDialog({
  selectedDate,
  onConfirm,
  onClose,
}: DatePickerModalProps) {
  const { language, t } = useTranslation();
  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();
  const initialDate =
    selectedDate && selectedDate >= todayStr ? selectedDate : tomorrowStr;

  const [initY, initM] = initialDate.split("-").map(Number);
  const [todayY, todayM] = todayStr.split("-").map(Number);

  const [draftDate, setDraftDate] = useState(initialDate);
  const [viewYear, setViewYear] = useState(initY || todayY);
  const [viewMonth, setViewMonth] = useState((initM || todayM) - 1);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const monthLabel = formatCalendarMonthYear(viewYear, viewMonth, language);
  const weekdays = getCalendarWeekdays(language);

  const canGoPrev = !(viewYear === todayY && viewMonth === todayM - 1);

  const prevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const makeDateStr = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.datePicker.title}
    >
      <motion.div
        initial={{ y: 28, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={SAFAR_SPRING}
        className="w-full md:max-w-md bg-white rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="px-5 pt-3 pb-3 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#181326]">
              {t.datePicker.title}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t.datePicker.subtitle}
            </p>
          </div>
          <SafarButton
            intent="icon"
            onClick={onClose}
            ariaLabel={t.datePicker.closeCalendarAria}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4 group-hover/btn:rotate-90 transition-transform duration-200" />
          </SafarButton>
        </div>

        <div className="px-5 pb-4 flex items-center gap-2.5">
          <SafarButton
            intent="secondary"
            onClick={() => {
              setDraftDate(todayStr);
              setViewYear(todayY);
              setViewMonth(todayM - 1);
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              draftDate === todayStr
                ? "border-[#EA580C] text-[#EA580C] bg-orange-50"
                : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.common.today}
          </SafarButton>
          <SafarButton
            intent="secondary"
            onClick={() => {
              setDraftDate(tomorrowStr);
              const [ty, tm] = tomorrowStr.split("-").map(Number);
              setViewYear(ty);
              setViewMonth(tm - 1);
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              draftDate === tomorrowStr
                ? "border-[#EA580C] text-[#EA580C] bg-orange-50"
                : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.common.tomorrow}
          </SafarButton>
        </div>

        <div className="px-5 pb-3 flex items-center justify-between">
          <SafarButton
            intent="icon"
            onClick={prevMonth}
            disabled={!canGoPrev}
            ariaLabel={t.datePicker.prevMonthAria}
            className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 disabled:opacity-35 flex items-center justify-center text-gray-600 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4 group-hover/btn:-translate-x-0.5 transition-transform" />
          </SafarButton>
          <motion.span
            key={monthLabel}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: SAFAR_EASE }}
            className="text-sm font-extrabold text-[#181326]"
          >
            {monthLabel}
          </motion.span>
          <SafarButton
            intent="icon"
            onClick={nextMonth}
            ariaLabel={t.datePicker.nextMonthAria}
            className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
          </SafarButton>
        </div>

        <div className="px-5 grid grid-cols-7 text-center text-[11px] font-semibold text-gray-500 pb-2">
          {weekdays.map((wd) => (
            <div key={wd}>{wd}</div>
          ))}
        </div>

        <div className="px-5 pb-5 grid grid-cols-7 gap-y-1.5 text-center">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const dateStr = makeDateStr(day);
            const isPast = dateStr < todayStr;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === draftDate;

            return (
              <div key={dateStr} className="flex items-center justify-center">
                <button
                  type="button"
                  disabled={isPast}
                  onClick={() => setDraftDate(dateStr)}
                  className={`safar-focus relative w-9 h-9 rounded-full text-sm font-bold flex items-center justify-center transition active:scale-90 ${
                    isPast
                      ? "text-gray-300 cursor-not-allowed"
                      : isSelected
                      ? "text-white cursor-pointer"
                      : isToday
                      ? "border-2 border-[#EA580C] text-[#181326] hover:bg-orange-50 cursor-pointer"
                      : "text-[#181326] hover:bg-gray-100 cursor-pointer"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="selected-calendar-day"
                      transition={SAFAR_SPRING}
                      className="absolute inset-0 rounded-full bg-safar-cta shadow-md"
                    />
                  )}
                  <span className="relative z-10">{day}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-5 pb-6 pt-1">
          <SafarButton
            intent="primary"
            onClick={() => {
              onConfirm(draftDate);
              onClose();
            }}
            className="w-full py-3.5 rounded-2xl bg-safar-cta text-white font-bold text-sm shadow-lg cursor-pointer"
          >
            {t.datePicker.confirmDate}
          </SafarButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
